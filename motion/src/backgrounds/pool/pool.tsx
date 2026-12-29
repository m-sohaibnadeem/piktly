import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene } from '../../foundation/scene';
import { createPool, type PoolOptions } from './water';
import './pool.css';

export type PoolHandle = {
  /** Throws something in, at a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type PoolProps = {
  /** What lies on the water. */
  children?: ReactNode;
  /** How deep it is, from 0 to 1. The deeper, the wider the light is thrown. */
  deep?: number;
  /** The size of a tile on the floor, in pixels: 46. */
  tile?: number;
  /**
   * The water is quiet here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * The ball falls out of this, such as the full stop of a title, and into the water. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the ball is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<PoolHandle>;
  className?: string;
};

/**
 * A pool, and the net of light on its floor. Every wave bends the light, so what your hand does to the
 * water is seen below it as well. One ball floats there, and by night it is a lamp.
 */
export function Pool({
  children,
  deep = 0.5,
  tile = 46,
  around,
  from,
  one = true,
  fade = 0,
  part = 0.2,
  ref,
  className,
}: PoolProps) {
  const { root, canvas, work, local } = useScene<PoolOptions, PlayScene<PoolOptions>>(
    createPool,
    { deep, tile, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-pool', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
