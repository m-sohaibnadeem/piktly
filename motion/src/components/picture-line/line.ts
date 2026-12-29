import { clamp } from '../../foundation/base';

/**
 * A string with weights on it. Between two of them it is straight, and each one pulls it down a little. When one is taken off,
 * the others feel it.
 */
export function createLine(places: number[], from: number, to: number, sag: number) {
  const n = places.length;
  const xs = [from, ...places, to];
  const mean = (to - from) / (n + 1);
  const tight = (13 * (n + 1)) ** 2 / Math.PI ** 2;
  const weight = (tight * 8 * sag) / (n + 1) ** 2;
  const y = new Float64Array(n + 2);
  const v = new Float64Array(n + 2);
  const turn = new Float64Array(n);
  const spin = new Float64Array(n);
  const heavy = new Float64Array(n).fill(1);

  const force = (i: number) =>
    (tight * (y[i - 1] - y[i]) * mean) / (xs[i] - xs[i - 1]) +
    (tight * (y[i + 1] - y[i]) * mean) / (xs[i + 1] - xs[i]) +
    weight * heavy[i - 1];

  const line = {
    xs,
    y,
    turn,
    heavy,

    /** As it hangs when nothing has moved for a while. */
    rest() {
      for (let round = 0; round < 400; round++)
        for (let i = 1; i <= n; i++) {
          const [a, b] = [mean / (xs[i] - xs[i - 1]), mean / (xs[i + 1] - xs[i])];
          y[i] = (a * y[i - 1] + b * y[i + 1] + (weight * heavy[i - 1]) / tight) / (a + b);
        }

      v.fill(0);
      turn.fill(0);
      spin.fill(0);
    },

    /** In degrees a second. */
    push(i: number, by: number) {
      spin[i] = clamp(spin[i] + by, -170, 170);
    },

    /** The string is struck, in pixels a second. */
    strike(i: number, by: number) {
      v[i + 1] += by;
    },

    step(dt: number) {
      for (let left = dt; left > 1e-6; left -= 0.004) {
        const h = Math.min(left, 0.004);
        for (let i = 1; i <= n; i++) v[i] += (force(i) - v[i] * 3.4) * h;
        for (let i = 1; i <= n; i++) y[i] += v[i] * h;

        for (let i = 0; i < n; i++) {
          /* A light peg swings faster than a picture. */
          const quick = heavy[i] > 0.5 ? 58 : 150;
          spin[i] += (-turn[i] * quick - spin[i] * 1.5 + (v[i] - v[i + 2]) * 0.24) * h;
          turn[i] = clamp(turn[i] + spin[i] * h, -32, 32);
        }
      }

      let most = 0;
      for (let i = 0; i < n; i++)
        most = Math.max(most, Math.abs(v[i + 1]), Math.abs(spin[i]), Math.abs(turn[i]) * 5);
      return most;
    },

    path: () => 'M' + xs.map((x, i) => `${x.toFixed(1)} ${y[i].toFixed(2)}`).join('L'),
  };

  line.rest();
  return line;
}

export type Line = ReturnType<typeof createLine>;
