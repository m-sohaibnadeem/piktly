/**
 * A smooth curve through the numbers that never goes above or below them: it does not show a peak that was
 * not there. `n` + 1 heights, evenly along it.
 */
export function curve(values: number[], count: number) {
  const out = new Float64Array(count + 1);
  const last = values.length - 1;
  if (last < 1) return out.fill(values[0] ?? 0);
  const list = values.slice(1).map((y, i) => y - values[i]);

  const otherValues = values.map((_, i) =>
    i === 0
      ? list[0]
      : i === last
        ? list[last - 1]
        : list[i - 1] * list[i] <= 0
          ? 0
          : (2 * list[i - 1] * list[i]) / (list[i - 1] + list[i]),
  );

  for (let j = 0; j <= count; j++) {
    const q = (j / count) * last;
    const i = Math.min(last - 1, Math.floor(q));
    const t = q - i;
    const t2 = t * t;
    const t3 = t2 * t;

    out[j] =
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * otherValues[i] +
      (3 * t2 - 2 * t3) * values[i + 1] +
      (t3 - t2) * otherValues[i + 1];
  }

  return out;
}

/** Round numbers for the axis, and where it begins and ends. */
export function ticks(min: number, max: number, count = 3) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { lo: 0, hi: 1, marks: [0, 1] };
  if (max <= min) {
    max = min + 1;
  }

  const rough = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * power).find((k) => k >= rough * 0.999)!;
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const marks: number[] = [];
  for (let k = 0; lo + k * step <= hi + step * 1e-6; k++) marks.push(+(lo + k * step).toPrecision(12));
  return { lo, hi, marks };
}

/** The same step between all of them, and the last one if there is room for it. */
export const even = (last: number, step: number) => {
  const values = Array.from({ length: Math.floor(last / step) + 1 }, (_, k) => k * step);
  const rest = last - values[values.length - 1];
  if (rest && rest < step * 0.6) values.pop();
  return rest ? [...values, last] : values;
};
