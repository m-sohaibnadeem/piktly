import { useEffect, useId, useImperativeHandle, useRef, type Ref } from 'react';
import { feel } from './springs';
import { createEye } from './eye';

/**
 * The pen. It sits just after the last word and scribbles while words come out of it,
 * runs in a loop while it waits for more, and leaves for wherever you send it when it is done.
 */
export type NibHandle = {
  /** The end of the last word, in pixels from the box. `room`: how far the line may still go. */
  to: (
    x: number,
    y: number,
    room: number,
    /** Be there at once if it is the same line, for text that does not wait for the pen. */
    quick?: boolean,
  ) => void;
  mood: (m: 'write' | 'wait' | 'gone') => void;
};

const COUNT = 96;

export function Nib({ ref }: { ref: Ref<NibHandle> }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<NibHandle>({ to: () => {}, mood: () => {} });

  useImperativeHandle(
    ref,
    () => ({ to: (...item) => api.current.to(...item), mood: (message) => api.current.mood(message) }),
    [],
  );

  useEffect(() => {
    const element = svg.current!;
    const line = element.querySelector('path')!;
    const fade = element.querySelector('linearGradient')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let tx = 0;
    let ty = 0;
    let room = 32;
    let wide = 32;
    let placed = false;
    let mood: 'write' | 'wait' | 'gone' = 'wait';
    let wait = 1;
    let show = 0;
    let t = 0;
    let raf = 0;
    const eye = createEye(element);
    let last = 0;

    const paint = () => {
      // between two lines the pen is lifted off the paper
      element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;

      element.style.opacity = String(Math.min(1, show) * (1 - Math.min(0.9, Math.abs(ty - y) / 18)));
      let d = '';
      const w = wide / 32;

      for (let i = 0; i <= COUNT; i++) {
        const along = i / COUNT;
        const wave = along * 22 - t * 12;
        const env = Math.min(1, along * 6) * (1 - along * 0.6);
        const waveX = (5 + along * 29 - env * (4 * Math.sin(wave) - 2.4 * Math.cos(wave))) * w;
        const waveY = -5 * env * (1 + Math.cos(wave)) * (0.4 + 0.6 * Math.min(1, w)); // cursive that has not become words yet
        const turn = t * 4.4 - along * 4.1;
        const squeeze = 1 + Math.sin(turn) ** 2;
        const loopX = 13 + (8.5 * Math.cos(turn)) / squeeze;
        const loopY = -5.5 + (10.5 * Math.sin(turn) * Math.cos(turn)) / squeeze; // a figure of eight while it waits

        d +=
          (i ? 'L' : 'M') +
          (waveX + (loopX - waveX) * wait).toFixed(2) +
          ' ' +
          (waveY + (loopY - waveY) * wait).toFixed(2);
      }

      line.setAttribute('d', d);
      fade.setAttribute('x2', String(5 + 30 * w + 34 * wait));
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      t += dt;

      const to = (from: number, aim: number, rate: number) =>
        from + (aim - from) * (1 - Math.exp(-dt * rate));

      wait = to(wait, mood === 'wait' ? 1 : 0, 9);
      show = to(show, mood === 'gone' ? 0 : 1, mood === 'gone' ? 9 : 14);
      wide = to(wide, Math.max(6, Math.min(32, room)), 16);

      for (let h = dt; h > 0; h -= 0.002) {
        vx += ((tx - x) * 2600 - vx * 100) * 0.002;
        vy += ((ty - y) * 2600 - vy * 100) * 0.002;
        x += vx * 0.002;
        y += vy * 0.002;
      }

      paint();

      if (mood === 'gone' && show < 0.01) {
        raf = 0;
        last = 0;
        element.style.opacity = '0';
        return;
      }

      raf = eye.next(frame);
    };

    const go = () => {
      if (calm.matches) {
        x = tx;
        y = ty;
        wait = mood === 'wait' ? 1 : 0;
        show = mood === 'gone' ? 0 : 1;
        wide = Math.max(6, Math.min(32, room));
        paint();
      } else if (!raf) raf = eye.next(frame);
    };

    api.current = {
      to: (a, b, r, next) => {
        if (next && Math.abs(b - y) < 6 && a > x) {
          x = a;
          vx = 0;
        }

        tx = a;
        ty = b;
        room = r;

        if (!placed) {
          placed = true;
          x = a;
          y = b;
        }

        go();
      },

      mood: (message) => {
        if (message === mood && raf) return;
        mood = message;
        go();
      },
    };

    return () => eye.end();
  }, []);

  return (
    <svg
      ref={svg}
      className="pkm-nib"
      aria-hidden="true"
      width="1"
      height="1"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        overflow: 'visible',
        pointerEvents: 'none',
        opacity: 0,
      }}
    >
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="5" x2="35">
        <stop stopColor="currentColor" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".12" />
      </linearGradient>
      <path stroke={`url(#${id})`} />
    </svg>
  );
}
