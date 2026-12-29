/**
 * A handwriting for one pen: every letter begins where the one before it ends. Three numbers are a corner,
 * where the pen turns back.
 */
type Knot = readonly [x: number, y: number, corner?: 1];

type Letter = { w: number; pts: Knot[]; dot?: [number, number]; bar?: [number, number, number, number] };

const BOWL: Knot[] = [
  [0.72, 0.9],
  [0.42, 1],
  [0.1, 0.5],
  [0.36, 0],
  [0.7, 0.42],
];

const LOOP: Knot[] = [
  [0.34, 1.2],
  [0.5, 1.95],
  [0.34, 2.12],
  [0.21, 1.5],
];

const LETTERS: Record<string, Letter> = {
  a: { w: 1.14, pts: [...BOWL, [0.8, 0.98, 1], [0.79, 0.3], [0.94, 0], [1.1, 0.22]] },
  b: {
    w: 1.02,
    pts: [...LOOP, [0.17, 0.4], [0.42, 0], [0.78, 0.36], [0.68, 0.9], [0.56, 0.72], [0.98, 0.78]],
  },
  c: {
    w: 0.88,
    pts: [
      [0.68, 0.84],
      [0.44, 1],
      [0.1, 0.5],
      [0.4, 0],
      [0.84, 0.22],
    ],
  },
  d: {
    w: 1.16,
    pts: [...BOWL, [0.86, 1.5], [0.9, 2.1, 1], [0.8, 0.9], [0.8, 0.25], [0.95, 0], [1.12, 0.22]],
  },
  e: {
    w: 0.88,
    pts: [
      [0.42, 0.42],
      [0.68, 0.76],
      [0.46, 1],
      [0.15, 0.6],
      [0.2, 0.18],
      [0.46, 0],
      [0.84, 0.22],
    ],
  },
  f: {
    w: 0.8,
    pts: [
      [0.36, 1.1],
      [0.56, 1.9],
      [0.42, 2.12],
      [0.26, 1.5],
      [0.2, 0],
      [0.22, -0.75],
      [0.36, -0.95],
      [0.46, -0.5],
      [0.3, 0.06],
      [0.76, 0.22],
    ],
  },
  g: {
    w: 1.1,
    pts: [...BOWL, [0.8, 0.98, 1], [0.74, 0], [0.56, -0.86], [0.24, -0.84], [0.42, -0.36], [1.06, 0.22]],
  },
  h: {
    w: 1.1,
    pts: [...LOOP, [0.15, 0, 1], [0.3, 0.66], [0.58, 1], [0.76, 0.7], [0.74, 0.22], [0.9, 0], [1.06, 0.22]],
  },
  i: {
    w: 0.62,
    pts: [
      [0.28, 0.98, 1],
      [0.26, 0.28],
      [0.41, 0],
      [0.58, 0.22],
    ],
    dot: [0.3, 1.38],
  },
  j: {
    w: 0.62,
    pts: [
      [0.3, 0.98, 1],
      [0.24, -0.1],
      [0.04, -0.88],
      [-0.24, -0.8],
      [0, -0.32],
      [0.58, 0.22],
    ],
    dot: [0.32, 1.38],
  },
  k: {
    w: 1,
    pts: [
      ...LOOP,
      [0.15, 0, 1],
      [0.3, 0.62],
      [0.6, 0.98],
      [0.64, 0.68],
      [0.3, 0.52, 1],
      [0.52, 0.32],
      [0.72, 0],
      [0.96, 0.22],
    ],
  },
  l: { w: 0.66, pts: [...LOOP, [0.2, 0.36], [0.38, 0], [0.62, 0.22]] },
  m: {
    w: 1.5,
    pts: [
      [0.18, 0.92],
      [0.24, 0.6],
      [0.2, 0, 1],
      [0.34, 0.68],
      [0.56, 1],
      [0.7, 0.7],
      [0.66, 0, 1],
      [0.8, 0.68],
      [1.02, 1],
      [1.16, 0.7],
      [1.14, 0.22],
      [1.3, 0],
      [1.46, 0.22],
    ],
  },
  n: {
    w: 1.1,
    pts: [
      [0.18, 0.92],
      [0.24, 0.6],
      [0.2, 0, 1],
      [0.34, 0.68],
      [0.58, 1],
      [0.76, 0.7],
      [0.74, 0.22],
      [0.9, 0],
      [1.06, 0.22],
    ],
  },
  o: {
    w: 1,
    pts: [
      [0.6, 0.94],
      [0.38, 1],
      [0.1, 0.5],
      [0.4, 0],
      [0.74, 0.5],
      [0.52, 0.97],
      [0.62, 0.78],
      [0.96, 0.8],
    ],
  },
  p: {
    w: 1.08,
    pts: [
      [0.24, 0.98, 1],
      [0.2, 0.2],
      [0.14, -0.95, 1],
      [0.24, 0.4],
      [0.52, 1],
      [0.84, 0.56],
      [0.56, 0.01],
      [0.26, 0.14, 1],
      [0.6, -0.01],
      [1.04, 0.22],
    ],
  },
  q: {
    w: 1.14,
    pts: [...BOWL, [0.8, 0.98, 1], [0.76, -0.3], [0.86, -0.9], [1, -0.6], [0.84, -0.08], [1.1, 0.22]],
  },
  r: {
    w: 0.92,
    pts: [
      [0.2, 0.86],
      [0.27, 1.06, 1],
      [0.36, 0.88],
      [0.62, 0.9, 1],
      [0.56, 0.3],
      [0.7, 0],
      [0.88, 0.22],
    ],
  },
  s: {
    w: 0.84,
    pts: [
      [0.3, 0.7],
      [0.42, 1.06, 1],
      [0.6, 0.5],
      [0.46, 0.03],
      [0.14, 0.1, 1],
      [0.46, 0],
      [0.8, 0.22],
    ],
  },
  t: {
    w: 0.7,
    pts: [
      [0.32, 1],
      [0.36, 1.66, 1],
      [0.27, 0.4],
      [0.42, 0],
      [0.66, 0.22],
    ],
    bar: [0.04, 1.06, 0.68, 1.12],
  },
  u: {
    w: 1.1,
    pts: [
      [0.22, 0.98, 1],
      [0.18, 0.34],
      [0.38, 0],
      [0.68, 0.4],
      [0.78, 0.98, 1],
      [0.75, 0.28],
      [0.9, 0],
      [1.06, 0.22],
    ],
  },
  v: {
    w: 1.02,
    pts: [
      [0.18, 0.92],
      [0.27, 0.6],
      [0.3, 0.12],
      [0.44, 0.02],
      [0.72, 0.5],
      [0.66, 0.97],
      [0.7, 0.78],
      [0.98, 0.8],
    ],
  },
  w: {
    w: 1.4,
    pts: [
      [0.22, 0.98, 1],
      [0.18, 0.34],
      [0.36, 0],
      [0.62, 0.4],
      [0.68, 0.94, 1],
      [0.64, 0.34],
      [0.82, 0],
      [1.12, 0.5],
      [1.04, 0.97],
      [1.08, 0.78],
      [1.36, 0.8],
    ],
  },
  x: {
    w: 0.92,
    pts: [
      [0.16, 0.86],
      [0.32, 0.94],
      [0.5, 0.3],
      [0.68, 0],
      [0.88, 0.22],
    ],
    bar: [0.8, 1, 0.1, 0],
  },
  y: {
    w: 1.1,
    pts: [
      [0.22, 0.98, 1],
      [0.18, 0.4],
      [0.38, 0.06],
      [0.68, 0.44],
      [0.78, 0.98, 1],
      [0.7, 0],
      [0.52, -0.86],
      [0.2, -0.84],
      [0.4, -0.36],
      [1.06, 0.22],
    ],
  },
  z: {
    w: 0.94,
    pts: [
      [0.16, 0.86],
      [0.3, 0.98],
      [0.74, 0.96, 1],
      [0.14, 0.04, 1],
      [0.46, 0.06],
      [0.9, 0.22],
    ],
  },
};

const SLANT = 0.17;
const SPACE = 0.7;

/** How far it goes over and under its line. */
export const UP = 2.3;
export const DOWN = 1.1;

/** Whether the pen knows all of its letters. It only knows those from a to z. */
export const knows = (name: string) => /^[a-z ]+$/i.test(name.trim());

const plain = (name: string) => [...name.trim().toLowerCase()];

/** How wide it is, when a small letter is 1 high. */
export const widthOf = (name: string) =>
  plain(name).reduce((sum, letter) => sum + (LETTERS[letter]?.w ?? SPACE), 0) + 1.5;

export type Hand = {
  /** The line, as x and y in turn. */
  line: number[];
  /** Dots and bars that the pen has to lift for, and how much of the line is written when their turn comes. */
  extra: ({ at: number } & ({ dot: [number, number] } | { bar: [number, number, number, number] }))[];
};

/** Writes it, beginning at the left. `size` is how high a small letter is, in pixels, and `y` is where it stands. */
export function write(name: string, size: number, y: number): Hand {
  const knots: Knot[] = [[-0.3, 0.1]];
  const extra: Hand['extra'] = [];
  const place = (a: number, b: number): [number, number] => [(0.4 + a + b * SLANT) * size, y - b * size];
  let x = 0;

  for (const letter of plain(name)) {
    const shape = LETTERS[letter];

    if (!shape) {
      x += SPACE;
      continue;
    }

    for (const [a, b, corner] of shape.pts) knots.push([x + a, b, corner]);
    const { dot, bar } = shape;
    if (dot) extra.push({ at: knots.length, dot: place(x + dot[0], dot[1]) });

    if (bar)
      extra.push({
        at: knots.length,
        bar: [...place(x + bar[0], bar[1]), ...place(x + bar[2], bar[3])],
      });

    x += shape.w;
  }

  knots.push([x + 0.35, 0.3]);
  const line: number[] = [];

  /* A soft curve through all knots. At a corner it stops and starts anew. */
  for (let i = 0; i < knots.length - 1; i++) {
    const [b, c] = [knots[i], knots[i + 1]];
    const a = b[2] || !i ? b : knots[i - 1];
    const d = c[2] ? c : (knots[i + 2] ?? c);
    const steps = 10;

    for (let j = 0; j < steps; j++) {
      const t = j / steps;

      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);

      line.push(...place(at(0), at(1)));
    }
  }

  const [endX, endY] = knots[knots.length - 1];
  line.push(...place(endX, endY));
  for (const one of extra) one.at /= knots.length;
  return { line, extra };
}
