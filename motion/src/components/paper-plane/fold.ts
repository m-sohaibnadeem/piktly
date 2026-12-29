/**
 * A sheet of paper, and where it is folded to be a plane. Everything is worked out for the right half, and
 * the left one is its mirror.
 */
type Dot = {
  u: number;
  v: number;
  x: number;
  y: number;
  /** The fold that the edge from here to the next one lies on. Without it, it is the edge of the paper. */
  crease?: Turn;
};

/** A fold: around the line through `x`, `y` in the direction of `dx`, `dy`. */
type Hinge = { x: number; y: number; dx: number; dy: number; turn: Turn };

/** The four folds, one after the other: both corners, both sides, the wings, and the middle. */
export type Turn = 'corner' | 'side' | 'wing' | 'half';
export type Turns = Record<Turn, number>;

export type Face = {
  dots: { u: number; v: number; crease?: Turn }[];
  hinges: Hinge[];
  /** How many layers of paper are under it: when only the corners are folded, and at the end. */
  early: number;
  layer: number;
  wing: boolean;
  left: boolean;
};

type Work = { dots: Dot[]; hinges: Hinge[]; early: number; layer: number; wing: boolean };

/** On which side of the fold a place is. More than 0 is what moves. */
const side = (hinge: Hinge, dot: Dot) => (dot.x - hinge.x) * hinge.dy - (dot.y - hinge.y) * hinge.dx;

function cut(work: Work, hinge: Hinge): [stays: Work | null, moves: Work | null] {
  const parts: [Dot[], Dot[]] = [[], []];

  work.dots.forEach((dot, i) => {
    const next = work.dots[(i + 1) % work.dots.length];
    const a = side(hinge, dot);
    const b = side(hinge, next);
    const crosses = (a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6);
    const crease = hinge.turn;
    /* A corner that lies on the fold: where the paper goes on beyond it, this piece ends at the crease. */
    if (a <= 1e-6) parts[0].push(a > -1e-6 && b > 1e-6 ? { ...dot, crease } : dot);
    if (a >= -1e-6) parts[1].push(a < 1e-6 && b < -1e-6 ? { ...dot, crease } : dot);

    if (crosses) {
      const k = a / (a - b);
      const mix = (key: 'u' | 'v' | 'x' | 'y') => dot[key] + (next[key] - dot[key]) * k;
      const middle = { u: mix('u'), v: mix('v'), x: mix('x'), y: mix('y'), crease: dot.crease };
      parts[a > 0 ? 1 : 0].push({ ...middle, crease });
      parts[a > 0 ? 0 : 1].push(middle);
    }
  });

  const has = (dots: Dot[]) => dots.length > 2 && dots.some((dot) => Math.abs(side(hinge, dot)) > 0.01);
  return [
    has(parts[0]) ? { ...work, dots: parts[0] } : null,
    has(parts[1]) ? { ...work, dots: parts[1] } : null,
  ];
}

/** Where it lies when it has been folded over. */
const over = (hinge: Hinge, dot: Dot): Dot => {
  const away = side(hinge, dot);
  return { ...dot, x: dot.x - 2 * away * hinge.dy, y: dot.y + 2 * away * hinge.dx };
};

/** The pieces of a sheet that is `w` wide and `h` high, with its nose in the middle of the upper edge. */
export function plane(w: number, h: number): Face[] {
  const half = w / 2;
  const at = (u: number, v: number): Dot => ({ u, v, x: u, y: v });
  let all: Work[] = [
    { dots: [at(0, 0), at(half, 0), at(half, h), at(0, h)], hinges: [], early: 0, layer: 0, wing: false },
  ];

  const fold = (x: number, y: number, dx: number, dy: number, turn: Turn, flat: boolean) => {
    const long = Math.hypot(dx, dy);
    const hinge: Hinge = { x, y, dx: dx / long, dy: dy / long, turn };
    const most = Math.max(...all.map((work) => work.layer));

    all = all.flatMap((work) => {
      const [stays, moves] = cut(work, hinge);
      const out: Work[] = stays ? [stays] : [];

      if (moves)
        out.push({
          dots: flat ? moves.dots.map((dot) => over(hinge, dot)) : moves.dots,
          hinges: [...moves.hinges, hinge],
          early: turn === 'corner' ? 1 : moves.early,
          /* What was on top is at the bottom when it has been turned over. */
          layer: flat ? most * 2 + 1 - moves.layer : moves.layer,
          wing: turn === 'wing' || moves.wing,
        });

      return out;
    });
  };

  const corner = Math.min(half, h * 0.5);
  fold(0, 0, corner, corner, 'corner', true);
  const angle = Math.atan2(corner, corner) / 2;
  fold(0, 0, Math.sin(angle), Math.cos(angle), 'side', true);
  fold(Math.min(w * 0.085, h * 0.08), 0, 0, 1, 'wing', false);

  return all.flatMap(({ dots, hinges, early, layer, wing }) => {
    const face = (left: boolean): Face => ({
      dots: dots.map(({ u, v, crease }, i) => ({
        u,
        v,
        crease: crease ?? (u < 0.01 && dots[(i + 1) % dots.length].u < 0.01 ? 'half' : undefined),
      })),
      hinges: [...hinges, { x: 0, y: 0, dx: 0, dy: 1, turn: 'half' as const }],
      early,
      layer,
      wing,
      left,
    });

    return [face(false), face(true)];
  });
}

export type Point3 = [x: number, y: number, z: number];

/** Where a place on the sheet is in the air. */
export function place(face: Face, u: number, v: number, turns: Turns): Point3 {
  let [x, y, z]: Point3 = [u, v, 0];

  for (const hinge of face.hinges) {
    const angle = turns[hinge.turn];
    if (!angle) continue;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const { dx, dy } = hinge;
    const px = x - hinge.x;
    const py = y - hinge.y;
    /* A turn around an axis that lies in the paper. */
    const along = px * dx + py * dy;
    const ox = px - along * dx;
    const oy = py - along * dy;
    const nx = hinge.x + along * dx + ox * cos - dy * z * sin;
    const ny = hinge.y + along * dy + oy * cos + dx * z * sin;
    z = z * cos + (ox * dy - oy * dx) * sin;
    x = nx;
    y = ny;
  }

  return [face.left ? -x : x, y, z];
}
