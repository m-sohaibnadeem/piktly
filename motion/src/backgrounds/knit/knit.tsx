import { useImperativeHandle, useMemo, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import { useScene } from '../../foundation/scene';
import type { SurfaceScene } from '../../foundation/surface';
import { createKnit, type KnitOptions } from './wool';
import './knit.css';

export type KnitHandle = {
  /** A hole, at a place on the screen. The point comes and mends it. */
  tear: (at: { x: number; y: number }) => void;
};

/** Patterns that people have knitted for a long time. */
export const CHARTS = {
  plain: [],
  /** A stitch here and there. */
  specks: ['#.......', '........', '........', '....#...', '........', '........'],
  /** Rows of small teeth, with room between them. */
  teeth: ['#...', '##.#', '.##.', ...Array.from({ length: 11 }, () => '....')],
  /** Diamonds, side by side. */
  diamonds: [
    '.....#......',
    '....#.#.....',
    '...#...#....',
    '..#..#..#...',
    '...#...#....',
    '....#.#.....',
    '.....#......',
    '...........#',
  ],
};

export type KnitProps = {
  /** What is on it. */
  children?: ReactNode;
  /**
   * One of the patterns, or a chart of your own: rows of signs that are repeated, where every sign that is not a dot is a
   * stitch in the second colour.
   */
  chart?: keyof typeof CHARTS | string[];
  /** How wide a stitch is, in pixels: 21. */
  size?: number;
  /**
   * It is smoother here, so that words can be read, and never gets a hole. What is marked with `data-stone` inside it is
   * found by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /** The point comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** False: the point has no colour of its own, because that one is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<KnitHandle>;
  className?: string;
};

/**
 * Wool, knitted from one point: first there is only the chart, and then every stitch of it. It gives way
 * under the hand.
 */
export function Knit({
  children,
  chart = 'specks',
  size = 21,
  around,
  from,
  one = true,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: KnitProps) {
  const text = (typeof chart === 'string' ? (CHARTS[chart] ?? []) : chart).join('\n');
  const rows = useMemo(() => text.split('\n'), [text]);

  const { root, canvas, work, local } = useScene<KnitOptions, SurfaceScene<KnitOptions>>(
    createKnit,
    { chart: rows, size, one, fade },
    { part },
  );

  useLaid(root, work, around, from);

  useImperativeHandle(
    ref,
    () => ({
      tear: (at) => {
        const point = local(at.x, at.y);
        work.current?.wave(point.x, point.y);
      },
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-knit', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
