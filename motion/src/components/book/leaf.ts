/**
 * One leaf of a book on its way from one side to the other. It is paper: it is folded along one straight
 * line, does not get any longer, and stays sewn to the spine.
 */
export type Dot = { x: number; y: number };

export type Fold = {
  /** What is left of the front. Null: all of it. */
  front: Dot[] | null;
  /** What can be seen of the back, in its own corner to corner. Empty: nothing. */
  back: Dot[];
  /** Where the back lies. */
  matrix: [number, number, number, number, number, number];
  /** The fold itself: a place on it, and in which direction the free side is. */
  at: Dot;
  way: Dot;
  /** How wide the part is that has been turned over. */
  wide: number;
};

/** The hand can be anywhere, but the paper only comes this far. */
export function reach(hand: Dot, corner: Dot, w: number, h: number): Dot {
  let { x, y } = hand;

  const keep = (sx: number, sy: number, most: number) => {
    const far = Math.hypot(x - sx, y - sy);
    if (far <= most) return;
    x = sx + ((x - sx) * most) / far;
    y = sy + ((y - sy) * most) / far;
  };

  keep(0, corner.y, w);
  keep(0, h - corner.y, Math.hypot(w, h));
  return { x, y };
}

/** The part of a shape that lies on one side of a line. */
function cut(shape: Dot[], at: Dot, way: Dot, side: 1 | -1): Dot[] {
  const out: Dot[] = [];
  const over = (dot: Dot) => ((dot.x - at.x) * way.x + (dot.y - at.y) * way.y) * side;

  shape.forEach((dot, i) => {
    const next = shape[(i + 1) % shape.length];
    const [a, b] = [over(dot), over(next)];
    if (a >= 0) out.push(dot);

    if (a >= 0 !== b >= 0) {
      const t = a / (a - b);
      out.push({ x: dot.x + (next.x - dot.x) * t, y: dot.y + (next.y - dot.y) * t });
    }
  });

  return out;
}

export function foldOf(hand: Dot, corner: Dot, w: number, h: number): Fold {
  const far = Math.hypot(corner.x - hand.x, corner.y - hand.y);
  const at = { x: (corner.x + hand.x) / 2, y: (corner.y + hand.y) / 2 };
  const way = far < 0.5 ? { x: 1, y: 0 } : { x: (corner.x - hand.x) / far, y: (corner.y - hand.y) / far };

  const page = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  if (far < 0.5) return { front: null, back: [], matrix: [1, 0, 0, 1, 0, 0], at, way, wide: 0 };

  /* The back is the page mirrored in the fold, and mirrored once more because you see it from behind. */
  const over = (w - at.x) * way.x - at.y * way.y;

  return {
    front: cut(page, at, way, -1),
    back: cut(page, at, way, 1).map(({ x, y }) => ({ x: w - x, y })),
    matrix: [
      2 * way.x * way.x - 1,
      2 * way.x * way.y,
      -2 * way.x * way.y,
      1 - 2 * way.y * way.y,
      w - 2 * over * way.x,
      -2 * over * way.y,
    ],
    at,
    way,
    wide: far / 2,
  };
}

export const polygon = (shape: Dot[]) =>
  shape.length < 3
    ? 'polygon(0 0)'
    : `polygon(${shape.map(({ x, y }) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join()})`;
