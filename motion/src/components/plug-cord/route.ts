export type Point = [x: number, y: number];

/* Every cord is made of two curves, so that one can become the other. */
const cord = ([x, y]: Point, rest: number[]) =>
  `M${x} ${y}C${rest.slice(0, 6).join(' ')}C${rest.slice(6).join(' ')}`;

/** One curve as two. */
const half = (a: Point, b: Point, c: Point, d: Point) => {
  const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const [ab, bc, cd] = [mid(a, b), mid(b, c), mid(c, d)];
  const [abc, bcd] = [mid(ab, bc), mid(bc, cd)];
  return [...ab, ...abc, ...mid(abc, bcd), ...bcd, ...cd, ...d];
};

export const hanging = (from: Point) => {
  const [x, y] = from;
  return cord(from, [x, y + 4, x + 1, y + 7, x + 2, y + 10, x + 3, y + 13, x + 5, y + 15, x + 7, y + 17]);
};

export const across = (from: Point, [x, y]: Point, out: Point) =>
  cord(from, half(from, [from[0], from[1] + 44], [x + out[0] * 74, y + out[1] * 74 + 22], [x, y]));

export const alongside = (from: Point, [ex, ey]: Point, out: Point, lane: number) => {
  const [x, y] = from;
  const end = [lane, ey - 20, ex + out[0] * 60, ey + out[1] * 60, ex, ey];
  return cord(from, [x, y + 26, lane, y - 8, lane, y + 70, ...end]);
};
