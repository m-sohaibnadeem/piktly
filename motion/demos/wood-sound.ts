import { peaksFrom } from '../src/components/audio-player/peaks';
/** A minute in a wood, made up here out of noise and a few tones, so that the lab has something to play. */
const RATE = 16000;
const LONG = 62;
let kept: { src: string; peaks: number[]; duration: number } | null = null;
export function woodSound() {
  if (kept) return kept;
  const n = RATE * LONG;
  const o = new Float32Array(n);
  let seed = 5;
  const any = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let a = 0;
  let b = 0;
  const quiet = (s: number) =>
    1 - 0.93 * Math.min(1, Math.max(0, (s - 36.5) / 1.5)) * Math.min(1, Math.max(0, (47.2 - s) / 1.2));
  for (let i = 0; i < n; i++) {
    const s = i / RATE;
    const w = any() * 2 - 1;
    a += (w - a) * 0.045;
    b += (a - b) * 0.12;
    o[i] = b * (0.42 + 0.4 * Math.max(0, Math.sin(s * 0.9 + 1)) * Math.max(0, Math.sin(s * 0.37))) * quiet(s);
  }
  const noise = (at: number, long: number, loud: number, dull: number) => {
    let y = 0;
    const from = Math.floor(at * RATE);
    const m = Math.floor(long * RATE);
    for (let i = 0; i < m && from + i < n; i++) {
      y += (any() * 2 - 1 - y) * dull;
      const k = i / m;
      o[from + i] += y * loud * Math.min(1, k * 14) * (1 - k) ** 2;
    }
  };
  const tone = (at: number, long: number, f0: number, f1: number, loud: number, shake = 0) => {
    const from = Math.floor(at * RATE);
    const m = Math.floor(long * RATE);
    let p = 0;
    for (let i = 0; i < m && from + i < n; i++) {
      const k = i / m;
      const s = i / RATE;
      p += ((f0 + (f1 - f0) * k + shake * Math.sin(s * 88)) * 2 * Math.PI) / RATE;
      const e = Math.min(1, k * 9) * Math.min(1, (1 - k) * 5);
      o[from + i] +=
        (Math.sin(p) + 0.18 * Math.sin(p * 2)) * loud * e * (1 + (shake ? 0.35 : 0) * Math.sin(s * 88));
    }
  };
  for (let s = 0.5, i = 0; s < 9.6; s += 0.62 + any() * 0.09, i++) {
    noise(s, 0.17, 0.5 - i * 0.012, 0.32);
    noise(s + 0.11, 0.13, 0.28, 0.6);
  }
  noise(10, 0.7, 0.35, 0.2);
  const owl = (at: number, f: number, loud: number) => {
    tone(at, 0.72, f, f * 0.97, loud);
    tone(at + 1.5, 0.12, f * 1.01, f, loud * 0.5);
    tone(at + 1.86, 1.35, f * 1.03, f * 0.95, loud, 13);
  };
  owl(12.2, 520, 0.42);
  owl(18.6, 520, 0.44);
  for (const t of [24.8, 30.4]) {
    tone(t, 0.17, 700, 900, 0.26);
    tone(t + 0.24, 0.24, 760, 980, 0.3);
  }
  owl(27, 520, 0.4);
  owl(32.4, 520, 0.36);
  for (let s = 47.4; s < LONG - 0.4;) {
    const k = Math.min(1, (s - 47.4) / 7) * Math.min(1, (LONG - s) / 4);
    s += 0.012 + any() * 0.19 * (1.08 - k);
    noise(s, 0.03 + any() * 0.04, 0.16 + 0.5 * k * any(), 0.75);
    if (any() < 0.16) tone(s, 0.05, 900 + any() * 900, 1500 + any() * 700, 0.07 * k);
  }
  let top = 0;
  for (const v of o) top = Math.max(top, Math.abs(v));
  const buf = new ArrayBuffer(44 + n * 2);
  const d = new DataView(buf);
  const text = (at: number, s: string) => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  d.setUint32(4, 36 + n * 2, true);
  text(8, 'WAVEfmt ');
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true);
  d.setUint16(22, 1, true);
  d.setUint32(24, RATE, true);
  d.setUint32(28, RATE * 2, true);
  d.setUint16(32, 2, true);
  d.setUint16(34, 16, true);
  text(36, 'data');
  d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, (o[i] / top) * 29000, true);
  return (kept = {
    src: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })),
    peaks: peaksFrom(o, RATE),
    duration: LONG,
  });
}
export const WOOD = [
  { at: 0, name: 'Walking in' },
  { at: 11.5, name: 'An owl asks', note: 'About forty metres off' },
  { at: 24.3, name: 'Another one answers', note: 'It took her two nights' },
  { at: 37, name: 'Nothing at all', note: 'Our favourite part' },
  { at: 47.2, name: 'Rain, and home' },
];
