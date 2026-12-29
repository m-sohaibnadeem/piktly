/**
 * Trees for an engraver: a fir is a stack of skirts, and every skirt is a row of strokes that begin where
 * the one above it ends. Heights are counted from the ground.
 */
export type Stroke = { x0: number; y0: number; cx: number; cy: number; x: number; y: number; p: number };

export type Tree = {
  kind: 'fir' | 'birch';
  x: number;
  y: number;
  s: number;
  h: number;
  w: number;
  row: number;
  strokes: Stroke[];
  bold: Stroke[];
  edge: { x: number; y: number; p: number }[];
  leaves: { x: number; y: number; a: number; l: number; p: number }[];
  up: number;
  vu: number;
  wait: number;
  bend: number;
  vb: number;
  beat: number;
  p: number;
};

export const dice = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const base = (kind: Tree['kind'], h: number, w: number, row: number, any: () => number): Tree => ({
  kind,
  x: 0,
  y: 0,
  s: 1,
  h,
  w,
  row,
  strokes: [],
  bold: [],
  edge: [],
  leaves: [],
  up: 0,
  vu: 0,
  wait: 0,
  bend: 0,
  vb: 0,
  beat: 1.5 + any() * 0.9 + 90 / h,
  p: any() * 7,
});

/** The piece of a curve from `k` to its end. */
const rest = (a: number, c: number, b: number, k: number) => [
  mix(mix(a, c, k), mix(c, b, k), k),
  mix(c, b, k),
  b,
];

/**
 * Boughs that hang on both sides of a trunk: each is one long stroke that sinks and lifts its tip, with a
 * fringe of needles under it. `fine` says how close they are.
 */
export function fir(h: number, w: number, row: number, fine: number, any: () => number): Tree {
  const tree = base('fir', h, w, row, any);
  const n = Math.max(7, Math.round((h / 13) * fine));
  const foot = h * 0.07;
  const left: Tree['edge'] = [];
  const right: Tree['edge'] = [];
  const step = (h - foot) / n;

  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const y = h - step * 0.35 - (h - foot - step * 1.4) * Math.pow(k, 0.96);

    for (const side of [-1, 1]) {
      const long = w * (0.07 + 0.93 * Math.pow(k, 0.82)) * (0.74 + any() * 0.38);
      const sink = step * (0.75 + k * 0.95) + long * 0.2;
      const p = i * 0.55 + side;
      const y0 = y + (any() - 0.5) * step * 0.5;
      const cx = side * long * 0.52;
      const cy = y0 - sink * 1.02;
      const x = side * long;
      const yt = y0 - sink * 0.86;
      tree.bold.push({ x0: 0, y0, cx, cy, x, y: yt, p });

      /* The light comes from the left: on that side the fringe is thin. */
      const many = Math.max(2, Math.round((long / 4.1) * fine * (side < 0 ? 0.62 : 1.15)));

      const deep = Math.min(step * 1.5, 5 + long * 0.22) * (side < 0 ? 0.72 : 1.05);

      for (let j = 0; j < many; j++) {
        const q = 0.1 + 0.9 * ((j + any() * 0.7) / many);
        const [ax] = rest(0, cx, x, q);
        const [ay] = rest(y0, cy, yt, q);
        const l = deep * (0.55 + any() * 0.6) * (1.12 - q * 0.62);

        tree.strokes.push({
          x0: ax,
          y0: ay,
          cx: ax + side * l * 0.16,
          cy: ay - l * 0.55,
          x: ax + side * l * 0.5,
          y: ay - l,
          p: p + q,
        });
      }

      const list = side < 0 ? left : right;

      list.push(
        { x: x * 1.02, y: yt + 1, p: p + 1 },
        { x: x * 0.98, y: yt - deep * 0.42, p: p + 1 },
        { x: x * 0.5, y: y0 - sink - deep * 0.55, p },
      );
    }
  }

  tree.edge = [
    { x: 0, y: h + 5, p: 0 },
    ...right,
    { x: 3, y: foot, p: 0 },
    { x: 3.4, y: -2, p: 0 },
    { x: -3.4, y: -2, p: 0 },
    { x: -3, y: foot, p: 0 },
    ...left.reverse(),
  ];

  const t = 1.4 + w * 0.026;

  for (const x of [-t, t, t * 0.35])
    tree.bold.push({ x0: x, y0: foot * 1.7, cx: x, cy: foot * 0.6, x: x * 1.35, y: -1, p: 0 });

  tree.bold.push({ x0: 0, y0: h + 7, cx: 0, cy: h, x: 0, y: h - step * 1.2, p: 0 });
  return tree;
}

/**
 * A birch that stands so near that only its trunk is in the picture. `arms` are heights at which a branch
 * goes off to `side`.
 */
export function birch(
  h: number,
  w: number,
  row: number,
  side: 1 | -1,
  arms: number[],
  any: () => number,
): Tree {
  const tree = base('birch', h, w, row, any);
  const wide = (y: number) => (w / 2) * mix(1.12, 0.62, y / h) * (y < 30 ? 1 + (30 - y) * 0.012 : 1);

  const line = (x: number) => {
    const n = 9;

    for (let i = 0; i < n; i++) {
      const a = (h * i) / n;
      const b = (h * (i + 1)) / n;
      const m = (a + b) / 2;

      tree.bold.push({
        x0: x * wide(a),
        y0: a,
        cx: x * wide(m) + (any() - 0.5) * 1.6,
        cy: m,
        x: x * wide(b),
        y: b,
        p: 0,
      });
    }
  };

  line(-1);
  line(1);

  /* Its bark: long thin marks that go round it, and dark ones where branches have been. */
  for (let y = 8; y < h; y += 3 + any() * 9) {
    const a = any() < 0.62 ? 1 : -1;
    const l = wide(y) * (0.25 + any() * (a > 0 ? 1.1 : 0.5));
    const x = a * wide(y);

    const point = {
      x0: x,
      y0: y,
      cx: x - (a * l) / 2,
      cy: y - 1.6,
      x: x - a * l,
      y: y + (any() - 0.5) * 1.5,
      p: 0,
    };

    (any() < 0.3 ? tree.bold : tree.strokes).push(point);

    if (any() < 0.3)
      tree.strokes.push({ ...point, y0: y + 2, cy: y + 0.4, y: point.y + 2, x: x - a * l * 0.6 });
  }

  for (let i = 0; i < 5; i++) {
    const y = h * (0.08 + 0.19 * i + any() * 0.08);
    const x = wide(y) * (any() - 0.4) * 0.8;

    for (let j = 0; j < 5; j++)
      tree.bold.push({
        x0: x - 5 + j * 0.6,
        y0: y - j * 1.1,
        cx: x,
        cy: y + 3.4 - j * 1.4,
        x: x + 5 - j * 0.6,
        y: y - j * 1.1,
        p: 0,
      });
  }

  tree.edge = [
    { x: -wide(0), y: -2, p: 0 },
    { x: -wide(h / 2), y: h / 2, p: 0 },
    { x: -wide(h), y: h, p: 0 },
    { x: wide(h), y: h, p: 0 },
    { x: wide(h / 2), y: h / 2, p: 0 },
    { x: wide(0), y: -2, p: 0 },
  ];

  for (const [i, y] of arms.entries()) {
    const s = side;
    const long = 92 + any() * 40;
    const x0 = s * wide(y) * 0.9;
    const x = x0 + s * long;
    const y1 = y + 16 + any() * 10;

    for (const d of [0, 1.7, 3.2]) {
      const k = 1 - d * 0.14;
      const m = mix(mix(0, 0.5, k), mix(0.5, 1, k), k);
      const e = mix(mix(y, y + 3, k), mix(y + 3, y1, k), k);

      tree.bold.push({
        x0,
        y0: y - d * 1.7,
        cx: x0 + s * long * m * 0.5,
        cy: y + 2 * k - d * 1.2,
        x: x0 + s * long * m,
        y: e,
        p: 0,
      });
    }

    /* Twigs hang from it, with leaves that turn in the wind. */
    for (let j = 0; j < 5; j++) {
      const k = 0.34 + (j / 5) * 0.66;
      if (i === 0 && k < 0.62) continue;
      const tx = rest(x0, x0 + s * long * 0.5, x, k)[0];
      const ty = rest(y, y + 3, y1, k)[0];
      const l = 30 + any() * 34;
      const ex = tx + s * (6 + any() * 12);
      tree.strokes.push({ x0: tx, y0: ty, cx: tx + s * 9, cy: ty - l * 0.35, x: ex, y: ty - l, p: 3 + j });

      for (let q = 0.2; q <= 1; q += 0.16) {
        const lx = rest(tx, tx + s * 9, ex, q)[0];
        const ly = rest(ty, ty - l * 0.35, ty - l, q)[0];
        tree.leaves.push({ x: lx, y: ly, a: (any() - 0.5) * 2.2, l: 5 + any() * 3.5, p: 3 + j + q });
      }
    }
  }

  return tree;
}
