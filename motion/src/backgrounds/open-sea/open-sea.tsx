import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createSea } from './waves';
import './open-sea.css';

export type OpenSeaHandle = {
  /** Something falls into the water there, a place on the screen. */
  drop: (at: { x: number; y: number }, hard?: number) => void;
  /** The boat sails there. */
  sail: (at: { x: number; y: number }) => void;
};

export type OpenSeaProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the horizon is, from 0 at the top to 1 at the foot. */
  level?: number;
  /** How rough it is, from 0 to 1. Change it, and the sea gets up or calms down. */
  rough?: number;
  /** A small boat that rides the waves, and goes where you press. */
  boat?: boolean;
  /** The boat comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** How much of it fades at the foot: 0.14. */
  fade?: number;
  /** It stays on the screen while the page goes by in front of it. */
  stay?: boolean;
  /** It is not drawn over these, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** These hide it, so the boat keeps clear of them. */
  behind?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<OpenSeaHandle>;
  className?: string;
};

/**
 * A sea of pen lines. Every line is a row of water that rises and falls, and one small boat rides on it. It
 * is only a picture: readers of the screen are not told of it.
 */
export function OpenSea({
  children,
  level = 0.46,
  rough = 0.5,
  boat = true,
  from,
  fade = 0.14,
  stay,
  around,
  behind,
  part = 0.2,
  ref,
  className,
}: OpenSeaProps) {
  const { root, canvas, work, local, tell, boxes } = useScene(
    createSea,
    { level, rough, boat, fade },
    { part },
  );

  const list = useRef({ around, behind, from });

  useIsoLayoutEffect(() => {
    list.current = { around, behind, from };
  });

  useImperativeHandle(
    ref,
    () => ({
      drop: (at, hard) => {
        const point = local(at.x, at.y);
        work.current?.drop(point.x, point.y, hard);
      },

      sail: (at) => {
        const point = local(at.x, at.y);
        work.current?.sail(point.x, point.y);
      },
    }),
    [local, work],
  );

  useEffect(() => {
    tell({
      words: () => boxes(list.current.around),

      things: () => boxes(list.current.behind),

      start: () => {
        const element = list.current.from?.current;
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { ...local(rect.left + rect.width / 2, rect.top + rect.height / 2), r: rect.width / 2 };
      },

      left: () => list.current.from?.current?.setAttribute('data-gone', ''),
    });
  }, [boxes, local, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-sea', className)} data-stay={stay || undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
