import { useCallback, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useLaid } from '../../foundation/laid';
import type { PlayScene } from '../../foundation/play';
import { useScene, type Look } from '../../foundation/scene';
import { createGlass, type GlassOptions } from './pane';
import './glass.css';

export type GlassHandle = {
  /** Lets a gust in from there, a place on the screen. */
  wave: (at: { x: number; y: number }) => void;
};

export type GlassProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** How wide one rib of the glass is, in pixels: 30. */
  rib?: number;
  /** Where there is glass, in parts of the whole. Everywhere, unless you say it. */
  pane?: { x: number; y: number; w: number; h: number };
  /** How tall the leaves are: 1. With more, they look over what stands in front of them. */
  tall?: number;
  /**
   * A word that stands behind the glass, between the leaves, at the foot. It is a picture: write it on your page as well.
   * `--pk-say` is its size.
   */
  say?: string;
  /** Where the light stays, in parts of the pane. It only leans towards the hand then. Without this it goes for a walk, and the hand carries it. With a word, it stays behind that. */
  light?: { x: number; y: number };
  /**
   * The glass is quiet here, so that words can be read. What is marked with `data-stone` inside it is found
   * by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /**
   * The light falls out of this, such as the full stop of a title, and goes behind the glass. It gets
   * `data-gone` then.
   */
  from?: RefObject<HTMLElement | null>;
  /** False: the point in front is not drawn, because that one point is on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<GlassHandle>;
  className?: string;
};

const EVERYWHERE = { x: 0, y: 0, w: 1, h: 1 };

/**
 * A pane of ribbed glass, and a greenhouse behind it. Every rib is a lens, so the leaves come apart and
 * together again. Your hand carries the light between them, and a press lets a gust in.
 */
export function Glass({
  children,
  rib = 30,
  pane = EVERYWHERE,
  tall = 1,
  light,
  say,
  around,
  from,
  one = true,
  fade = 0,
  part = 0.2,
  ref,
  className,
}: GlassProps) {
  const word = useRef<HTMLParagraphElement>(null);
  const make = useCallback(
    (canvas: HTMLCanvasElement, look: () => Look, options: GlassOptions) =>
      createGlass(canvas, look, options, () => word.current),
    [],
  );

  const { root, canvas, work, local } = useScene<GlassOptions, PlayScene<GlassOptions>>(
    make,
    { rib, pane, tall, light, one, fade },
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
    <div ref={root} className={cx('pkm-base pkm-glass', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {say && (
        <p ref={word} className="pkm-glass-say" aria-hidden="true">
          {say}
        </p>
      )}
      {children}
    </div>
  );
}
