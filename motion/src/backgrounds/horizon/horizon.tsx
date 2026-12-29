import { useImperativeHandle, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { useScene } from '../../foundation/scene';
import { createEngraving, type EngraveOptions } from './engrave';
import './horizon.css';

export type HorizonHandle = {
  /**
   * Draws it again. With a place on the screen, a point falls into the water from there first. False when
   * this browser cannot draw it.
   */
  rise: (from?: { x: number; y: number; r?: number }) => boolean;
  /** Something falls into the water at this place on the screen. */
  drop: (x: number, y: number) => void;
};

export type HorizonProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the water begins, from the top: 0.66. */
  level?: number;
  /** Where the sun stands, from left to right: 0.5. */
  sun?: number;
  /** Pixels between two lines. */
  gap?: number;
  /** How big the sun is. */
  size?: number;
  /** Where your words stand, in pixels from the corner: the lines and the stars make room for them. */
  quiet?: EngraveOptions['quiet'];
  /** The sun goes down as the page is scrolled. */
  scroll?: boolean;
  /** Wait for `rise()` before anything is drawn. */
  wait?: boolean;
  ref?: Ref<HorizonHandle>;
  className?: string;
};

/**
 * A landscape made only of lines. It comes out of one point, the water answers to your hand, and at night
 * the sun is a moon. It is only a picture: readers of the screen are not told of it.
 */
export function Horizon({
  children,
  level = 0.66,
  sun = 0.5,
  gap = 7,
  size = 1,
  quiet,
  scroll = true,
  wait = false,
  ref,
  className,
}: HorizonProps) {
  const { root, canvas, work, local } = useScene(
    createEngraving,
    { level, sun, gap, size, quiet },
    { wait, scroll },
  );

  useImperativeHandle(
    ref,
    () => ({
      rise: (from) => {
        work.current?.rise(from && { ...from, ...local(from.x, from.y) });
        return !!work.current;
      },
      drop: (x, y) => work.current?.drop({ ...local(x, y), hard: 1 }),
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-far', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
