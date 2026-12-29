/**
 * How loud a recording is, from 0 to 1, many times a second. Work it out once, when you upload the file, and
 * keep the numbers with it.
 */
export function peaksFrom(wave: ArrayLike<number>, rate: number, each = 20): number[] {
  const step = Math.max(1, Math.round(rate / each));
  const out: number[] = [];
  let top = 0;

  for (let i = 0; i < wave.length; i += step) {
    let sum = 0;
    let most = 0;
    const n = Math.min(step, wave.length - i);

    for (let j = 0; j < n; j++) {
      const v = Math.abs(wave[i + j]);
      sum += v * v;
      if (v > most) most = v;
    }

    const distance = Math.sqrt(sum / n) * 0.75 + most * 0.25;
    out.push(distance);
    if (distance > top) top = distance;
  }

  return out.map((value) => +(top ? value / top : 0).toFixed(3));
}

/**
 * The same for a file. It loads and unpacks all of it, so do this for short recordings, or on your own
 * machine.
 */
export async function peaksOf(src: string, each = 20): Promise<number[]> {
  const result = await fetch(src);
  if (!result.ok) throw new Error('The recording couldn’t be loaded');
  const audio = new AudioContext();

  try {
    const answer = await audio.decodeAudioData(await result.arrayBuffer());
    return peaksFrom(answer.getChannelData(0), answer.sampleRate, each);
  } finally {
    void audio.close();
  }
}

/** The part from `a` to `b`, both from 0 to 1, in `n` heights. */
export function shorten(peaks: readonly number[] | undefined, count: number, a = 0, b = 1) {
  const out = new Float32Array(count);
  if (!peaks?.length) return out;
  const from = a * peaks.length;
  const by = ((b - a) * peaks.length) / count;

  for (let i = 0; i < count; i++) {
    const x = from + i * by;
    const l = Math.max(0, Math.floor(x));
    const r = Math.min(peaks.length, Math.max(l + 1, Math.ceil(x + by)));
    let sum = 0;
    let most = 0;

    for (let j = l; j < r; j++) {
      sum += peaks[j];
      if (peaks[j] > most) most = peaks[j];
    }

    out[i] = r > l ? (sum / (r - l)) * 0.45 + most * 0.55 : 0;
  }

  return out;
}

/** One line through all these heights, over and under the middle in turn. */
export function lineOf(item: ArrayLike<number>, entry: ArrayLike<number>, count = item.length) {
  let d = `M${item[0].toFixed(1)} ${entry[0].toFixed(1)}`;

  for (let i = 1; i < count; i++) {
    const message = ((item[i - 1] + item[i]) / 2).toFixed(1);
    d += `C${message} ${entry[i - 1].toFixed(1)} ${message} ${entry[i].toFixed(1)} ${item[i].toFixed(1)} ${entry[i].toFixed(1)}`;
  }

  return d;
}
