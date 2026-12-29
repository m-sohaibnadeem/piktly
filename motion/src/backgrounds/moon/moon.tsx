import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene } from '../../foundation/scene';
import { createMoon, type MoonOptions } from './globe';
import './moon.css';

export type MoonHandle = {
  /** Something falls down there, at a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type MoonProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where its middle is, from 0 to 1. Change it, and it goes there. */
  at?: { x: number; y: number };
  /** How wide it is, as a part of the height of the scene: 1.3. */
  size?: number;
  /** From one dot to the next, in pixels: 4. */
  gap?: number;
  /**
   * The dots leave room here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * All dots come out of this, such as the full stop of a title, and then it is the light that goes around it. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the light is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<MoonHandle>;
  className?: string;
};

/**
 * A moon in dots that are there or not, with nothing between. The point is its light: take it with your
 * hand, and it waxes and wanes. Press, and it has one crater more.
 */
export function Moon({
  children,
  at = { x: 0.5, y: 0.78 },
  size = 1.3,
  gap = 4,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: MoonProps) {
  const { root, canvas, work, local } = useScene<MoonOptions, PlayScene<MoonOptions>>(
    createMoon,
    { at, size, gap, one, fade },
    { part },
  );

  useLaid(root, work, around, from);

  useImperativeHandle(
    ref,
    () => ({
      wave: (spot) => {
        const point = local(spot.x, spot.y);
        work.current?.wave(point.x, point.y);
      },
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-moon', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
