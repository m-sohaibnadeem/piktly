import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene } from '../../foundation/scene';
import { createClouds, type CloudsOptions } from './sky';
import './clouds.css';

export type CloudsHandle = {
  /** Blows a hole into them, at a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type CloudsProps = {
  /** What stands in front of them. */
  children?: ReactNode;
  /** How much of the sky they cover, from 0 to 1. Change it, and they gather or go. */
  cover?: number;
  /** How fast they go by. 0 is a picture that stands still. */
  wind?: number;
  /** From one dot to the next, in pixels: 8. */
  gap?: number;
  /**
   * The dots leave room here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * All dots come out of this, such as the full stop of a title, and then it becomes the sun. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the sun is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<CloudsHandle>;
  className?: string;
};

/**
 * Clouds, printed in dots. The point is the sun: they are bright on its side. Your hand is the wind, and blows them
 * away. It is only a picture: readers of the screen are not told of it.
 */
export function Clouds({
  children,
  cover = 0.5,
  wind = 1,
  gap = 8,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: CloudsProps) {
  const { root, canvas, work, local } = useScene<CloudsOptions, PlayScene<CloudsOptions>>(
    createClouds,
    { cover, wind, gap, one, fade },
    { part },
  );

  useLaid(root, work, around, from);

  useImperativeHandle(
    ref,
    () => ({
      wave: (at) => {
        const point = local(at.x, at.y);
        work.current?.wave(point.x, point.y);
      },
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-clouds', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
