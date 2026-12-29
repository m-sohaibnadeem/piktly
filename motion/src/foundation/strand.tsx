import { useEffect, useId, useInsertionEffect, useRef } from 'react';
import { feel } from './springs';
import { createEye } from './eye';

/** The string under the status: one line across the box that moves the way the work does. */
export type Mood = 'think' | 'search' | 'read' | 'write' | 'voice' | 'rest' | 'error';

const KINDS = ['think', 'search', 'read', 'write', 'voice'] as const;
const MID = 9;
const STEP = 1.5;
const bell = (d: number, w: number) => Math.exp(-(d * d) / (w * w));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export type StrandProps = {
  mood: Mood;
  /** How hard it is thinking, 0 to 1. */
  drive?: number;
  /** Loudness of the voice right now, 0 to 1. Read on every frame. */
  level?: () => number;
};

export function Strand({ mood, drive = 0.4, level: loud }: StrandProps) {
  const push = useRef({ drive, loud });

  useInsertionEffect(() => {
    push.current = { drive, loud };
  });

  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const now = useRef(mood);
  const wake = useRef<(m: Mood) => void>(() => {});

  useEffect(() => {
    const element = svg.current!;
    const [quiet, bright] = element.querySelectorAll('path');
    const light = element.querySelector('linearGradient')!;
    let w = element.clientWidth;
    let raf = 0;
    const eye = createEye(element);
    let t = 0;
    let last = 0;
    let pluck = 0;
    let since = 0;
    let harsh = false;
    let mid = 0;
    let wide = 200;
    const level: Record<string, number> = { think: 0, search: 0, read: 0, write: 0, voice: 0 };
    let voice = 0;
    let force = 0.4;
    let tide = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const flat = () => {
      const d = `M0 ${MID}H${w}`;
      quiet.setAttribute('d', d);
      bright.setAttribute('d', d);
      bright.style.opacity = '0';
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      t += dt;
      since += dt;
      let any = 0;

      for (const kind of KINDS) {
        level[kind] +=
          ((now.current === kind ? 1 : 0) - level[kind]) *
          (1 - Math.exp(-dt * (now.current === kind ? 5 : 9)));

        any += level[kind];
      }

      const ring = pluck * Math.exp(-since * (harsh ? 5 : 4.2));

      if (any < 0.004 && Math.abs(ring) < 0.05) {
        raf = 0;
        last = 0;
        flat();
        return;
      }

      const { think, search, read, write } = level;
      force += (push.current.drive - force) * Math.min(1, dt * 4);
      tide += dt * (0.7 + force * 1.1);
      const deep = 0.65 + force * 1.15;
      const fine = 0.8 + force * 0.7;
      const now2 = push.current.loud?.() ?? 0;
      voice += (now2 - voice) * Math.min(1, dt * (now2 > voice ? 26 : 9));
      const say = level.voice * (0.06 + voice);
      const sweep = w * (0.5 - 0.42 * Math.cos(t * 2.1));
      const sweepSpeed = Math.sin(t * 2.1); // sweeps, slowing at each end
      const lap = (t * 0.62) % 1;

      const readerX =
        w *
        (0.05 +
          0.9 *
            (lap < 0.8
              ? ease(((lap / 0.8) * 4) % 1) / 4 + Math.floor((lap / 0.8) * 4) / 4
              : 1 - ease((lap - 0.8) / 0.2))); // word by word, then back

      const page = (t * 0.34) % 1;
      const nibX = -20 + (w + 140) * page; // the nib crosses the page
      let d = '';

      for (let x = 0; x <= w; x += STEP) {
        const pin = Math.min(1, x / 40, (w - x) / 40);
        let y = 0;
        let dx = 0;

        if (think > 0.01)
          y +=
            think *
            deep *
            (2.5 * Math.sin(x * 0.021 * fine - tide * 2.4) * Math.sin(x * 0.0083 + tide * 1.3) +
              1.1 * Math.sin(x * 0.047 * fine + tide * 3.1) * Math.sin(x * 0.012 - tide * 0.9));

        if (say > 0.004) {
          const strength = bell(x - w / 2, w * 0.34);

          y +=
            say *
            strength *
            (6.2 * Math.sin(x * 0.075 - t * 13) * Math.sin(x * 0.019 + t * 4.1) +
              3.4 * Math.sin(x * 0.16 + t * 19));
        }

        if (search > 0.01) {
          const b = bell(x - sweep, 46);

          if (b > 0.004)
            y += search * 5.2 * b * Math.cos((x - sweep) * 0.17) * (0.45 + 0.55 * Math.abs(sweepSpeed));
        }

        if (read > 0.01) {
          const b = bell(x - readerX, 24);
          if (b > 0.004) y -= read * 6 * b;
        }

        if (write > 0.01 && x < nibX) {
          const back = nibX - x;

          const strength =
            write *
            Math.min(1, back / 10) *
            Math.exp(-((back / 105) ** 2)) *
            (0.72 + 0.28 * Math.sin(x * 0.09));

          if (strength > 0.01) {
            const phase = x / 2.3;
            y += strength * 4.6 * Math.sin(phase);
            dx = strength * 3.6 * Math.cos(phase);
          }
        }

        if (Math.abs(ring) > 0.05)
          y += harsh
            ? ring * Math.sin(x * 0.11 + since * 90) * Math.sin(since * 70)
            : ring *
              (Math.sin((Math.PI * x) / w) * Math.cos(since * 30) +
                0.35 * Math.sin((3 * Math.PI * x) / w) * Math.cos(since * 71));

        d += (x ? 'L' : 'M') + (x + dx * pin).toFixed(1) + ' ' + (MID + y * pin).toFixed(2);
      }

      quiet.setAttribute('d', d);
      bright.setAttribute('d', d);

      const aim =
        level.voice > 0.4
          ? w / 2
          : write > 0.4
            ? nibX - 45
            : read > 0.4
              ? readerX
              : search > 0.4
                ? sweep
                : w * (0.5 + 0.3 * Math.sin(t * 0.9));

      const span =
        level.voice > 0.4 ? w * 0.55 : write > 0.4 ? 110 : read > 0.4 ? 60 : search > 0.4 ? 95 : w * 0.55;

      mid += (aim - mid) * Math.min(1, dt * 14);
      wide += (span - wide) * Math.min(1, dt * 6);
      light.setAttribute('x1', String(mid - wide));
      light.setAttribute('x2', String(mid + wide));
      bright.style.opacity = String(Math.min(1, any + Math.abs(ring) / 4));
      raf = eye.next(frame);
    };

    const go = () => {
      if (calm.matches) flat();
      else if (!raf) raf = eye.next(frame);
    };

    wake.current = (message) => {
      const was = now.current;
      now.current = message;
      if (message === 'write') t = 0;
      harsh = message === 'error';

      if (message === 'rest' || message === 'error') {
        if (was !== message) {
          pluck = harsh ? 4 : 5;
          since = 0;
        }
      } else if (was === 'rest') {
        pluck = 3;
        since = 0;
      }

      go();
    };

    const resizeObserver = new ResizeObserver(() => {
      w = element.clientWidth;
      if (!raf) flat();
    });

    resizeObserver.observe(element);
    flat();
    if (now.current !== 'rest') go();

    return () => {
      eye.end();
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    wake.current(mood);
  }, [mood]);

  return (
    <svg
      ref={svg}
      className="pkm-strand"
      aria-hidden="true"
      fill="none"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="200">
        <stop stopColor="currentColor" stopOpacity="0" />
        <stop offset=".5" stopColor="currentColor" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
      </linearGradient>
      <path stroke="currentColor" opacity=".13" />
      <path stroke={`url(#${id})`} />
    </svg>
  );
}
