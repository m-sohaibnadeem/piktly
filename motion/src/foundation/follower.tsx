import { useEffect, useRef } from 'react';
import { feel } from './springs';

/**
 * The line that goes with you: it stands beside one row and runs to the next, bending when it is quick. `to`
 * gives the middle of the row, or null to put it away.
 */
export function Follower({
  to,
  from,
  size = 18,
}: {
  to: number | null;
  /** Where it comes from the first time. */
  from: number;
  size?: number;
}) {
  const path = useRef<SVGPathElement>(null);
  const liveRef = useRef({ a: 0, b: 0, va: 0, vb: 0, bow: 0, vw: 0, raf: 0, last: 0, on: false });

  useEffect(() => {
    const live = liveRef.current;
    const pathElement = path.current!;
    cancelAnimationFrame(live.raf);
    live.last = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (to !== null && !live.on) {
      live.a = live.b = from;
      live.va = live.vb = 0;
    }

    const mid = to ?? (live.a + live.b) / 2;
    const half = to === null ? 0 : size / 2;
    live.on = to !== null;
    const startTo = mid - half;
    const endTo = mid + half;
    const down = mid > (live.a + live.b) / 2;

    const paint = () => {
      const h = live.b - live.a;

      pathElement.setAttribute(
        'd',
        h < 0.6
          ? ''
          : `M4 ${live.a.toFixed(2)}Q${(4 + live.bow * 2).toFixed(2)} ${((live.a + live.b) / 2).toFixed(2)} 4 ${live.b.toFixed(2)}`,
      );
    };

    if (calm) {
      live.a = startTo;
      live.b = endTo;
      live.bow = 0;
      paint();
      return;
    }

    const frame = (ms: number) => {
      let dt = Math.min(0.05, live.last ? ((ms - live.last) / 1000) * feel().pace : 0.016);
      live.last = ms;

      for (; dt > 0; dt -= 0.004) {
        const front = [900, 46];
        const tail = [330, 30];
        const [stiffStart, dampStart] = down ? tail : front;
        const [stiffEnd, dampEnd] = down ? front : tail;
        live.va += ((startTo - live.a) * stiffStart - live.va * dampStart) * 0.004;
        live.vb += ((endTo - live.b) * stiffEnd - live.vb * dampEnd) * 0.004;
        live.a += live.va * 0.004;
        live.b += live.vb * 0.004;
        const speed = Math.min(5, Math.abs(live.va + live.vb) / 190);
        live.vw += ((speed - live.bow) * 900 - live.vw * 20) * 0.004;
        live.bow += live.vw * 0.004;
      }

      paint();

      if (
        Math.abs(live.va) + Math.abs(live.vb) + Math.abs(live.vw) < 0.6 &&
        Math.abs(live.a - startTo) + Math.abs(live.b - endTo) < 0.1 &&
        Math.abs(live.bow) < 0.05
      ) {
        live.a = startTo;
        live.b = endTo;
        live.bow = 0;
        paint();
        return;
      }

      live.raf = requestAnimationFrame(frame);
    };

    live.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(live.raf);
  }, [to, from, size]);

  return (
    <svg
      className="pkm-follower"
      width="8"
      height="1"
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}
    >
      <path ref={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
