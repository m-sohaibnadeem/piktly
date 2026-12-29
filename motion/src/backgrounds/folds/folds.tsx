import { useImperativeHandle, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import { useScene } from '../../foundation/scene';
import { createFolds, type FoldsOptions } from './paper';
import type { SurfaceScene } from '../../foundation/surface';
import './folds.css';

export type FoldsHandle = {
  /** A wave of folding runs through the sheet, from a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type FoldsProps = {
  /** What is printed on it. */
  children?: ReactNode;
  /**
   * How steep the folds stand: 0 is a flat sheet, 1 is folded tight. Change it, and the whole sheet goes
   * there at once.
   */
  fold?: number;
  /** How wide one of them is, in pixels: 78. */
  size?: number;
  /**
   * The sheet stays flat here, so that words can be read. What is marked with `data-stone` inside it is
   * found by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * The point that rolls through the folds comes out of this, such as the full stop of a title. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the point has no colour of its own, because that one is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<FoldsHandle>;
  className?: string;
};

/**
 * One sheet of paper, folded from one point. It lies flat under your words and under the hand, and a ball
 * rolls through the folds.
 */
export function Folds({
  children,
  fold = 0.62,
  size = 78,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: FoldsProps) {
  const { root, canvas, work, local } = useScene<FoldsOptions, SurfaceScene<FoldsOptions>>(
    createFolds,
    { fold, size, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-folds', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
