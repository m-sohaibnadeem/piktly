// Parses SVG elements, normalises them to paths, and flattens strokes into filled outlines.
import { PK } from './pk.mjs';

export const THIN = 0.75; // Thin
export const LIGHT = 1; // Light
export const STROKE = 1.5; // Line
export const BOLD = 2; // Bold
export const SEAM = 1.25; // gap between touching bodies in Solid
export const CUT_PAD = 3; // a cutter leaves 1.5px clear on each side of its line, at every weight

const num = (v) => +(+v).toFixed(3);
export const fmt = (n) => {
  const s = (+n.toFixed(2)).toString();
  return s === '-0' ? '0' : s;
};

/** Convert a basic SVG shape to path data. */
export function toPath(tag, a) {
  const n = (k, d = 0) => (a[k] == null ? d : num(a[k]));
  switch (tag) {
    case 'path':
      return a.d.trim();
    case 'circle': {
      const cx = n('cx'),
        cy = n('cy'),
        r = n('r');
      return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    }
    case 'ellipse': {
      const cx = n('cx'),
        cy = n('cy'),
        rx = n('rx'),
        ry = n('ry');
      return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
    }
    case 'rect': {
      const x = n('x'),
        y = n('y'),
        w = n('width'),
        h = n('height');
      let rx = a.rx != null ? n('rx') : n('ry');
      rx = Math.min(rx, w / 2, h / 2);
      if (!rx) return `M${x} ${y}h${w}v${h}h${-w}z`;
      return `M${x + rx} ${y}h${num(w - 2 * rx)}a${rx} ${rx} 0 0 1 ${rx} ${rx}v${num(h - 2 * rx)}a${rx} ${rx} 0 0 1 ${-rx} ${rx}h${num(-(w - 2 * rx))}a${rx} ${rx} 0 0 1 ${-rx} ${-rx}v${num(-(h - 2 * rx))}a${rx} ${rx} 0 0 1 ${rx} ${-rx}z`;
    }
    case 'line':
      return `M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`;
    case 'polyline':
    case 'polygon': {
      const p = a.points
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      let d = `M${p[0]} ${p[1]}`;
      for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
      return tag === 'polygon' ? d + 'z' : d;
    }
    default:
      throw new Error('Unsupported element <' + tag + '>');
  }
}

/** Parse authored markup. */
export function parseElements(markup) {
  const out = [];
  const re = /<(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*\/>/g;
  let m;
  const stripped = markup.replace(re, '').trim();
  if (stripped) throw new Error('Unparsed markup: ' + stripped.slice(0, 80));
  re.lastIndex = 0;
  while ((m = re.exec(markup))) {
    const attrs = {};
    m[2].replace(/([\w:-]+)="([^"]*)"/g, (_, k, v) => (attrs[k] = v));
    const cls = (attrs.class || '').split(/\s+/).filter(Boolean);
    for (const c of cls)
      if (!'stfxagkow'.includes(c) || c.length !== 1) throw new Error('Unknown role class: ' + c);
    out.push({ tag: m[1], d: toPath(m[1], attrs), roles: new Set(cls), part: attrs['data-part'] || null });
  }
  return out;
}

/** Optical centring: shift every element of an icon by [dx, dy]. */
export function nudgeElements(els, [dx, dy]) {
  for (const e of els) {
    const p = parse(e.d);
    p.transform(1, 0, dx, 0, 1, dy, 0, 0, 1);
    e.d = p.toSVGString();
    p.delete();
  }
  return els;
}

// ---------- soft corners ----------
const SOFT_CUT = 1.2; // how far along each side a corner starts to turn
const SOFT_RADIUS = 1.5; // never rounder than this
const SOFT_MIN_TURN = 28; // degrees; gentler joins are already smooth

/** Every subpath as cubics: [{ closed, segs: [[p0, c1, c2, p3, isLine]] }]. */
export function toCubics(d) {
  const p = parse(d);
  const subs = [];
  let cur = null,
    at = [0, 0];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;
  const line = (a, b) => {
    if (!same(a, b)) cur.segs.push([a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b, true]);
  };
  for (const [t, ...v] of p.toCmds()) {
    if (t === PK.MOVE_VERB) {
      at = [v[0], v[1]];
      cur = { start: at, closed: false, segs: [] };
      subs.push(cur);
      continue;
    }
    if (t === PK.CLOSE_VERB) {
      line(at, cur.start);
      cur.closed = true;
      at = cur.start;
      continue;
    }
    const end = v.length === 5 ? [v[2], v[3]] : v.slice(-2);
    if (t === PK.LINE_VERB) line(at, end);
    else if (t === PK.QUAD_VERB)
      cur.segs.push([at, mix(at, [v[0], v[1]], 2 / 3), mix(end, [v[0], v[1]], 2 / 3), end, false]);
    else if (t === PK.CONIC_VERB) {
      const k = (4 * v[4]) / (3 * (1 + v[4]));
      cur.segs.push([at, mix(at, [v[0], v[1]], k), mix(end, [v[0], v[1]], k), end, false]);
    } else cur.segs.push([at, [v[0], v[1]], [v[2], v[3]], end, false]);
    at = end;
  }
  p.delete();
  for (const s of subs)
    if (!s.closed && s.segs.length > 2 && same(at, s.start) && subs.length === 1) s.closed = true;
  return subs;
}
export const lenOf = (s) => {
  let l = 0,
    a = s[0];
  for (let i = 1; i <= 16; i++) {
    const b = lerpC(s[0], s[1], s[2], s[3], i / 16);
    l += Math.hypot(b[0] - a[0], b[1] - a[1]);
    a = b;
  }
  return l;
};
/** Parameter at arc length `want` from the start of a cubic. */
function paramAt(s, want) {
  let l = 0,
    a = s[0];
  for (let i = 1; i <= 64; i++) {
    const b = lerpC(s[0], s[1], s[2], s[3], i / 64);
    const st = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l + st >= want) return (i - 1 + (want - l) / st) / 64;
    l += st;
    a = b;
  }
  return 1;
}
function splitCubic(s, t) {
  const m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const a = m(s[0], s[1]),
    b = m(s[1], s[2]),
    c = m(s[2], s[3]),
    e = m(a, b),
    f = m(b, c),
    g = m(e, f);
  return [
    [s[0], a, e, g, s[4]],
    [g, f, c, s[3], s[4]],
  ];
}
export const dirOf = (a, ...rest) => {
  for (const b of rest) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 1e-3) return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  return [1, 0];
};

/**
 * Soft Precision's corner: every hard point on a closed shape gets a small fillet, so a star, a roof and a
 * bookmark share one touch.
 */
export function softenPath(d, held = () => false) {
  const subs = toCubics(d);
  let changed = false;
  for (const s of subs) {
    const n = s.segs.length;
    if (!s.closed || n < 2) continue;
    const len = s.segs.map(lenOf);
    const cuts = [];
    for (let i = 0; i < n; i++) {
      const a = s.segs[i],
        b = s.segs[(i + 1) % n];
      const u = dirOf(a[3], a[2], a[1], a[0]).map((v) => -v),
        v = dirOf(b[0], b[1], b[2], b[3]);
      const turn = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
      if (turn < (SOFT_MIN_TURN * Math.PI) / 180 || turn > 3.05) continue;
      const half = (Math.PI - turn) / 2;
      // small shapes (a sparkle, a star on a medal) keep their points: the cut shrinks faster than they do
      const room = (l) => l * Math.min(0.38, 0.1 * l);
      const t = Math.min(SOFT_CUT, room(len[i]), room(len[(i + 1) % n]), SOFT_RADIUS / Math.tan(half));
      const r = t * Math.tan(half);
      const loss = r * (1 / Math.sin(half) - 1);
      if (loss > 0.26 && held(a[3][0], a[3][1])) continue;
      if (t < 0.15) continue;
      cuts[i] = { t, turn, r };
    }
    if (!cuts.some(Boolean)) continue;
    changed = true;
    const segs = s.segs.map((sg, i) => {
      const before = cuts[(i - 1 + n) % n],
        after = cuts[i];
      let q = sg;
      if (after) q = splitCubic(q, paramAt(q, len[i] - after.t))[0];
      if (before) q = splitCubic(q, paramAt(q, before.t))[1];
      return q;
    });
    s.segs = segs.flatMap((sg, i) => {
      const c = cuts[i];
      if (!c) return [sg];
      const nx = segs[(i + 1) % n];
      const a = sg[3],
        b = nx[0];
      const u = dirOf(a, ...[sg[2], sg[1], sg[0]]).map((v) => -v),
        v = dirOf(b, nx[1], nx[2], nx[3]);
      const h = (4 / 3) * Math.tan(c.turn / 4) * c.r;
      return [sg, [a, [a[0] + u[0] * h, a[1] + u[1] * h], [b[0] - v[0] * h, b[1] - v[1] * h], b, false]];
    });
    s.start = s.segs[0][0];
  }
  if (!changed) return d;
  return subs
    .map(
      (s) =>
        `M${s.start.map(fmt).join(' ')}` +
        s.segs
          .map((g) =>
            g[4] ? 'L' + g[3].map(fmt).join(' ') : 'C' + [...g[1], ...g[2], ...g[3]].map(fmt).join(' '),
          )
          .join('') +
        (s.closed ? 'Z' : ''),
    )
    .join('')
    .replace(/ -/g, '-');
}

/** Soften every closed shape of an icon. */
export function softenElements(els) {
  const pens = els.map((e) =>
    e.roles.has('w')
      ? null
      : parse(e.d)
          .stroke({ width: 0.5, cap: PK.StrokeCap.ROUND, join: PK.StrokeJoin.ROUND, miter_limit: 4 })
          .toSVGString(),
  );
  const probe = (x, y) => circlePath(x, y, 0.05);
  els
    .map((e, i) => {
      if (e.roles.has('f') || e.roles.has('x')) return e.d;
      const held = (x, y) =>
        pens.some((pen, j) => {
          if (j === i || !pen) return false;
          const a = parse(pen);
          const b = parse(probe(x, y));
          a.op(b, PK.PathOp.INTERSECT);
          const hit = a.toCmds().length > 0;
          a.delete();
          b.delete();
          return hit;
        });
      return softenPath(e.d, held);
    })
    .forEach((d, i) => {
      els[i].d = d;
    });
  return els;
}
const circlePath = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/**
 * Tint spills: a tinted shape that is left open is closed by a straight chord when it is filled.
 * If no line covers that chord the colour ends in mid-air. Returns the longest bare chord.
 */
export function tintSpill(els) {
  const lines = els.filter((e) => !e.roles.has('w'));
  let worst = 0;
  for (const e of els) {
    if (!(e.roles.has('s') || e.roles.has('t')) || e.roles.has('a')) continue;
    const open = toCubics(e.d)
      .filter((s) => !s.closed && s.segs.length)
      .map((s) => [s.start, s.segs[s.segs.length - 1][3]]);
    for (const [a, b] of open) {
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1) continue;
      const c = strokeOf(`M${a.join(' ')}L${b.join(' ')}`, 0.2);
      const u = union(lines.map((l) => strokeOf(l.d, 1.7)));
      c.op(u, PK.PathOp.DIFFERENCE);
      u.delete();
      if (c.toCmds().length) {
        const bb = c.getBounds();
        worst = Math.max(worst, Math.hypot(bb.fRight - bb.fLeft, bb.fBottom - bb.fTop) / ZOOM);
      }
      c.delete();
    }
  }
  return worst;
}

// ---------- PathKit helpers ----------
const parse = (d) => {
  const p = PK.FromSVGString(d);
  if (!p) throw new Error('Bad path: ' + d);
  return p;
};
// PathKit approximates arcs to a fraction of a unit, which shows at 24 units: small circles come out
// squarish.
let ZOOM = 16;
export const P = (d) => {
  const p = parse(d);
  p.transform(ZOOM, 0, 0, 0, ZOOM, 0, 0, 0, 1);
  return p;
};
// The pen is round everywhere except in the Sharp styles, which draw with flat ends and mitred corners.
let sharpPen = false;
export function withSharpPen(fn) {
  sharpPen = true;
  try {
    return fn();
  } finally {
    sharpPen = false;
  }
}
export const strokeOf = (d, w, clearing = false) =>
  P(d).stroke(
    sharpPen
      ? {
          width: w * ZOOM,
          cap: clearing ? PK.StrokeCap.SQUARE : PK.StrokeCap.BUTT,
          join: PK.StrokeJoin.MITER,
          miter_limit: 10,
        }
      : { width: w * ZOOM, cap: PK.StrokeCap.ROUND, join: PK.StrokeJoin.ROUND, miter_limit: 4 },
  );
const fillOf = (d) => {
  const p = P(d);
  p.setFillType(PK.FillType.WINDING);
  return p;
};
const empty = () => P('M0 0');

/**
 * A dot drawn with a pen is a disc whose radius is the dot's own radius plus half the pen.
 * Built directly, because stroking a circle smaller than the pen leaves a hole in the middle.
 */
function dotOf(d, w) {
  const p = parse(d);
  const b = p.getBounds();
  p.delete();
  const cx = (b.fLeft + b.fRight) / 2,
    cy = (b.fTop + b.fBottom) / 2;
  const r = Math.max(b.fRight - b.fLeft, b.fBottom - b.fTop) / 2 + w / 2;
  const c = P(`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`);
  c.setFillType(PK.FillType.WINDING);
  return c;
}
const markOf = (e, w) => {
  if (e.roles.has('f') && !sharpPen && isDot(e.d)) return dotOf(e.d, w);
  const s = strokeOf(e.d, w);
  if (e.roles.has('f')) {
    const f = fillOf(e.d);
    s.op(f, PK.PathOp.UNION);
    f.delete();
  }
  return s;
};
/** Small and round: the only marks that may be redrawn as a disc. */
export function isDot(d) {
  const p = parse(d);
  const b = p.getBounds();
  p.delete();
  const bw = b.fRight - b.fLeft,
    bh = b.fBottom - b.fTop;
  return Math.abs(bw - bh) < 0.05 && bw <= 3;
}
// PathKit gets shared edges wrong, so each shape is moved by under a thousandth of a unit first.
function union(list) {
  let acc = null;
  list.forEach((p, i) => {
    p.simplify();
    const h = ZOOM * 0.0004;
    p.transform(1, 0, Math.sin(i * 2.4) * h, 0, 1, Math.cos(i * 2.4) * h, 0, 0, 1);
    if (!acc) acc = p;
    else {
      acc.op(p, PK.PathOp.UNION);
      p.delete();
    }
  });
  return acc || empty();
}
const op = (a, b, kind) => {
  a.op(b, kind);
  return a;
};

/** Round & serialise a PathKit path. */
export function serialise(p) {
  p.simplify();
  const contours = [];
  let cur = null;
  for (const [t, ...z] of p.toCmds()) {
    const v = z.map((n, i) => (t === PK.CONIC_VERB && i === 4 ? n : n / ZOOM));
    if (t === PK.MOVE_VERB) {
      cur = { start: [v[0], v[1]], segs: [] };
      contours.push(cur);
      continue;
    }
    const last = cur.segs.length ? cur.segs[cur.segs.length - 1].end : cur.start;
    if (t === PK.LINE_VERB) cur.segs.push({ c: [], end: [v[0], v[1]] });
    else if (t === PK.QUAD_VERB) cur.segs.push({ c: [[v[0], v[1]]], end: [v[2], v[3]] });
    else if (t === PK.CUBIC_VERB)
      cur.segs.push({
        c: [
          [v[0], v[1]],
          [v[2], v[3]],
        ],
        end: [v[4], v[5]],
      });
    else if (t === PK.CONIC_VERB) {
      // conic -> cubic, k = 4w / 3(1+w)
      const [x1, y1, x2, y2, w] = v;
      const k = (4 * w) / (3 * (1 + w));
      cur.segs.push({
        c: [
          [last[0] + k * (x1 - last[0]), last[1] + k * (y1 - last[1])],
          [x2 + k * (x1 - x2), y2 + k * (y1 - y2)],
        ],
        end: [x2, y2],
      });
    }
  }
  const live = contours.filter((c) => c.segs.length);
  // polygon approximation for area / containment
  for (const c of live) {
    const pts = [c.start];
    let prev = c.start;
    for (const sg of c.segs) {
      if (sg.c.length === 1) pts.push(lerpQ(prev, sg.c[0], sg.end, 0.5));
      if (sg.c.length === 2) pts.push(lerpC(prev, sg.c[0], sg.c[1], sg.end, 0.5));
      pts.push(sg.end);
      prev = sg.end;
    }
    c.pts = pts;
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i],
        [x2, y2] = pts[(i + 1) % pts.length];
      a += x1 * y2 - x2 * y1;
    }
    c.area = a / 2;
  }
  for (const c of live) {
    const probe = interiorPoint(c);
    let depth = 0;
    for (const o of live) if (o !== c && Math.abs(o.area) > Math.abs(c.area) && inside(probe, o.pts)) depth++;
    const wantPositive = depth % 2 === 0;
    if (c.area > 0 !== wantPositive) reverse(c);
  }
  let d = '';
  for (const c of live) {
    d += 'M' + fmt(c.start[0]) + ' ' + fmt(c.start[1]);
    for (const sg of arcs(c)) {
      if (sg.arc) {
        d += `A${sg.arc} ${sg.end.map(fmt).join(' ')}`;
        continue;
      }
      const nums = [...sg.c.flat(), ...sg.end].map(fmt).join(' ');
      d += (sg.c.length === 0 ? 'L' : sg.c.length === 1 ? 'Q' : 'C') + nums;
    }
    d += 'Z';
  }
  return d.replace(/ -/g, '-');
}

/** Runs of small curves that lie on one circle become a single arc: rounder, and shorter. */
function arcs(c) {
  const out = [];
  const { segs } = c;
  const from = (i) => (i ? segs[i - 1].end : c.start);
  const samples = (i) => {
    const a = from(i),
      g = segs[i];
    const f = (t) => (g.c.length === 1 ? lerpQ(a, g.c[0], g.end, t) : lerpC(a, g.c[0], g.c[1], g.end, t));
    return [0.25, 0.5, 0.75].map(f);
  };
  const circle = (a, b, e) => {
    const d = 2 * (a[0] * (b[1] - e[1]) + b[0] * (e[1] - a[1]) + e[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-4) return null;
    const q = (p) => p[0] ** 2 + p[1] ** 2;
    const x = (q(a) * (b[1] - e[1]) + q(b) * (e[1] - a[1]) + q(e) * (a[1] - b[1])) / d,
      y = (q(a) * (e[0] - b[0]) + q(b) * (a[0] - e[0]) + q(e) * (b[0] - a[0])) / d;
    return { x, y, r: Math.hypot(a[0] - x, a[1] - y) };
  };
  let i = 0;
  while (i < segs.length) {
    let best = null;
    const pts = [];
    for (let j = i; j < segs.length && segs[j].c.length; j++) {
      pts.push(...samples(j), segs[j].end);
      const a = from(i),
        e = segs[j].end;
      const mid = pts[Math.floor((pts.length - 1) / 2)];
      const k = circle(a, mid, e);
      if (!k || k.r > 60) break;
      if (pts.some((p) => Math.abs(Math.hypot(p[0] - k.x, p[1] - k.y) - k.r) > 0.008)) break;
      let sweep = 0,
        at = a;
      for (const p of pts) {
        const u = Math.atan2(at[1] - k.y, at[0] - k.x),
          v = Math.atan2(p[1] - k.y, p[0] - k.x);
        let w = v - u;
        while (w > Math.PI) w -= 2 * Math.PI;
        while (w < -Math.PI) w += 2 * Math.PI;
        sweep += w;
        at = p;
      }
      if (Math.abs(sweep) > 5.6 || Math.hypot(a[0] - e[0], a[1] - e[1]) < 0.05) break;
      best = { j, k, sweep };
    }
    if (best && (best.j > i || Math.abs(best.sweep) > 0.35)) {
      const r = +best.k.r.toFixed(3);
      out.push({
        arc: `${r} ${r} 0 ${Math.abs(best.sweep) > Math.PI ? 1 : 0} ${best.sweep > 0 ? 1 : 0}`,
        end: segs[best.j].end,
      });
      i = best.j + 1;
    } else out.push(segs[i++]);
  }
  return out;
}
const lerpQ = (a, b, c, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t * t * c[i]);
const lerpC = (a, b, c, e, t) =>
  [0, 1].map(
    (i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * e[i],
  );
function inside([x, y], pts) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
// a point just inside the contour: nudge an edge midpoint along its normal
function interiorPoint(c) {
  const [a, b] = [c.pts[0], c.pts[1]];
  const mx = (a[0] + b[0]) / 2,
    my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const s = c.area > 0 ? 1 : -1;
  return [mx - (dy / len) * 0.01 * s, my + (dx / len) * 0.01 * s];
}
function reverse(c) {
  const nodes = [c.start, ...c.segs.map((s) => s.end)];
  const segs = [];
  for (let i = c.segs.length - 1; i >= 0; i--) segs.push({ c: [...c.segs[i].c].reverse(), end: nodes[i] });
  c.start = nodes[nodes.length - 1];
  c.segs = segs;
  c.area = -c.area;
}

/** Bounds of the painted geometry at a given weight. */
export function bounds(els, w = STROKE) {
  els = els.filter((e) => !e.roles.has('w'));
  const u = union(els.map((e) => strokeOf(e.d, w)));
  const b = u.computeTightBounds();
  u.delete();
  return { fLeft: b.fLeft / ZOOM, fTop: b.fTop / ZOOM, fRight: b.fRight / ZOOM, fBottom: b.fBottom / ZOOM };
}

const cutterMask = (els, w) =>
  union(els.filter((e) => e.roles.has('x')).map((e) => strokeOf(e.d, w + CUT_PAD, true)));
// Area a knockout badge clears: its inside plus the 1.5px gap around its line.
const knockArea = (els, w) =>
  union(els.filter((e) => e.roles.has('k')).flatMap((e) => [fillOf(e.d), strokeOf(e.d, w + CUT_PAD, true)]));
const isTop = (e) => e.roles.has('k') || e.roles.has('o');

/** Line/Bold flattened to a single filled outline (fonts, native). */
export function flattenLine(els, w) {
  els = els.filter((e) => !e.roles.has('g') && !e.roles.has('w'));
  const strokes = union(els.filter((e) => !e.roles.has('x') && !isTop(e)).map((e) => markOf(e, w)));
  const cut = cutterMask(els, w);
  op(strokes, cut, PK.PathOp.DIFFERENCE);
  cut.delete();
  const ko = knockArea(els, w);
  op(strokes, ko, PK.PathOp.DIFFERENCE);
  ko.delete();
  const top = union(els.filter((e) => e.roles.has('x') || isTop(e)).map((e) => markOf(e, w)));
  op(strokes, top, PK.PathOp.UNION);
  top.delete();
  const d = serialise(strokes);
  strokes.delete();
  return d;
}

/**
 * Solid: bodies are filled; lines inside a body are knocked out, lines outside
 * are added. Icons with no body become Bold.
 */
export function flattenSolid(els, lineWeight = BOLD) {
  els = els.filter((e) => !e.roles.has('g') && (!e.roles.has('w') || e.roles.has('s')));
  const knocks = els.filter((e) => e.roles.has('k'));
  const overs = els.filter((e) => e.roles.has('o'));
  if (knocks.length) els = els.filter((e) => !isTop(e));
  const bodies = els.filter((e) => e.roles.has('s'));
  if (!bodies.length && !knocks.length) return flattenLine(els, lineWeight);
  if (!bodies.length) return withBadges(flattenLine(els, lineWeight), knocks, overs, lineWeight);
  const w = STROKE;
  const fill = union(bodies.map((e) => fillOf(e.d)));
  const band = union(bodies.map((e) => strokeOf(e.d, w)));
  const base = fill.copy();
  op(base, band, PK.PathOp.UNION);
  // The rim is the outline of all bodies together.
  const rim = strokeOf(serialise(fill.copy()), w);
  const interior = fill.copy();
  op(interior, rim, PK.PathOp.DIFFERENCE);
  rim.delete();
  const detailEls = els.filter((e) => !e.roles.has('s'));
  const details = union(
    detailEls.map((e) => {
      return markOf(e, w);
    }),
  );
  const seams = union(bodies.filter((e) => !e.roles.has('w')).map((e) => strokeOf(e.d, SEAM)));
  const knock = details.copy();
  op(knock, seams, PK.PathOp.UNION);
  seams.delete();
  op(knock, interior, PK.PathOp.INTERSECT);
  const add = details.copy();
  op(add, base, PK.PathOp.DIFFERENCE);
  op(base, knock, PK.PathOp.DIFFERENCE);
  op(base, add, PK.PathOp.UNION);
  // cutters carve a halo around their own stroke before being added back
  const cutEls = detailEls.filter((e) => e.roles.has('x'));
  if (cutEls.length) {
    const halo = cutterMask(els, w);
    op(base, halo, PK.PathOp.DIFFERENCE);
    halo.delete();
    const c = union(cutEls.map((e) => strokeOf(e.d, w)));
    op(base, c, PK.PathOp.UNION);
    c.delete();
  }
  const d = serialise(base);
  [fill, band, base, interior, details, knock, add].forEach((p) => p.delete());
  return knocks.length ? withBadges(d, knocks, overs, w) : d;
}

/** Solid badges: clear the badge area, fill the badge and knock its glyph out of it. */
function withBadges(d, knocks, overs, w) {
  const base = P(d);
  base.setFillType(PK.FillType.WINDING);
  const ko = knockArea(knocks, w);
  op(base, ko, PK.PathOp.DIFFERENCE);
  ko.delete();
  const discs = union(
    knocks.map((e) => {
      const s = strokeOf(e.d, w);
      if (e.roles.has('s')) op(s, fillOf(e.d), PK.PathOp.UNION);
      return s;
    }),
  );
  const glyphs = union(overs.map((e) => markOf(e, w)));
  const inner = union(knocks.filter((e) => e.roles.has('s')).map((e) => fillOf(e.d)));
  const band = union(knocks.map((e) => strokeOf(e.d, w)));
  op(inner, band, PK.PathOp.DIFFERENCE);
  band.delete();
  const cut = glyphs.copy();
  op(cut, inner, PK.PathOp.INTERSECT);
  const add = glyphs.copy();
  op(add, discs, PK.PathOp.DIFFERENCE);
  op(discs, cut, PK.PathOp.DIFFERENCE);
  op(base, discs, PK.PathOp.UNION);
  op(base, add, PK.PathOp.UNION);
  const out = serialise(base);
  [base, discs, glyphs, inner, cut, add].forEach((p) => p.delete());
  return out;
}

/** Duotone secondary layer: filled bodies/tints plus accent strokes. */
export function flattenSecondary(els, w = STROKE) {
  const marks = els.filter((e) => e.roles.has('a') || e.roles.has('g'));
  const tinted = (e) => (e.roles.has('s') || e.roles.has('t') || e.roles.has('w')) && !marks.includes(e);
  const fills = union(els.filter((e) => tinted(e) && !e.roles.has('k')).map((e) => fillOf(e.d)));
  // cutters and badges clear the tint under them too
  const cut = cutterMask(els, w);
  op(fills, cut, PK.PathOp.DIFFERENCE);
  const ko = knockArea(els, w);
  op(fills, ko, PK.PathOp.DIFFERENCE);
  const badge = union(els.filter((e) => tinted(e) && e.roles.has('k')).map((e) => fillOf(e.d)));
  op(fills, badge, PK.PathOp.UNION);
  badge.delete();
  // Accents share this layer with the tint, so carve a gap around each one.
  if (marks.length) {
    const halo = union(marks.map((e) => strokeOf(e.d, w * 2)));
    op(fills, halo, PK.PathOp.DIFFERENCE);
    halo.delete();
    const under = union(marks.filter((e) => !isTop(e)).map((e) => markOf(e, w)));
    op(under, cut, PK.PathOp.DIFFERENCE);
    op(under, ko, PK.PathOp.DIFFERENCE);
    op(fills, under, PK.PathOp.UNION);
    under.delete();
    const over = union(marks.filter(isTop).map((e) => markOf(e, w)));
    op(fills, over, PK.PathOp.UNION);
    over.delete();
  }
  cut.delete();
  ko.delete();
  const d = serialise(fills);
  fills.delete();
  return d;
}
/** Duotone primary layer: everything except accents. */
export function flattenPrimary(els, w = STROKE) {
  return flattenLine(
    els.filter((e) => !e.roles.has('a')),
    w,
  );
}

// ---------- two strengths ----------
const areaOf = (d) => {
  let a = 0;
  for (const s of toCubics(d)) {
    const pts = s.segs.flatMap((g) => [0, 0.25, 0.5, 0.75].map((t) => lerpC(g[0], g[1], g[2], g[3], t)));
    let k = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i],
        [x2, y2] = pts[(i + 1) % pts.length];
      k += x1 * y2 - x2 * y1;
    }
    a += Math.abs(k / 2);
  }
  return a;
};
const reach = (d) => toCubics(d).reduce((t, s) => t + s.segs.reduce((l, g) => l + lenOf(g), 0), 0);
/** Which bodies sit back. The largest does; among equals every other one does. */
function backBodies(bodies) {
  const size = bodies.map((e) => areaOf(e.d));
  const max = Math.max(...size);
  const big = bodies.filter((_, i) => size[i] > max * 0.88);
  if (big.length === 4) return [big[1], big[2]];
  return big.length === 1 ? big : big.filter((_, i) => i % 2 === 0);
}
/** The quiet part stays under 60% of the drawing: the shortest pieces go back to full strength first. */
function mostly(quiet, all) {
  const total = all.reduce((t, e) => t + reach(e.d), 0);
  const q = quiet.map((e) => ({ e, l: reach(e.d) })).sort((a, b) => b.l - a.l);
  let sum = q.reduce((t, x) => t + x.l, 0);
  while (q.length > 1 && sum > total * 0.6) sum -= q.pop().l;
  // one long piece on its own is the drawing: it leads and the rest goes quiet
  if (sum > total * 0.64) return all.filter((e) => e !== q[0].e);
  const keep = new Set(q.map((x) => x.e));
  return quiet.filter((e) => keep.has(e));
}
/**
 * Two-tone: the elements drawn in the quieter colour. Accents if the drawing names any, then
 * details, then the smaller shapes; a drawing made of one line stays in one colour.
 */
export function quietElements(els) {
  const lines = els.filter(
    (e) => !e.roles.has('w') && !e.roles.has('k') && !e.roles.has('o') && !e.roles.has('x'),
  );
  const ghosts = lines.filter((e) => e.roles.has('g'));
  const solid = lines.filter((e) => !e.roles.has('g'));
  const accents = solid.filter((e) => e.roles.has('a'));
  if (accents.length && accents.length < solid.length) return [...ghosts, ...mostly(accents, solid)];
  const bodies = solid.filter((e) => e.roles.has('s'));
  const details = solid.filter((e) => !e.roles.has('s'));
  if (bodies.length && details.length) return [...ghosts, ...mostly(details, solid)];
  if (ghosts.length || solid.length < 2) return ghosts;
  if (bodies.length > 1) {
    const back = new Set(backBodies(bodies));
    return back.size < bodies.length
      ? mostly(
          bodies.filter((e) => back.has(e)),
          solid,
        )
      : [];
  }
  // lines only: dots go quiet beside lines; an arrow's head leads its shaft; equals alternate
  const dots = solid.filter((e) => e.roles.has('f'));
  if (dots.length && dots.length < solid.length) return dots;
  const rank = solid.map(
    (e) => (toCubics(e.d).reduce((n, s) => n + s.segs.length, 0) > 1 ? 100 : 0) + reach(e.d),
  );
  const max = Math.max(...rank);
  const lead = solid.filter((_, i) => rank[i] > max - 2);
  return lead.length === solid.length
    ? solid.filter((_, i) => i % 2)
    : solid.filter((e) => !lead.includes(e));
}

/**
 * Bulk: solid shapes in two strengths. The main body sits back in the soft layer; everything in front of
 * it (smaller bodies, details, badges) is full strength.
 */
export function bulkLayers(els) {
  const top = (e) => isTop(e) || e.roles.has('x');
  const bodies = els.filter((e) => e.roles.has('s') && !e.roles.has('k') && !e.roles.has('g'));
  const ghosts = els.filter((e) => e.roles.has('g'));
  const rest = els.filter((e) => !bodies.includes(e) && !ghosts.includes(e) && !e.roles.has('w'));
  const clear = (p) => {
    const c = cutterMask(els, STROKE);
    op(p, c, PK.PathOp.DIFFERENCE);
    c.delete();
    const k = knockArea(els, STROKE);
    op(p, k, PK.PathOp.DIFFERENCE);
    k.delete();
    return p;
  };
  const fat = (e) => {
    const f = fillOf(e.d);
    const b = strokeOf(e.d, STROKE);
    op(f, b, PK.PathOp.UNION);
    b.delete();
    return f;
  };
  if (!bodies.length) {
    const quiet = new Set(quietElements(els));
    const soft = clear(union([...quiet].map((e) => markOf(e, BOLD))));
    const d = serialise(soft);
    soft.delete();
    return [d, flattenSolid(els.filter((e) => !quiet.has(e)))];
  }
  const back = backBodies(bodies);
  const front = bodies.filter((e) => !back.includes(e));
  const soft = union([...back.map(fat), ...ghosts.map((e) => markOf(e, STROKE))]);
  const marks = rest.filter((e) => !top(e));
  if (!front.length && !marks.length) {
    const lone = union(back.map(fat));
    const b = lone.computeTightBounds();
    const mid = (b.fLeft + b.fRight) / 2 / ZOOM;
    const half = P(`M${mid} -4H28V28H${mid}z`);
    op(lone, half, PK.PathOp.INTERSECT);
    half.delete();
    clear(lone);
    clear(soft);
    const tops = els.filter(top);
    if (tops.length) {
      const t = P(flattenSolid(tops, STROKE));
      op(lone, t, PK.PathOp.UNION);
      t.delete();
    }
    const r = [serialise(soft), serialise(lone)];
    soft.delete();
    lone.delete();
    return r;
  }
  clear(soft);
  const d = serialise(soft);
  soft.delete();
  return [d, flattenSolid([...front, ...rest], STROKE)];
}

/** Two-tone's quieter layer, with cutters and badges cleared from it. */
export function flattenQuiet(els, quiet, w = STROKE) {
  const p = union(els.filter((e) => quiet.has(e)).map((e) => markOf(e, w)));
  const c = cutterMask(els, w);
  op(p, c, PK.PathOp.DIFFERENCE);
  c.delete();
  const k = knockArea(els, w);
  op(p, k, PK.PathOp.DIFFERENCE);
  k.delete();
  const d = serialise(p);
  p.delete();
  return d;
}

/** PathKit's boolean operations very occasionally lose part of a shape. */
export function steady(fn) {
  const seen = [];
  for (const z of [16, 13.7, 19.3, 11.9, 23.1]) {
    ZOOM = z;
    let d;
    try {
      d = fn();
    } finally {
      ZOOM = 16;
    }
    const list = Array.isArray(d) ? d : [d];
    const now = { d, m: list.flatMap(measure) };
    const twin = seen.find((o) => o.m.every((v, i) => Math.abs(v - now.m[i]) < 0.35));
    if (twin) return twin.d;
    seen.push(now);
  }
  return seen[0].d;
}
/** Net area and box of an outline. */
function measure(d) {
  if (!d) return [0, 0, 0, 0, 0];
  let a = 0;
  const box = [99, 99, -99, -99];
  for (const s of toCubics(d))
    for (const g of s.segs) {
      let q = g[0];
      for (let i = 1; i <= 6; i++) {
        const p = lerpC(g[0], g[1], g[2], g[3], i / 6);
        a += q[0] * p[1] - p[0] * q[1];
        q = p;
        box[0] = Math.min(box[0], p[0]);
        box[1] = Math.min(box[1], p[1]);
        box[2] = Math.max(box[2], p[0]);
        box[3] = Math.max(box[3], p[1]);
      }
    }
  return [a / 2, ...box];
}
