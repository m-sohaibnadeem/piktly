// Corners, pace and bounce. One setting for the whole site, and it stays with you, together with the line you wrote it with.
import { useSyncExternalStore } from 'react';

const KEY = 'piktly-feel';
export type Feel = { round: number; pace: number; bounce: number };
/** `line` is what was drawn, in shares of the paper. `by` is whose hand it was. */
export type Hand = Feel & { line?: number[]; by?: string };
export const PLAIN: Hand = { round: 1, pace: 1, bounce: 0 };
const NAMES = ['round', 'pace', 'bounce'] as const;
let now: Hand | null = null;
const all = new Set<() => void>();
const good = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const read = (): Hand => {
  try {
    const f = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      round: good(f.round) ? f.round : 1,
      pace: good(f.pace) ? f.pace : 1,
      bounce: good(f.bounce) ? f.bounce : 0,
      line: Array.isArray(f.line) && f.line.every(good) ? f.line : undefined,
      by: typeof f.by === 'string' ? f.by : undefined,
    };
  } catch {
    return PLAIN;
  }
};
const css = (k: string, v: number, plain: number) => {
  const s = document.documentElement.style;
  if (v === plain) s.removeProperty('--pk-' + k);
  else s.setProperty('--pk-' + k, String(Math.round(v * 1000) / 1000));
};
let shown = 1;
let raf = 0;
/** The corners go there with the pace and the bounce that were asked for. */
function put(at: boolean) {
  const f = now!;
  css('pace', f.pace, 1);
  css('bounce', f.bounce, 0);
  cancelAnimationFrame(raf);
  raf = 0;
  if (at || Math.abs(shown - f.round) < 0.01 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shown = f.round;
    css('round', shown, 1);
  } else {
    let v = 0;
    let last = 0;
    const frame = (ms: number) => {
      let dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016);
      last = ms;
      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        v += ((f.round - shown) * 190 * f.pace ** 2 - v * 26 * f.pace * (1 - 0.62 * f.bounce)) * h;
        shown += v * h;
      }
      if (Math.abs(f.round - shown) < 0.004 && Math.abs(v) < 0.02) {
        shown = f.round;
        raf = 0;
        css('round', shown, 1);
        return;
      }
      css('round', Math.max(0, shown), 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  all.forEach((t) => t());
}
const first = () => {
  if (!now) {
    now = read();
    shown = now.round;
  }
  return now;
};
export function setFeel(f: Hand) {
  first();
  now = f;
  try {
    if (f === PLAIN || (!f.line && NAMES.every((k) => f[k] === PLAIN[k]))) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(f));
  } catch {
    /* private mode */
  }
  put(false);
}
const listen = (f: () => void) => {
  all.add(f);
  return () => {
    all.delete(f);
  };
};
export const useFeel = () => useSyncExternalStore(listen, first, () => PLAIN);
/** Other windows, and the frames on a page. */
export const followFeel = () => {
  addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      first();
      now = read();
      put(false);
    }
  });
};
