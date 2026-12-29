import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene } from '../../foundation/scene';
import { createWhale, type WhaleOptions } from './sea';
import './whale.css';

export type WhaleHandle = {
  /** A wave runs through the letters, from a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type WhaleProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** What is written there, again and again. It is made of your words, so they can be read. */
  text?: string;
  /** How long it is, as a part of the width of the scene: 0.74. */
  size?: number;
  /** From one line to the next, in pixels: 12. */
  line?: number;
  /**
   * The letters leave room here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * All letters come out of this, such as the full stop of a title, and then it is the light that the
   * whale follows. It gets `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the light is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<WhaleHandle>;
  className?: string;
};

const TEXT =
  'Somewhere below all this there is an animal as long as a street. It has never heard of any of us. It breathes about once in a quarter of an hour, and sings to somebody who is a whole ocean away, and is in no hurry to hear the answer.';

/**
 * A whale that swims through your words. The letters stay where they are and can be read; only how bold
 * they are moves through them. The point is a light, and it goes after it.
 */
export function Whale({
  children,
  text = TEXT,
  size = 0.74,
  line = 12,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: WhaleProps) {
  const { root, canvas, work, local } = useScene<WhaleOptions, PlayScene<WhaleOptions>>(
    createWhale,
    { text, size, line, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-whale', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
