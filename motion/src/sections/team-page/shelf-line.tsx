import { useCallback, useImperativeHandle, useRef, type Ref } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel } from '../../foundation/springs';

export type LineHandle = {
  /** Somebody has come down on it. */
  land: (x: number) => void;
  /** Somebody is held above it, or nobody. */
  pull: (x: number | null) => void;
};

const REACH = 58;

/** The line people stand on. It gives a little under somebody who arrives, and rings. */
export function ShelfLine({ w, ref }: { w: number; ref: Ref<LineHandle> }) {
  const path = useRef<SVGPathElement>(null);
  const boxRef = useRef({ x: 0, y: 0, v: 0, to: 0, raf: 0, last: 0, w });

  const paint = useCallback(() => {
    const box = boxRef.current;
    const y = box.y;
    const x = Math.max(4, Math.min(box.w - 4, box.x));

    path.current?.setAttribute(
      'd',
      Math.abs(y) < 0.05
        ? `M0 10H${box.w}`
        : `M0 10H${(x - REACH).toFixed(1)}C${(x - REACH * 0.45).toFixed(1)} 10 ${(x - REACH * 0.4).toFixed(1)} ${(10 + y).toFixed(2)} ${x.toFixed(1)} ${(10 + y).toFixed(2)}S${(x + REACH * 0.45).toFixed(1)} 10 ${(x + REACH).toFixed(1)} 10H${box.w}`,
    );
  }, []);

  const go = useCallback(() => {
    const box = boxRef.current;
    if (box.raf || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    box.last = 0;

    const frame = (ms: number) => {
      let dt = Math.min(0.05, box.last ? ((ms - box.last) / 1000) * feel().pace : 0.012);
      box.last = ms;

      for (; dt > 1e-6; dt -= 0.004) {
        const step = Math.min(dt, 0.004);
        box.v += ((box.to - box.y) * 520 - box.v * 13) * step;
        box.y += box.v * step;
      }

      paint();

      if (Math.abs(box.to - box.y) < 0.04 && Math.abs(box.v) < 0.6) {
        box.y = box.to;
        box.raf = 0;
        paint();
        return;
      }

      box.raf = requestAnimationFrame(frame);
    };

    box.raf = requestAnimationFrame(frame);
  }, [paint]);

  useImperativeHandle(
    ref,
    () => ({
      land(x) {
        const box = boxRef.current;
        box.x = x;
        box.to = 0;
        box.v += 150;
        go();
      },

      pull(x) {
        const box = boxRef.current;

        if (x === null) box.to = 0;
        else {
          box.x = Math.abs(box.y) < 0.5 ? x : box.x + (x - box.x) * 0.35;
          box.to = -7;
        }

        go();
      },
    }),
    [go],
  );

  useIsoLayoutEffect(() => {
    boxRef.current.w = w;
    paint();
  }, [w, paint]);

  useIsoLayoutEffect(
    () => () => {
      const box = boxRef.current;
      cancelAnimationFrame(box.raf);
      box.raf = 0;
    },
    [],
  );

  return (
    <svg width={w} height="20" aria-hidden="true">
      <path ref={path} d={`M0 10H${w}`} />
    </svg>
  );
}
