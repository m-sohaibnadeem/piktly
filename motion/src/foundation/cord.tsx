import { useImperativeHandle, useRef, type Ref } from 'react';
import { useIsoLayoutEffect } from './clock';
import { cx } from './base';
import { createString } from './string';
import { feel } from './springs';

/**
 * A line that is a string: it can be plucked, pressed down at one place, or hang loose. It lies in its box,
 * as wide as the box is.
 */
export type CordHandle = {
  /** `t` from 0 to 1 along it, `by` in pixels a second. */
  pluck: (t: number, by: number) => void;
  /** Presses it to `y` pixels from the line. Without `y` it is let go. */
  hold: (t: number, y?: number) => void;
  /** How far it hangs in the middle, in pixels. */
  sag: (px: number) => void;
};

export function Cord({
  ref,
  y = 0,
  sag = 0,
  className,
}: {
  ref?: Ref<CordHandle>;
  /** From the top of the box. */
  y?: number;
  sag?: number;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<CordHandle>({ pluck() {}, hold() {}, sag() {} });
  const first = useRef(sag);

  useImperativeHandle(
    ref,
    () => ({
      pluck: (...point) => api.current.pluck(...point),
      hold: (...item) => api.current.hold(...item),
      sag: (...item) => api.current.sag(...item),
    }),
    [],
  );

  useIsoLayoutEffect(() => {
    const box = svg.current!;
    const path = box.firstElementChild!;
    box.lastElementChild!.setAttribute('visibility', 'hidden');
    const item = createString(36, { speed: 210, damp: 6 });
    let w = box.clientWidth;
    let raf = 0;
    let last = 0;
    let held: { t: number; y: number } | null = null;
    let low = first.current;
    let lowV = 0;
    let goal = low;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const paint = () => {
      if (!w) return;
      let d = '';
      let flat = true;

      for (let i = 0; i <= item.n; i++) {
        const along = i / item.n;
        const v = item.u[i] + low * 4 * along * (1 - along);
        if (Math.abs(v) > 0.03) flat = false;
        d += (i ? 'L' : 'M') + (along * w).toFixed(1) + ' ' + v.toFixed(2);
      }

      path.setAttribute('d', flat ? `M0 0H${w}` : d);
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;

      item.run(dt, (h) => {
        if (held) {
          const at = held.t * item.n;

          for (let i = 1; i < item.n; i++) {
            const to = held.y * (i < at ? i / at : (item.n - i) / (item.n - at));
            item.u[i] += (to - item.u[i]) * Math.min(1, h * 40);
            item.v[i] = 0;
          }
        }

        lowV += ((goal - low) * 420 - lowV * 15) * h;
        low += lowV * h;
      });

      paint();

      if (!held && item.still && Math.abs(goal - low) < 0.05 && Math.abs(lowV) < 1) {
        item.rest();
        low = goal;
        lowV = 0;
        raf = 0;
        last = 0;
        paint();
        return;
      }

      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    api.current = {
      pluck(t, by) {
        if (calm.matches) return;
        item.kick(t, Math.max(-700, Math.min(700, by)));
        wake();
      },

      hold(t, y2) {
        if (calm.matches) return;
        held = y2 === undefined ? null : { t: Math.max(0.04, Math.min(0.96, t)), y: y2 };
        wake();
      },

      sag(px) {
        if (px === goal) return;
        goal = px;

        if (calm.matches) {
          low = px;
          paint();
        } else wake();
      },
    };

    paint();

    const resizeObserver = new ResizeObserver(() => {
      w = box.clientWidth;
      if (!raf) paint();
    });

    resizeObserver.observe(box);

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <svg ref={svg} className={cx('pkm-cord', className)} style={{ top: y }} aria-hidden="true">
      <path />
      <line x2="100%" />
    </svg>
  );
}
