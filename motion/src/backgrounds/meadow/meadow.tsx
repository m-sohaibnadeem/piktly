import { useImperativeHandle, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { useScene } from '../../foundation/scene';
import { createMeadow } from './grass';
import './meadow.css';

export type MeadowHandle = {
  /**
   * Lets it grow again, from a place on the screen if you give one. False when this browser cannot draw it.
   */
  grow: (from?: { x: number; y: number }) => boolean;
  /** The one flower lets go of its light, and it flies to this place on the screen. */
  send: (to: { x: number; y: number; r: number }, there: () => void) => boolean;
};

export type MeadowProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where it begins, from the top: 0.6. */
  level?: number;
  /** How tall it is. */
  size?: number;
  /** How many flowers. */
  flowers?: number;
  /** How strong the wind is. */
  wind?: number;
  /** Where one flower stands that can let go of its light, from left to right. */
  star?: number;
  /** Wait for `grow()`. */
  wait?: boolean;
  ref?: Ref<MeadowHandle>;
  className?: string;
};

/**
 * A meadow of thousands of pen strokes, grown from one seed. The wind goes through it, a hand parts it,
 * and at night the flowers close and their light flies.
 */
export function Meadow({
  children,
  level = 0.6,
  size = 1,
  flowers = 1,
  wind = 1,
  star,
  wait = false,
  ref,
  className,
}: MeadowProps) {
  const { root, canvas, work, local } = useScene(
    createMeadow,
    { level, size, flowers, wind, star },
    { wait, part: 0.3 },
  );

  useImperativeHandle(
    ref,
    () => ({
      grow: (from) => {
        work.current?.grow(from && local(from.x, from.y));
        return !!work.current;
      },

      send: (to, there) => {
        work.current?.send({ ...local(to.x, to.y), r: to.r }, there);
        return !!work.current;
      },
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-mead', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      <span data-point="" aria-hidden="true" style={{ display: 'none' }} />
      {children}
    </div>
  );
}
