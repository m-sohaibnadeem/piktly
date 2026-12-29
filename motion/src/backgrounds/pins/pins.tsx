import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import { useScene } from '../../foundation/scene';
import { createPins, type PinsOptions } from './bed';
import type { SurfaceScene } from '../../foundation/surface';
import './pins.css';

export type PinsHandle = {
  /** A ring of pins comes up and runs outwards, from a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type PinsProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** How far apart they stand, in pixels: 15. */
  gap?: number;
  /**
   * Words that the pins come up for, in lines. Short ones: “Hello”. Change them, and the pins change places.
   * They are read out too.
   */
  say?: string;
  /** How far down those words stand, from 0 to 1: 0.42. */
  at?: number;
  /** The words are on your page already, so they aren’t read out twice. */
  quiet?: boolean;
  /**
   * The pins stay down here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * The ball that rolls over them comes out of this, such as the full stop of a title. It gets `data-gone`
   * then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the ball has no colour of its own, because that one is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<PinsHandle>;
  className?: string;
};

/**
 * Thousands of steel pins. Your hand is under them, and they show its shape. A ball rolls off whatever
 * comes up. They stay down where your words are.
 */
export function Pins({
  children,
  gap = 15,
  say = '',
  at = 0.42,
  quiet,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: PinsProps) {
  const { root, canvas, work, local } = useScene<PinsOptions, SurfaceScene<PinsOptions>>(
    createPins,
    { gap, say, at, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-pins', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {say && !quiet && <span className="pkm-sr">{say}</span>}
      {children}
    </div>
  );
}
