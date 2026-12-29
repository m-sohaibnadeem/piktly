import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createFlock } from './birds';
import './flock.css';

export type FlockHandle = {
  /** They fly up: those near a place on the screen, or all of them. */
  startle: (at?: { x: number; y: number }, wide?: number) => void;
  /** Plucks the wires at a place on the screen. */
  pluck: (x: number, by?: number) => void;
  /** A point on the screen opens its wings and flies away. False when this browser cannot draw it. */
  send: (from: { x: number; y: number; r: number }, gone?: () => void) => boolean;
  /** It comes back and is a point again. */
  call: (to: () => { x: number; y: number; r: number }, there: () => void) => boolean;
};

export type FlockProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the wires hang, from the top: 0.72. */
  level?: number;
  /** How many wires. With 0 nobody comes down. */
  wires?: number;
  /** How many birds. */
  birds?: number;
  size?: number;
  /** How many of them sit: 0.42. */
  rest?: number;
  /** False: none has another colour, because that one is a point on your page, for `send` and `call`. */
  one?: boolean;
  /** They sit on the upper edge of this. */
  perch?: RefObject<HTMLElement | null>;
  /** They fly around these, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<FlockHandle>;
  className?: string;
};

/**
 * Birds on a few wires. They fly up, turn in the sky as if they were one, part before a hand and come down
 * again, and every wire swings when somebody lands on it.
 */
export function Flock({
  children,
  level = 0.72,
  wires = 4,
  birds = 1,
  size = 1,
  rest = 0.42,
  one = true,
  perch,
  around,
  part = 0.25,
  ref,
  className,
}: FlockProps) {
  const { root, canvas, work, local, tell } = useScene(
    createFlock,
    { level, wires, birds, size, rest, one },
    { part },
  );

  const list = useRef(around);

  useIsoLayoutEffect(() => {
    list.current = around;
  });

  useImperativeHandle(
    ref,
    () => ({
      startle: (at, wide) => work.current?.startle(at && local(at.x, at.y), wide),
      pluck: (x, by) => work.current?.pluck(local(x, 0).x, by),
      send: (from, gone) => {
        work.current?.send({ ...local(from.x, from.y), r: from.r }, gone);
        return !!work.current;
      },

      call: (to, there) => {
        work.current?.call(() => {
          const point = to();
          return { ...local(point.x, point.y), r: point.r };
        }, there);

        return !!work.current;
      },
    }),
    [local, work],
  );

  useEffect(() => {
    const box = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      return { ...local(rect.left, rect.top), w: rect.width, h: rect.height };
    };

    tell({
      perch: perch
        ? () => {
            const element = perch.current;
            if (!element) return null;
            const area = box(element);
            const c = Math.min(30, area.w * 0.09);
            return { x: area.x + c, y: area.y, w: area.w - 2 * c };
          }
        : null,

      around: () =>
        (list.current ?? []).flatMap((refObject) => (refObject.current ? [box(refObject.current)] : [])),
    });
  }, [local, perch, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-flock', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      <svg data-bird="" aria-hidden="true" width="1" height="1" style={{ display: 'none' }}>
        <path />
        <path />
        <path />
        <path />
      </svg>
      {children}
    </div>
  );
}
