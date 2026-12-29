/**
 * It is only steady when every step is equally long. Steps that change with the screen feed it until it
 * flies off the page: at 120 Hz that happened.
 */
const STEP = 0.002;

/** A string held at both ends. `u` is how far each piece of it hangs below the straight line, in pixels. */
export function createString(count = 40, { speed = 230, damp = 5 } = {}) {
  const values = new Float64Array(count + 1);
  const data = new Float64Array(count + 1);
  const numbers = new Float64Array(count + 1);
  const c = speed * speed;
  let spare = 0;

  return {
    n: count,
    u: values,
    /** Where it hangs at `t`, from 0 to 1. */
    at(t: number) {
      const x = Math.max(0, Math.min(1, t)) * count;
      const i = Math.min(count - 1, Math.floor(x));
      return values[i] + (values[i + 1] - values[i]) * (x - i);
    },

    /** Presses on it for the next step. */
    push(t: number, a: number) {
      const x = Math.max(0.03, Math.min(0.97, t)) * count;
      let sum = 0;
      const list: number[] = [];
      const from = Math.max(1, Math.floor(x) - 3);
      const to = Math.min(count - 1, from + 7);

      for (let i = from; i <= to; i++) {
        const decay = Math.exp(-((i - x) ** 2) / 3);
        list.push(decay);
        sum += decay;
      }

      for (let i = from; i <= to; i++) numbers[i] += (a * list[i - from]) / sum;
    },

    /** Plucks it. */
    kick(t: number, by: number) {
      const x = Math.max(0.05, Math.min(0.95, t)) * count;
      for (let i = 1; i < count; i++) data[i] += by * Math.exp(-((i - x) ** 2) / 6);
    },

    /**
     * Lets time pass, in steps of the same length on every screen. `each` is for forces that work on it all
     * the while.
     */
    run(dt: number, each?: (h: number) => void) {
      spare = Math.min(0.05, spare + dt);

      for (; spare >= STEP; spare -= STEP) {
        each?.(STEP);
        this.step(STEP);
      }
    },

    step(h: number) {
      for (let i = 1; i < count; i++)
        data[i] +=
          ((values[i - 1] - 2 * values[i] + values[i + 1]) * c +
            numbers[i] -
            data[i] * damp +
            0.0025 * c * (data[i - 1] - 2 * data[i] + data[i + 1]) * h) *
          h;

      for (let i = 1; i < count; i++) {
        values[i] += data[i] * h;
        numbers[i] = 0;
      }

      if (!(Math.abs(values[count >> 1]) + Math.abs(values[count >> 2]) < 600)) this.rest();
    },
    v: data,
    get still() {
      for (let i = 1; i < count; i++) if (Math.abs(values[i]) > 0.06 || Math.abs(data[i]) > 3) return false;
      return true;
    },

    rest() {
      spare = 0;
      values.fill(0);
      data.fill(0);
      numbers.fill(0);
    },
  };
}
