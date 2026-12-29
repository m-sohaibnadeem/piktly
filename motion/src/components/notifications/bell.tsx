import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { feel } from '../../foundation/springs';

/**
 * A bell that hangs from its top. It swings when it is struck, the clapper a little late, and comes to rest
 * by itself.
 */
export type BellHandle = { ring: (force: number) => void };

export function Bell({
  ref,
  size = 22,
  weight = 1.6,
}: {
  ref: Ref<BellHandle>;
  size?: number;
  weight?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const liveRef = useRef({ a: 0, v: 0, c: 0, w: 0, raf: 0, last: 0, side: 1 });

  useImperativeHandle(
    ref,
    () => ({
      ring: (force) => {
        const live = liveRef.current;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || !svg.current) return;
        live.v += 5.6 * force * live.side;
        live.side *= -1;
        if (live.raf) return;
        live.last = 0;
        const [body, tongue] = svg.current.querySelectorAll('g');

        const frame = (ms: number) => {
          let dt = Math.min(0.04, live.last ? ((ms - live.last) / 1000) * feel().pace : 0.016);

          live.last = ms;

          for (; dt > 0; dt -= 0.004) {
            live.v += (-Math.sin(live.a) * 210 - live.v * 3.4) * 0.004;
            live.a += live.v * 0.004;
            live.w += ((live.a - live.c) * 150 - live.w * 5) * 0.004;
            live.c += live.w * 0.004;
          }

          const deg = (x: number) => ((x * 180) / Math.PI).toFixed(2);
          body.setAttribute('transform', `rotate(${deg(live.a)} 12 3)`);

          tongue.setAttribute('transform', `rotate(${deg(live.c * 1.5 - live.a * 0.5)} 12 6)`);

          if (Math.abs(live.a) + Math.abs(live.c) > 0.004 || Math.abs(live.v) + Math.abs(live.w) > 0.03)
            live.raf = requestAnimationFrame(frame);
          else {
            live.a = live.v = live.c = live.w = live.raf = 0;
            body.removeAttribute('transform');
            tongue.removeAttribute('transform');
          }
        };

        live.raf = requestAnimationFrame(frame);
      },
    }),
    [],
  );

  useEffect(
    () => () => {
      const live = liveRef.current;
      cancelAnimationFrame(live.raf);
      live.raf = 0;
    },
    [],
  );

  return (
    <svg
      ref={svg}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={(weight * 24) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g>
        <path d="M12 2.75V4.5C8.400 4.5 6.400 7.100 6.400 10.200C6.400 14.200 5.200 15 4.500 17H19.500C18.800 15 17.600 14.200 17.600 10.200C17.600 7.100 15.600 4.500 12 4.500" />
      </g>
      <g>
        <path d="M9.900 19.900C10.300 20.700 11.100 21.150 12 21.150S13.700 20.700 14.100 19.900" />
      </g>
    </svg>
  );
}
