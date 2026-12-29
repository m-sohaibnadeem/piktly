/** The picture is 720 wide. A band lies in the middle, and every tool has a peg outside of it. */
export const REST = 184;
export const PEG = 226;
export const HOLD = 11;

export type Spot = { x: number; y: number };
export const spot = (angle: number, r: number, x = 360, y = 360): Spot => ({
  x: x + r * Math.sin(angle),
  y: y - r * Math.cos(angle),
});

export const TAU = 2 * Math.PI;
const ROUND = Array.from({ length: 96 }, (_, i) => spot((i / 96) * TAU, REST));

/** Whether the way from a over b to c turns to the left. */
const left = (a: Spot, b: Spot, c: Spot) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) <= 0;

const side = (spots: Spot[]) => {
  const out: Spot[] = [];
  for (const one of spots) {
    while (out.length > 1 && left(out[out.length - 2], out[out.length - 1], one)) out.pop();
    out.push(one);
  }
  out.pop();
  return out;
};

/**
 * What a rubber band does: it takes the shortest way around everything that it holds. That is the round shape in the middle
 * and the pegs that have caught it.
 */
export const band = (pegs: Spot[]) => {
  const all = [
    ...ROUND,
    ...pegs.flatMap((peg) => Array.from({ length: 20 }, (_, i) => spot((i / 20) * TAU, HOLD, peg.x, peg.y))),
  ].sort((a, b) => a.x - b.x || a.y - b.y);

  return `M${[...side(all), ...side(all.reverse())].map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
};
