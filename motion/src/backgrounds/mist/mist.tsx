import { useCallback, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene, type Look } from '../../foundation/scene';
import { createMist, type MistOptions } from './fog';
import './mist.css';

export type MistHandle = {
  /** Blows a hole into it, at a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type MistProps = {
  /** What stands in it. */
  children?: ReactNode;
  /** The words that the light meets. They stay ordinary text of your page. */
  cast?: RefObject<HTMLElement | null>;
  /** How thick it is, from 0 to 1. */
  thick?: number;
  /** The shafts are weak here, so that words can be read. What is marked with `data-stone` inside it is found by itself. */
  around?: RefObject<HTMLElement | null>[];
  /**
   * The light falls out of this, such as the full stop of a title, and goes behind the words. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the light itself is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<MistHandle>;
  className?: string;
};

/**
 * Mist, and one light behind your words. By day they throw their shadow through it. By night they are
 * holes in the dark, and the light comes out of every letter. Your hand carries the light.
 */
export function Mist({
  children,
  cast,
  thick = 0.5,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: MistProps) {
  const words = useRef(cast);

  useIsoLayoutEffect(() => {
    words.current = cast;
  });

  const make = useCallback(
    (canvas: HTMLCanvasElement, look: () => Look, options: MistOptions) =>
      createMist(canvas, look, options, () => {
        const rect = canvas.getBoundingClientRect();
        const element = words.current?.current;
        return { list: element ? [element] : [], at: { left: rect.left, top: rect.top } };
      }),
    [],
  );

  const { root, canvas, work, local } = useScene<MistOptions, PlayScene<MistOptions>>(
    make,
    { thick, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-mist', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
