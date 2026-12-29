// Reads a line that somebody drew.
import type { Feel } from './feel';

export type Dot = { x: number; y: number; t: number };
type Spot = [x: number, y: number];
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const five = (v: number) => Math.round(v * 20) / 20;

/** Points at the same distance from each other. */
function even(p: Spot[], n: number, step?: number): Spot[] {
  const s = [0];
  for (let i = 1; i < p.length; i++)
    s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = s[s.length - 1];
  if (step) n = Math.max(2, Math.round(L / step) + 1);
  let j = 1;
  return Array.from({ length: n }, (_, i) => {
    const d = (L * i) / (n - 1);
    while (j < p.length - 1 && s[j] < d) j++;
    const k = p.length < 2 ? 0 : (d - s[j - 1]) / (s[j] - s[j - 1] || 1);
    const a = p[j - 1] ?? p[0];
    const b = p[j] ?? a;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  });
}
const turn = (a: Spot, b: Spot, c: Spot) => {
  const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
};
/** The same, but a point stands exactly in every corner. */
function sharp(p: Spot[], n: number): Spot[] {
  const q = even(p, n);
  const gap = q.length > 1 ? Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) || 1 : 1;
  for (let i = 1; i < p.length - 1; i++) {
    if (turn(p[i - 1], p[i], p[i + 1]) < 0.7) continue;
    let best = 0;
    let near = gap;
    for (let k = 1; k < n - 1; k++) {
      const d = Math.hypot(q[k][0] - p[i][0], q[k][1] - p[i][1]);
      if (d < near) {
        near = d;
        best = k;
      }
    }
    if (best) q[best] = p[i];
  }
  return q;
}
/** A hand trembles a little. That is not what it wanted to say. */
const calm = (p: Spot[]) =>
  p.map((q, i): Spot =>
    i === 0 || i === p.length - 1
      ? q
      : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4],
  );

/** How much it turns at every point, looking a little back and ahead. */
const bends = (p: Spot[], B = 3) =>
  p.map((q, i) => (i < B || i >= p.length - B ? 0 : turn(p[i - B], q, p[i + B])));
/** What a line says, or nothing if it is only a dot. `w` and `h` are the size of the paper. */
export function read(dots: Dot[], w: number, h: number): Feel | null {
  const raw = dots.map((d): Spot => [d.x, d.y]);
  let far = 0;
  for (let i = 1; i < raw.length; i++)
    far += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  if (far < 60) return null;
  const p = calm(calm(even(raw, 0, 4)));
  const t = bends(p);
  /* Over 12 pixels a corner turns at once, and a curve only a little. */
  let all = 0;
  let soft = 0;
  t.forEach((v, i) => {
    if (v < 0.08) return;
    const most = Math.max(...t.slice(Math.max(0, i - 3), i + 4));
    all += v;
    soft += v * lim((1.05 - most) / 0.7, 0, 1);
  });
  /* A ruler has no curve at all. Something wide and slow does. */
  const [a, z] = [p[0], p[p.length - 1]];
  const long = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const straight =
    long > far * 0.9 &&
    p.every(
      (q) => Math.abs((z[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (z[1] - a[1])) / long < long * 0.02,
    );
  const round = straight ? 0 : all ? lim((soft / all) * 1.6, 0, 1.6) : 1.6;
  /* Resting the pen is not going slowly. */
  let time = 0;
  for (let i = 1; i < dots.length; i++) time += Math.min(120, dots[i].t - dots[i - 1].t);
  const speed = (far / Math.max(16, time)) * (720 / lim(w, 320, 1200)) ** 0.8;
  const pace = lim(2 ** (Math.log2(speed / 0.8) * 0.75), 0.5, 2);
  let up = 0;
  for (let i = 1; i < p.length; i++) up += Math.abs(p[i][1] - p[i - 1][1]);
  const bounce = lim((up / h - 0.5) / 5, 0, 1);
  return { round: five(round), pace: five(pace), bounce: five(bounce) };
}

const N = 160;
/** Without the trembling, but with its corners. */
const steady = (raw: Spot[]) => {
  const p = even(raw, 0, 4);
  const t = bends(p);
  const q = calm(calm(calm(p)));
  return sharp(
    q.map((x, i) => (Math.max(...t.slice(Math.max(0, i - 2), i + 3)) > 0.8 ? p[i] : x)),
    q.length,
  );
};
/** The line as it is kept: shares of the paper, so that it fits on any other. */
export const keep = (dots: Dot[], w: number, h: number) =>
  sharp(steady(dots.map((d): Spot => [d.x, d.y])), N).flatMap(([x, y]) => [
    Math.round((x / w) * 1e4) / 1e4,
    Math.round((y / h) * 1e4) / 1e4,
  ]);
export const place = (line: number[], w: number, h: number): Spot[] => {
  const p: Spot[] = [];
  for (let i = 0; i + 1 < line.length; i += 2) p.push([line[i] * w, line[i + 1] * h]);
  return p.length === N ? p : even(p.length ? p : [[0, h / 2]], N);
};
/** The line somebody would have drawn to say this. */
export function lineOf({ round, bounce }: Feel, w: number, h: number): Spot[] {
  const r = lim(round / 1.2, 0, 1);
  const high = h * (0.1 + 0.2 * bounce);
  const n = Math.max(2, Math.round((w / 190) * (1 + bounce * 0.7)));
  const x0 = w * 0.06;
  const long = w - 2 * x0;
  return sharp(
    Array.from({ length: 400 }, (_, i) => {
      const u = i / 399;
      const a = u * n * 2;
      const zig = 1 - 2 * Math.abs(((((a + 0.5) % 2) + 2) % 2) - 1);
      return [x0 + long * u, h * 0.56 - high * (zig * (1 - r) + Math.sin(a * Math.PI) * r)];
    }),
    N,
  );
}
/** Through all points. A curve stays a curve, and a corner a corner. */
export const path = (p: Spot[]) => {
  if (!p.length) return '';
  const at = (q: Spot) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
  let d = 'M' + at(p[0]);
  for (let i = 1; i < p.length - 1; i++) {
    const next: Spot = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    d +=
      turn(p[i - 1], p[i], p[i + 1]) > 0.7
        ? 'L' + at(p[i]) + 'L' + at(next)
        : 'Q' + at(p[i]) + ' ' + at(next);
  }
  return d + 'L' + at(p[p.length - 1]);
};

/** Hands to borrow. They are written on the paper and read like any other. */
export const HANDS: {
  id: string;
  name: string;
  /** Milliseconds it takes to write. */
  time: number;
  at: (u: number, r: number) => Spot;
}[] = [
  {
    id: 'calm',
    name: 'Calm',
    time: 3000,
    at: (u) => [0.08 + 0.84 * u, 0.55 - 0.2 * Math.sin(u * Math.PI * 2)],
  },
  {
    id: 'strict',
    name: 'Strict',
    time: 950,
    at: (u) => {
      const s = u * 7;
      const i = Math.min(6, Math.floor(s));
      const k = s - i;
      const across = Math.floor((i + 1) / 2) + (i % 2 ? 0 : k);
      const high = Math.floor(i / 2) + (i % 2 ? k : 0);
      return [0.08 + (0.84 * across) / 4, 0.74 - (0.42 * high) / 3];
    },
  },
  {
    id: 'merry',
    name: 'Merry',
    time: 1700,
    at: (u, r) => {
      const a = u * Math.PI * 2 * Math.max(3, Math.round(r * 1.2));
      const R = 0.24;
      return [0.12 + 0.76 * u - (R / r) * Math.sin(a), 0.55 + R * Math.cos(a)];
    },
  },
  {
    id: 'wild',
    name: 'Wild',
    time: 760,
    at: (u) => {
      const s = u * 9;
      const i = Math.floor(s);
      const k = s - i;
      const y = i % 2 ? 0.8 - 0.6 * k : 0.2 + 0.6 * k;
      return [0.06 + 0.88 * u, y];
    },
  },
];
/** One of them, written on paper of this size. */
export const write = (id: string, w: number, h: number): Dot[] => {
  const one = HANDS.find((x) => x.id === id)!;
  const n = 240;
  return Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = one.at(i / n, w / h);
    return { x: x * w, y: y * h, t: (one.time * i) / n };
  });
};
