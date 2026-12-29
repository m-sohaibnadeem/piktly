import type { Box } from '../../foundation/matter';
export type P = [number, number];

export type Loop = {
  pts: P[];
  long: number;
  /** Of which island, and the how manieth around it. */
  of: number;
  lap: number;
};

/** How far it is to the nearest of them. Less than nothing inside. */
export const far = (list: Box[], x: number, y: number) => {
  let d = 1e9;

  for (const box of list) {
    const qx = Math.abs(x - box.x - box.w / 2) - box.w / 2;
    const qy = Math.abs(y - box.y - box.h / 2) - box.h / 2;
    const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
    if (distance < d) d = distance;
  }

  return d;
};

/** The same, but where two of them meet it goes around in a bend, as a rake does. */
export const bent = (list: Box[], x: number, y: number) => {
  let d = 1e9;

  for (const box of list) {
    const e = far([box], x, y);

    if (d > 1e8) {
      d = e;
      continue;
    }

    const k = 64;
    const t = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - t * t * t * k * (1 / 6);
  }

  return d;
};

/** Those that stand so close that the rake goes around them together. */
export function islands(list: Box[], gap: number): Box[][] {
  const out: Box[][] = [];

  for (const box of list) {
    const near = out.filter((boxes) =>
      boxes.some(
        (candidate) =>
          Math.max(candidate.x - box.x - box.w, box.x - candidate.x - candidate.w, 0) ** 2 +
            Math.max(candidate.y - box.y - box.h, box.y - candidate.y - candidate.h, 0) ** 2 <
          gap * gap,
      ),
    );

    const all = [box, ...near.flat()];
    for (const boxes of near) out.splice(out.indexOf(boxes), 1);
    out.push(all);
  }

  return out;
}

export const length = (points: P[]) => {
  let l = 0;

  for (let i = 1; i < points.length; i++)
    l += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);

  return l;
};

/** Points at the same distance from each other. */
export function even(points: P[], step: number): P[] {
  const out: P[] = [points[0]];
  let left = step;

  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i - 1];
    const [a, b] = points[i];
    let distance = Math.hypot(a - x, b - y);

    while (distance >= left) {
      const k = left / distance;
      x += (a - x) * k;
      y += (b - y) * k;
      out.push([x, y]);
      distance -= left;
      left = step;
    }

    left -= distance;
  }

  const lastPoint = points[points.length - 1];
  const o = out[out.length - 1];
  if (Math.hypot(lastPoint[0] - o[0], lastPoint[1] - o[1]) > step * 0.3) out.push(lastPoint);
  return out;
}

/**
 * The lines at a distance around an island: closed, and begun at the top. Found square by square on a grid.
 */
export function around(list: Box[], at: number): P[][] {
  const G = 9;
  const m = at + G * 3;
  const x0 = Math.min(...list.map((box) => box.x)) - m;
  const y0 = Math.min(...list.map((box) => box.y)) - m;
  const nx = Math.ceil((Math.max(...list.map((box) => box.x + box.w)) + m - x0) / G) + 1;
  const ny = Math.ceil((Math.max(...list.map((box) => box.y + box.h)) + m - y0) / G) + 1;
  const values = new Float32Array(nx * ny);

  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) values[j * nx + i] = bent(list, x0 + i * G, y0 + j * G) - at;

  const next = new Map<
    number,
    [number, P, P]
  >(); /* Every edge of the grid has a number. A line goes in over one and out over another, with the island at its right hand. */

  const top = (i: number, j: number) => (j * nx + i) * 2;
  const side = (i: number, j: number) => (j * nx + i) * 2 + 1;
  const cut = (a: number, b: number) => a / (a - b);

  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = values[j * nx + i];
      const b = values[j * nx + i + 1];
      const c = values[(j + 1) * nx + i + 1];
      const d = values[(j + 1) * nx + i];
      const s = (a < 0 ? 1 : 0) + (b < 0 ? 2 : 0) + (c < 0 ? 4 : 0) + (d < 0 ? 8 : 0);
      if (!s || s === 15) continue;
      const X = x0 + i * G;
      const Y = y0 + j * G;

      const items: [number, P][] = [
        [top(i, j), [X + cut(a, b) * G, Y]],
        [side(i + 1, j), [X + G, Y + cut(b, c) * G]],
        [top(i, j + 1), [X + cut(d, c) * G, Y + G]],
        [side(i, j), [X, Y + cut(a, d) * G]],
      ];

      const go = (p: number, index: number) =>
        next.set(items[p][0], [items[index][0], items[p][1], items[index][1]]);

      for (const [p, q] of (
        {
          1: [[3, 0]],
          2: [[0, 1]],
          3: [[3, 1]],
          4: [[1, 2]],
          5: [
            [3, 0],
            [1, 2],
          ],
          6: [[0, 2]],
          7: [[3, 2]],
          8: [[2, 3]],
          9: [[2, 0]],
          10: [
            [0, 1],
            [2, 3],
          ],
          11: [[2, 1]],
          12: [[1, 3]],
          13: [[1, 0]],
          14: [[0, 3]],
        } as Record<number, number[][]>
      )[s])
        go(p, q);
    }

  const out: P[][] = [];

  while (next.size) {
    const first = next.keys().next().value!;
    const points: P[] = [];
    let k = first;

    while (next.has(k)) {
      const [n, from] = next.get(k)!;
      next.delete(k);
      points.push(from);
      k = n;
    }

    if (k !== first || points.length < 6) continue;
    let hi = 0;

    points.forEach((item, i) => {
      if (item[1] < points[hi][1] - 0.5) hi = i;
    });

    const turned = [...points.slice(hi), ...points.slice(0, hi)];
    turned.push(turned[0]);
    let area = 0;

    for (let i = 1; i < turned.length; i++)
      area += turned[i - 1][0] * turned[i][1] - turned[i][0] * turned[i - 1][1];

    if (area < 0) out.push(even(round(turned.reverse()), 7));
  }

  return out;
}

/** Takes the small steps of the grid out of a closed line. */
const round = (points: P[]) => {
  let list = points.slice(0, -1);

  for (let k = 0; k < 2; k++) {
    const count = list.length;

    list = list.map((item, i) => {
      const previousPoint = list[(i + count - 1) % count];
      const nextPoint = list[(i + 1) % count];

      return [
        item[0] * 0.5 + (previousPoint[0] + nextPoint[0]) * 0.25,
        item[1] * 0.5 + (previousPoint[1] + nextPoint[1]) * 0.25,
      ] as P;
    });
  }

  list.push(list[0]);
  return list;
};
