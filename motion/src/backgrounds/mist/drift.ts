/** Fog that can be laid side by side without a seam. It is worked out once, and then it only has to be moved. */
export const DRIFT = 256;

export function drift(): Uint8Array {
  const out = new Float32Array(DRIFT * DRIFT);
  let seed = 7;

  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

  for (let cells = 4, much = 0.52; cells <= 64; cells *= 2, much *= 0.5) {
    const way = Array.from({ length: cells * cells }, () => next() * Math.PI * 2);
    const side = DRIFT / cells;

    const slope = (i: number, j: number, x: number, y: number) => {
      const angle = way[(j % cells) * cells + (i % cells)];
      return Math.cos(angle) * x + Math.sin(angle) * y;
    };

    for (let y = 0, k = 0; y < DRIFT; y++)
      for (let x = 0; x < DRIFT; x++, k++) {
        const i = Math.floor(x / side);
        const j = Math.floor(y / side);
        const u = x / side - i;
        const v = y / side - j;
        const across = ease(u);
        const top = slope(i, j, u, v) * (1 - across) + slope(i + 1, j, u - 1, v) * across;
        const foot = slope(i, j + 1, u, v - 1) * (1 - across) + slope(i + 1, j + 1, u - 1, v - 1) * across;
        out[k] += (top + (foot - top) * ease(v)) * much;
      }
  }

  return Uint8Array.from(out, (value) => Math.max(0, Math.min(255, 128 + value * 210)));
}
