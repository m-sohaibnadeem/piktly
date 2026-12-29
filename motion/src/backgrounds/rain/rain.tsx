import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createRain } from './water';
import './rain.css';

export type RainHandle = {
  /** A ring on the water, at a place on the screen. Without a height it is somewhere in front of you. */
  ring: (at: { x: number; y?: number }, by?: number, glow?: boolean) => void;
  /** A point on the screen falls into the water. False when this browser cannot draw it. */
  drop: (from: { x: number; y: number; r: number }, there?: () => void) => boolean;
  /** The water throws it up again, and it arrives without any speed. */
  rise: (to: () => { x: number; y: number; r: number }, there: () => void) => boolean;
};

export type RainProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the water begins, from the top: 0.6. It glides when this changes. */
  level?: number;
  /** How hard it rains: 1. With 0 it stops. */
  amount?: number;
  /** How far the drops lean: 0.07. */
  wind?: number;
  /** An umbrella opens over the hand. */
  umbrella?: boolean;
  /** False: no drop has another colour, because that one is a point on your page, for `drop` and `rise`. */
  one?: boolean;
  /** It lands on the upper edge of these. */
  roofs?: RefObject<HTMLElement | null>[];
  /** It is not drawn over these, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<RainHandle>;
  className?: string;
};

/**
 * Rain on still water, in pen lines. Every drop lands where it falls, its ring goes out from there, and
 * where rings meet they add up. A hand is given an umbrella.
 */
export function Rain({
  children,
  level = 0.6,
  amount = 1,
  wind = 0.07,
  umbrella = true,
  one = true,
  roofs,
  around,
  part = 0.25,
  ref,
  className,
}: RainProps) {
  const { root, canvas, work, local, tell, boxes } = useScene(
    createRain,
    { level, amount, wind, umbrella, one },
    { part },
  );

  const list = useRef({ roofs, around });

  useIsoLayoutEffect(() => {
    list.current = { roofs, around };
  });

  useImperativeHandle(
    ref,
    () => ({
      ring: (at, by = 1, glow = false) => {
        const point = local(at.x, at.y ?? 0);
        work.current?.ring(point.x, at.y === undefined ? undefined : point.y, by, glow);
      },

      drop: (from, there) => {
        work.current?.drop({ ...local(from.x, from.y), r: from.r }, there);
        return !!work.current;
      },

      rise: (to, there) => {
        work.current?.rise(() => {
          const point = to();
          return { ...local(point.x, point.y), r: point.r };
        }, there);

        return !!work.current;
      },
    }),
    [local, work],
  );

  useEffect(() => {
    tell({
      roofs: () => boxes(list.current.roofs),

      words: () => boxes(list.current.around),
    });
  }, [boxes, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-rain', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      <span data-point="" aria-hidden="true" style={{ display: 'none' }} />
      <svg data-brolly="" aria-hidden="true" width="1" height="1" style={{ display: 'none' }}>
        <path />
      </svg>
      {children}
    </div>
  );
}
