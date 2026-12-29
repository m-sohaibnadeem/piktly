import { useEffect, useRef } from 'react';
import { feel } from './springs';
import { createEye } from './eye';

/**
 * Progress on a string: the part that is done hums, and it rings when it is full. When it fails, it snaps.
 */
export function StringProgress({
  value,
  label,
  tone = 'going',
}: {
  /** 0 to 1 */
  value: number;
  label: string;
  tone?: 'going' | 'done' | 'failed';
}) {
  const svg = useRef<SVGSVGElement>(null);

  const liveRef = useRef({
    x: 0,
    v: 0,
    t: 0,
    at: 9,
    ring: 0,
    hum: 0,
    raf: 0,
    last: 0,
    goal: value,
    tone,
  });

  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const live = liveRef.current;
    const element = svg.current!;
    const [rest, done] = element.querySelectorAll('path');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let w = element.clientWidth;

    const paint = () => {
      if (!w) return; // folded away: nothing to draw on
      const x1 = Math.max(0.1, live.x * w);
      const a = live.ring * Math.exp(-live.at * 4.5);

      const line = (from: number, to: number, hum: number) => {
        let d = '';
        const points = Math.max(1, Math.round((to - from) / 3));

        for (let i = 0; i <= points; i++) {
          const x = from + ((to - from) * i) / points;

          d +=
            (i ? 'L' : 'M') +
            x.toFixed(1) +
            ' ' +
            (
              7 +
              hum *
                Math.min(1, x / 20, (to - x) / 14) *
                Math.sin(x * 0.11 - live.t * 9) *
                (0.6 + 0.4 * Math.sin(x * 0.027 + live.t * 2)) +
              a * Math.sin((Math.PI * x) / w) * Math.cos(live.at * 34) +
              (live.tone === 'failed' ? a * 0.6 * Math.sin(x * 0.12 + live.at * 80) : 0)
            ).toFixed(2);
        }

        return d;
      };

      done.setAttribute('d', line(0, x1, live.hum));
      rest.setAttribute('d', line(Math.min(x1, w), w, 0));
    };

    const frame = (ms: number) => {
      let dt = Math.min(0.05, live.last ? ((ms - live.last) / 1000) * feel().pace : 0.016);
      live.last = ms;
      live.t += dt;
      live.at += dt;
      const aim = live.tone === 'going' && live.goal > 0 ? 2.6 : 0;
      live.hum += (aim - live.hum) * Math.min(1, dt * 8);

      for (; dt > 0; dt -= 0.004) {
        live.v += ((live.goal - live.x) * 260 - live.v * 30) * 0.004;
        live.x += live.v * 0.004;
      }

      paint();

      if (
        !aim &&
        live.hum < 0.02 &&
        Math.abs(live.goal - live.x) < 0.001 &&
        live.ring * Math.exp(-live.at * 4.5) < 0.05
      ) {
        live.x = live.goal;
        live.hum = 0;
        live.ring = 0;
        paint();
        live.raf = 0;
        live.last = 0;
        return;
      }

      live.raf = eye.next(frame);
    };

    wake.current = () => {
      if (calm.matches) {
        live.x = live.goal;
        live.hum = 0;
        live.ring = 0;
        paint();
      } else if (!live.raf) live.raf = eye.next(frame);
    };

    const eye = createEye(element);

    const resizeObserver = new ResizeObserver(() => {
      w = element.clientWidth;
      if (!live.raf) paint();
    });

    resizeObserver.observe(element);
    if (live.tone !== 'going') live.x = live.goal;
    wake.current();

    return () => {
      eye.end();
      live.raf = 0;
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const live = liveRef.current;
    live.goal = Math.max(0, Math.min(1, value));

    if (live.tone !== tone) {
      live.tone = tone;

      if (tone !== 'going') {
        live.ring = 4.5;
        live.at = 0;
      }
    }

    wake.current();
  }, [value, tone]);

  return (
    <svg
      ref={svg}
      className="pkm-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      style={{ display: 'block', width: '100%', height: 14, overflow: 'visible' }}
    >
      <path opacity=".18" strokeWidth="1.5" />
      <path strokeWidth="1.75" />
    </svg>
  );
}
