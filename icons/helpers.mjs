// Authoring helpers for computed geometry (stars, gears, rays, unions).
import { PK } from '../tools/lib/pk.mjs';
import { P, serialise, strokeOf } from '../tools/lib/geom.mjs';

const r2 = (n) => +n.toFixed(2);
export const polar = (cx, cy, r, deg) => [r2(cx + r * Math.cos((deg * Math.PI) / 180)), r2(cy + r * Math.sin((deg * Math.PI) / 180))];
export const poly = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L') + 'Z';

/** Star with n points, starting straight up. */
export function star(cx, cy, ro, ri, n = 5, rot = -90) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(cx, cy, i % 2 ? ri : ro, rot + (i * 180) / n));
  return poly(pts);
}

/**
 * Scalloped badge: n rounded lobes between inner points at ri, each peaking at ro.
 * Smooth quadratic lobes read as a soft seal rather than a spiky star.
 */
export function scallop(cx, cy, ro, ri, n = 8, rot = -90) {
  const step = 360 / n; const h = step / 2;
  const cr = 2 * ro - ri * Math.cos((h * Math.PI) / 180);
  let d = 'M' + polar(cx, cy, ri, rot - h).join(' ');
  for (let i = 0; i < n; i++) {
    const a = rot + i * step;
    d += 'Q' + polar(cx, cy, cr, a).join(' ') + ' ' + polar(cx, cy, ri, a + h).join(' ');
  }
  return d + 'Z';
}

/** Rays (sun, loader): returns one path with n separate segments. */
export function rays(cx, cy, r1, r2_, n, offset = 0) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = offset + (i * 360) / n; const [x1, y1] = polar(cx, cy, r1, a); const [x2, y2] = polar(cx, cy, r2_, a);
    d += `M${x1} ${y1}L${x2} ${y2}`;
  }
  return d;
}

/** Gear outline: n teeth, tooth tips at ro, roots at ri. */
export function gear(cx, cy, ro, ri, n, tip = 0.26, base = 0.42) {
  const pts = []; const step = 360 / n;
  for (let i = 0; i < n; i++) {
    const a = -90 + i * step;
    pts.push(polar(cx, cy, ri, a - step * base), polar(cx, cy, ro, a - step * tip),
      polar(cx, cy, ro, a + step * tip), polar(cx, cy, ri, a + step * base));
  }
  return poly(pts);
}

/** Boolean union of several path strings into one outline. */
export function union(...ds) {
  let acc = null;
  for (const d of ds) { const p = P(d); p.setFillType(PK.FillType.WINDING);
    if (!acc) acc = p; else { acc.op(p, PK.PathOp.UNION); p.delete(); } }
  const out = serialise(acc); acc.delete(); return out;
}
/** a minus b (outline). */
export function subtract(a, ...bs) {
  const acc = P(a);
  for (const b of bs) { const p = P(b); acc.op(p, PK.PathOp.DIFFERENCE); p.delete(); }
  const out = serialise(acc); acc.delete(); return out;
}
export const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
export const rect = (x, y, w, h, rx = 0) => {
  if (!rx) return `M${x} ${y}h${w}v${h}h${-w}z`;
  return `M${x + rx} ${y}h${w - 2 * rx}a${rx} ${rx} 0 0 1 ${rx} ${rx}v${h - 2 * rx}a${rx} ${rx} 0 0 1 ${-rx} ${rx}h${-(w - 2 * rx)}a${rx} ${rx} 0 0 1 ${-rx} ${-rx}v${-(h - 2 * rx)}a${rx} ${rx} 0 0 1 ${rx} ${-rx}z`;
};

/** Rotate path data around (cx, cy). */
export function rotate(d, deg, cx = 12, cy = 12) {
  const p = PK.FromSVGString(d); const a = (deg * Math.PI) / 180; const c = Math.cos(a), s = Math.sin(a);
  p.transform(c, -s, cx - c * cx + s * cy, s, c, cy - s * cx - c * cy, 0, 0, 1);
  const out = p.toSVGString(); p.delete();
  return out.replace(/-?\d+\.\d{3,}/g, (n) => (+(+n).toFixed(2)).toString());
}

/** Mirror path data left-right around x = 12, so symmetric drawings are drawn once. */
export function flip(d) {
  const p = PK.FromSVGString(d); p.transform(-1, 0, 24, 0, 1, 0, 0, 0, 1);
  const out = p.toSVGString(); p.delete();
  return out.replace(/-?\d+\.\d{3,}/g, (n) => (+(+n).toFixed(2)).toString());
}

/** Outline of a thick round stroke: a tube, for corals, worms, pretzels and springs. */
export function fat(d, w) { const p = strokeOf(d, w); const out = serialise(p); p.delete(); return out; }
