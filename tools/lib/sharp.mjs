// The Sharp styles, from the same drawings: small round corners become corners, round ends become flat.
import { toCubics, lenOf, dirOf, isDot, fmt } from './geom.mjs';
import { PK } from './pk.mjs';

const MAX_FILLET = 2.7; // corners rounder than this are part of the shape, not a finish
const PEN = 0.75; // half of the 1.5px line
const TIP = 1.5; // how far a mitred tip may reach past its point, in half pens
const deg = (r) => (r * 180) / Math.PI;
const angle = (u, v) => deg(Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))));
const startDir = (s) => dirOf(s[0], s[1], s[2], s[3]);
const endDir = (s) => dirOf(s[3], s[2], s[1], s[0]).map((v) => -v);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const line = (a, b) => [a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b, true];
const at = (s, t) =>
  [0, 1].map(
    (i) =>
      (1 - t) ** 3 * s[0][i] +
      3 * (1 - t) ** 2 * t * s[1][i] +
      3 * (1 - t) * t * t * s[2][i] +
      t ** 3 * s[3][i],
  );

/** Where the two tangents of a curve cross, if it is a small, even corner. */
function cornerOf(s, max) {
  const u = startDir(s),
    v = endDir(s);
  const turn = angle(u, v);
  if (turn < 20 || turn > 135) return null;
  const den = u[0] * v[1] - u[1] * v[0];
  const dx = s[3][0] - s[0][0],
    dy = s[3][1] - s[0][1];
  const a = (dx * v[1] - dy * v[0]) / den,
    b = (dx * u[1] - dy * u[0]) / den; // along u from the start, back along v from the end
  if (a <= 0 || b >= 0) return null;
  const la = a,
    lb = -b;
  if (Math.max(la, lb) > max || Math.min(la, lb) < 0.55 * Math.max(la, lb)) return null;
  return [s[0][0] + u[0] * a, s[0][1] + u[1] * a];
}

/** Undo fillets: a small arc that joins two straight runs becomes their corner. */
function unround(sub) {
  const segs = sub.segs;
  const n = segs.length;
  if (!segs.some((s) => s[4])) return sub;
  const smooth = (a, b) => angle(endDir(a), startDir(b)) < 8;
  const out = [];
  let hit = false;
  const near = (i, step) => {
    let j = i + step,
      turn = 0;
    for (let k = 0; k < 2; k++, j += step) {
      if (sub.closed) j = (j + n) % n;
      if (j < 0 || j >= n) return null;
      if (segs[j][4]) return { turn };
      turn += angle(startDir(segs[j]), endDir(segs[j]));
    }
    return null;
  };
  segs.forEach((s, i) => {
    if (s[4]) return out.push(s);
    const before = near(i, -1),
      after = near(i, 1);
    const pi = sub.closed ? (i - 1 + n) % n : i - 1,
      ni = sub.closed ? (i + 1) % n : i + 1;
    if (!before || !after || !smooth(segs[pi], s) || !smooth(s, segs[ni])) return out.push(s);
    const lone = segs[pi][4] && segs[ni][4];
    const c = cornerOf(s, lone ? MAX_FILLET : 1.6);
    if (!c) return out.push(s);
    hit = true;
    out.push(line(s[0], c), line(c, s[3]));
  });
  if (!hit) return sub;
  // join straight runs that now continue each other
  const merged = [];
  for (const s of out) {
    const p = merged[merged.length - 1];
    if (p && p[4] && s[4] && angle(endDir(p), startDir(s)) < 1) merged[merged.length - 1] = line(p[0], s[3]);
    else merged.push(s);
  }
  if (sub.closed && merged.length > 1) {
    const a = merged[merged.length - 1],
      b = merged[0];
    if (a[4] && b[4] && angle(endDir(a), startDir(b)) < 1) {
      merged.pop();
      merged[0] = line(a[0], b[3]);
    }
  }
  return { ...sub, segs: merged, start: merged[0][0] };
}

/** A sparkle's needle-thin points open up a little, so the line still encloses something. */
function openCusps(sub) {
  const n = sub.segs.length;
  if (!sub.closed || n < 2) return sub;
  const segs = sub.segs.map((s) => s.slice());
  let hit = false;
  // only stars: a crescent has two sharp points as well, and keeps its curve
  if (segs.filter((s, i) => angle(endDir(s), startDir(segs[(i + 1) % n])) > 128).length < 3) return sub;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (
      let k = 0;
      k < 12 && angle(endDir(segs[i]), startDir(segs[j])) > 128 && !(segs[i][4] && segs[j][4]);
      k++
    ) {
      hit = true;
      if (!segs[i][4]) segs[i][2] = mix(segs[i][2], mix(segs[i][0], segs[i][3], 2 / 3), 0.15);
      if (!segs[j][4]) segs[j][1] = mix(segs[j][1], mix(segs[j][0], segs[j][3], 1 / 3), 0.15);
    }
  }
  return hit ? { ...sub, segs } : sub;
}

/** Pull very pointed corners in, so a mitred tip ends where the round one did. */
function tuckTips(sub) {
  const n = sub.segs.length;
  const segs = sub.segs.map((s) => s.slice());
  for (let i = 0; i < (sub.closed ? n : n - 1); i++) {
    const a = segs[i],
      b = segs[(i + 1) % n];
    const u = endDir(a),
      v = startDir(b);
    const turn = angle(u, v);
    if (turn < 95 || turn > 176) continue;
    const half = ((180 - turn) / 2) * (Math.PI / 180);
    const over = PEN / Math.sin(half) - PEN * TIP;
    if (over <= 0) continue;
    const bis = [v[0] - u[0], v[1] - u[1]];
    const l = Math.hypot(...bis) || 1;
    const room = Math.min(lenOf(a), lenOf(b)) * 0.45;
    const k = Math.min(over, room, 2.4) / l;
    const p = [a[3][0] + bis[0] * k, a[3][1] + bis[1] * k];
    const move = (s, which) => {
      if (s[4]) return which ? line(s[0], p) : line(p, s[3]);
      const q = s.slice();
      const d = [p[0] - s[which ? 3 : 0][0], p[1] - s[which ? 3 : 0][1]];
      if (which) {
        q[3] = p;
        q[2] = [s[2][0] + d[0], s[2][1] + d[1]];
      } else {
        q[0] = p;
        q[1] = [s[1][0] + d[0], s[1][1] + d[1]];
      }
      return q;
    };
    segs[i] = move(a, true);
    segs[(i + 1) % n] = move(segs[(i + 1) % n], false);
  }
  return { ...sub, segs, start: segs[0][0] };
}

const print = (subs) =>
  subs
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

/** Two curves that meet in a needle point (a crescent's horns): a mitre would run off the canvas. */
const horned = (sub) => {
  const n = sub.segs.length;
  const c = sub.segs.filter((s, i) => {
    const b = sub.segs[(i + 1) % n];
    return !(s[4] && b[4]) && angle(endDir(s), startDir(b)) > 128;
  }).length;
  return sub.closed && c > 0 && c < 3;
};

/** Every element of an icon, redrawn for the Sharp styles. */
export function sharpElements(els) {
  const subsOf = els.map((e) => {
    if (e.roles.has('f') && isDot(e.raw)) {
      const p = PK.FromSVGString(e.raw);
      const b = p.getBounds();
      p.delete();
      const x = (b.fLeft + b.fRight) / 2,
        y = (b.fTop + b.fBottom) / 2;
      const r = Math.max(0.2, ((b.fRight - b.fLeft) / 2 + PEN) * 0.9 - PEN);
      return [`M${fmt(x - r)} ${fmt(y - r)}h${fmt(2 * r)}v${fmt(2 * r)}h${fmt(-2 * r)}z`];
    }
    const subs = toCubics(e.raw).filter((s) => s.segs.length);
    if (subs.some(horned)) return toCubics(e.d).filter((s) => s.segs.length);
    return subs.map(unround).map(openCusps).map(tuckTips);
  });
  // Ends: flat where the line runs into another one, otherwise half a pen longer, as a round end is.
  const all = subsOf.flatMap((subs, i) => subs.filter((s) => s.segs).map((s) => ({ s, i })));
  const walk = all.map(({ s }) =>
    s.segs.flatMap((g) => {
      const n = Math.max(2, Math.ceil(lenOf(g) / 0.25));
      return Array.from({ length: n + 1 }, (_, k) => at(g, k / n));
    }),
  );
  const ends = ({ s }) => (s.closed ? [] : [s.segs[0][0], s.segs[s.segs.length - 1][3]]);
  const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
  const held = (p, me) =>
    all.some(
      (o, j) =>
        o !== me &&
        !els[o.i].roles.has('w') &&
        walk[j].some((q) => near(p, q, 0.45)) &&
        !ends(o).some((q) => near(p, q, 0.3)),
    );
  const grown = new Map();
  for (const me of all) {
    if (me.s.closed) continue;
    const segs = me.s.segs.slice();
    const a = segs[0],
      b = segs[segs.length - 1];
    const grow = (p, d) => [p[0] + d[0] * PEN, p[1] + d[1] * PEN];
    if (!held(b[3], me)) {
      const q = grow(b[3], endDir(b));
      if (b[4]) segs[segs.length - 1] = line(b[0], q);
      else segs.push(line(b[3], q));
    }
    if (!held(a[0], me)) {
      const f = segs[0];
      const q = grow(
        a[0],
        startDir(a).map((v) => -v),
      );
      if (a[4]) segs[0] = line(q, f[3]);
      else segs.unshift(line(q, a[0]));
    }
    grown.set(me.s, { ...me.s, segs, start: segs[0][0] });
  }
  return els.map((e, i) => ({
    ...e,
    d:
      typeof subsOf[i][0] === 'string'
        ? subsOf[i][0]
        : subsOf[i].length
          ? print(subsOf[i].map((s) => grown.get(s) || s))
          : e.raw,
  }));
}
