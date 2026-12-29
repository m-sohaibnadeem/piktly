export type Point = [x: number, y: number];
export type Strip = { points: Point[]; closed?: boolean };
type Letter = {
  wide?: number;
  /** Made for any height, because the paper can be pulled. The floor is 0, and up is less. */
  strips: (top: number, middle: number) => Strip[];
  /** Where its two eyes are, from the top. */
  eyes: Point[];
};

/** How wide the paper is, and half of it: the middle of a strip that lies along the edge. */
export const PAPER = 32;
const L = PAPER / 2;
const R = 100 - L;
const F = -L;
/** A corner that is cut off. */
const C = 22;

const over: [Point, Point] = [
  [36, L],
  [64, L],
];
const apart: [Point, Point] = [
  [L, 20],
  [R, 20],
];
const line = (...points: Point[]): Strip => ({ points });
const ring = (...points: Point[]): Strip => ({ points, closed: true });
const bowl = (a: number, b: number): Strip =>
  line([L, a], [R - C, a], [R, a + C], [R, b - C], [R - C, b], [L, b]);

/** Every letter is a strip of paper, folded at the corners. `t` is the middle of the strip at the top, `m` the one in between. */
const LETTERS: Record<string, Letter> = {
  A: {
    strips: (t, m) => [
      line([L, m], [R, m]),
      line([L, 0], [L, t + C], [L + C, t], [R - C, t], [R, t + C], [R, 0]),
    ],
    eyes: over,
  },
  B: { strips: (t, m) => [bowl(m, F), bowl(t, m), line([L, 0], [L, t - L])], eyes: over },
  C: {
    strips: (t) => [line([R + L, t], [L + C, t], [L, t + C], [L, F - C], [L + C, F], [R + L, F])],
    eyes: over,
  },
  D: {
    strips: (t) => [ring([L, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [L, F])],
    eyes: over,
  },
  E: { strips: (t, m) => [line([L, m], [84, m]), line([100, t], [L, t], [L, F], [100, F])], eyes: over },
  F: { strips: (t, m) => [line([L, m], [84, m]), line([100, t], [L, t], [L, 0])], eyes: over },
  G: {
    strips: (t, m) => [
      line([100, t], [L + C, t], [L, t + C], [L, F - C], [L + C, F], [R, F], [R, m], [54, m]),
    ],
    eyes: over,
  },
  H: {
    strips: (t, m) => [line([L, m], [R, m]), line([L, 0], [L, t - L]), line([R, 0], [R, t - L])],
    eyes: apart,
  },
  I: {
    wide: 48,
    strips: (t) => [line([24, 0], [24, t - L])],
    eyes: [
      [15.5, 18],
      [32.5, 18],
    ],
  },
  J: {
    strips: (t) => [line([R, t - L], [R, F - C], [R - C, F], [L + C, F], [L, F - C], [L, F - 40])],
    eyes: [
      [76, 18],
      [92, 18],
    ],
  },
  K: {
    strips: (t, m) => [
      line([R, 0], [R, m + 34], [52, m], [R, m - 34], [R, t - L]),
      line([L, m], [56, m]),
      line([L, 0], [L, t - L]),
    ],
    eyes: apart,
  },
  L: {
    wide: 90,
    strips: (t) => [line([L, t - L], [L, F], [90, F])],
    eyes: [
      [8, 18],
      [24, 18],
    ],
  },
  M: {
    wide: 132,
    strips: (t) => [
      line([66, t], [66, 0]),
      line([L, 0], [L, t + C], [L + C, t], [116 - C, t], [116, t + C], [116, 0]),
    ],
    eyes: [
      [50, L],
      [82, L],
    ],
  },
  N: { strips: (t) => [line([L, 0], [L, t], [R - C, t], [R, t + C], [R, 0])], eyes: over },
  O: {
    strips: (t) => [
      ring([L + C, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [L + C, F], [L, F - C], [L, t + C]),
    ],
    eyes: over,
  },
  P: { strips: (t, m) => [bowl(t, m + 8), line([L, 0], [L, t - L])], eyes: over },
  Q: {
    strips: (t) => [
      ring([L + C, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [L + C, F], [L, F - C], [L, t + C]),
      line([54, F - 34], [96, 6]),
    ],
    eyes: over,
  },
  R: {
    strips: (t, m) => [line([44, m], [R, m + 40], [R, 0]), bowl(t, m), line([L, 0], [L, t - L])],
    eyes: over,
  },
  S: {
    strips: (t, m) => [
      line(
        [100, t],
        [L + C, t],
        [L, t + C],
        [L, m - C / 2],
        [L + C / 2, m],
        [R - C / 2, m],
        [R, m + C / 2],
        [R, F - C],
        [R - C, F],
        [0, F],
      ),
    ],
    eyes: over,
  },
  T: { strips: (t) => [line([50, 0], [50, t]), line([0, t], [100, t])], eyes: over },
  U: {
    strips: (t) => [line([L, t - L], [L, F - C], [L + C, F], [R - C, F], [R, F - C], [R, t - L])],
    eyes: apart,
  },
  V: { strips: (t) => [line([L, t - L], [L, F - 44], [50, F - 6], [R, F - 44], [R, t - L])], eyes: apart },
  W: {
    wide: 132,
    strips: (t) => [
      line([66, F], [66, t + 30]),
      line([L, t - L], [L, F - C], [L + C, F], [116 - C, F], [116, F - C], [116, t - L]),
    ],
    eyes: [
      [L, 20],
      [116, 20],
    ],
  },
  X: {
    strips: (t, m) => [
      line([L, 0], [L, m + 36], [50, m], [R, m - 36], [R, t - L]),
      line([L, t - L], [L, m - 36], [50, m], [R, m + 36], [R, 0]),
    ],
    eyes: apart,
  },
  Y: {
    strips: (t, m) => [
      line([50, 0], [50, m]),
      line([L, t - L], [L, m - 36], [50, m], [R, m - 36], [R, t - L]),
    ],
    eyes: apart,
  },
  Z: { strips: (t) => [line([0, t], [R, t], [R, t + 26], [L, F - 26], [L, F], [100, F])], eyes: over },
  0: {
    strips: (t) => [
      ring([L + C, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [L + C, F], [L, F - C], [L, t + C]),
    ],
    eyes: over,
  },
  1: {
    wide: 66,
    strips: (t) => [line([0, t], [50, t], [50, 0])],
    eyes: [
      [18, L],
      [44, L],
    ],
  },
  2: {
    strips: (t, m) => [line([0, t], [R - C, t], [R, t + C], [R, m], [L, m], [L, F], [100, F])],
    eyes: over,
  },
  3: {
    strips: (t, m) => [
      line([24, m], [R, m]),
      line([0, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [0, F]),
    ],
    eyes: over,
  },
  4: {
    strips: (t, m) => [line([L, t - L], [L, m + 14], [100, m + 14]), line([R - 8, t - L], [R - 8, 0])],
    eyes: [
      [L, 20],
      [R - 8, 20],
    ],
  },
  5: {
    strips: (t, m) => [
      line([100, t], [L, t], [L, m], [R - C, m], [R, m + C], [R, F - C], [R - C, F], [0, F]),
    ],
    eyes: over,
  },
  6: {
    strips: (t, m) => [line([96, t], [L + C, t], [L, t + C], [L, F], [R, F], [R, m], [L, m])],
    eyes: over,
  },
  7: { strips: (t, m) => [line([0, t], [R, t], [R, t + 26], [44, m + 14], [44, 0])], eyes: over },
  8: {
    strips: (t, m) => [
      line([L, m], [R, m]),
      ring([L + C, t], [R - C, t], [R, t + C], [R, F - C], [R - C, F], [L + C, F], [L, F - C], [L, t + C]),
    ],
    eyes: over,
  },
  9: { strips: (t, m) => [line([4, F], [R - C, F], [R, F - C], [R, t], [L, t], [L, m], [R, m])], eyes: over },
  '.': { wide: 40, strips: () => [line([4, F], [36, F])], eyes: [] },
  '-': { wide: 70, strips: (_, m) => [line([6, m], [64, m])], eyes: [] },
};

/** Letters with a sign on them have none here: É is E. Whatever isn't in the alphabet is undefined. */
export const letterOf = (char: string): Letter | undefined =>
  LETTERS[char.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()];

export const canWrite = (text: string) => [...text].every((char) => char === ' ' || letterOf(char));

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const unit = ([x, y]: Point): Point => {
  const far = Math.hypot(x, y) || 1;
  return [x / far, y / far];
};

/** One side of the strip at a corner: there the paper before and the paper after meet. */
const corner = (at: Point, before: Point | undefined, after: Point | undefined, side: number): Point => {
  const a = before ?? after!;
  const b = after ?? before!;
  const normal = unit([-(a[1] + b[1]), a[0] + b[0]]);
  const long = (side * L) / (normal[0] * -a[1] + normal[1] * a[0]);
  return [at[0] + normal[0] * long, at[1] + normal[1] * long];
};

export type Faces = { flat: string; up: string; slant: string };

/** The paper of a letter that is so tall, in three parts: light falls on each direction in another way. */
export const facesOf = (letter: Letter, tall: number): Faces => {
  const faces: Faces = { flat: '', up: '', slant: '' };
  const top = -tall + L;

  for (const { points, closed } of letter.strips(top, (top + F) / 2)) {
    const count = points.length;
    const next = (i: number) => (closed || i + 1 < count ? points[(i + 1) % count] : undefined);
    const way = points.map((point, i) => {
      const to = next(i);
      return to && unit(minus(to, point));
    });

    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const j = (i + 1) % count;
      const before = i || closed ? way[(i - 1 + count) % count] : undefined;
      const [a, b] = [1, -1].map((side) => corner(points[i], before, way[i], side));
      const [c, d] = [-1, 1].map((side) =>
        corner(points[j], way[i], closed || j < count - 1 ? way[j] : undefined, side),
      );
      const [x, y] = way[i]!;
      const face = Math.abs(y) < 0.01 ? 'flat' : Math.abs(x) < 0.01 ? 'up' : 'slant';
      faces[face] += 'M' + [a, b, c, d].map((one) => one.map((n) => n.toFixed(2)).join(' ')).join('L') + 'Z';
    }
  }

  return faces;
};
