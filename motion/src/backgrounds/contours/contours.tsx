import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createLand } from './land';
import './contours.css';

export type ContoursHandle = {
  /** A hill rises there, a place on the screen, and sinks again. */
  lift: (at: { x: number; y: number }, much?: number) => void;
};

export type ContoursProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the middle of the land is, from 0 at the top to 1 at the foot. */
  level?: number;
  /** 0 is a map, seen from above. 1 stands up. Change it, and it glides there. */
  tilt?: number;
  /** How high the hills are: 1. */
  height?: number;
  /** Somebody walks from summit to summit, and leaves a dotted line. */
  walk?: boolean;
  /** The walker comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** False: the walker has no colour of its own, because that one is a point on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.2. */
  fade?: number;
  /** It is not drawn over these, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<ContoursHandle>;
  className?: string;
};

/**
 * A map in pen lines that stands up and becomes hills. They rise under the hand, and one point walks from
 * summit to summit. It is only a picture: readers of the screen are not told of it.
 */
export function Contours({
  children,
  level = 0.62,
  tilt = 1,
  height = 1,
  walk = true,
  from,
  one = true,
  fade = 0.2,
  around,
  part = 0.2,
  ref,
  className,
}: ContoursProps) {
  const { root, canvas, work, local, tell } = useScene(
    createLand,
    { level, tilt, height, walk, one, fade },
    { part },
  );

  const list = useRef({ around, from });

  useIsoLayoutEffect(() => {
    list.current = { around, from };
  });

  useImperativeHandle(
    ref,
    () => ({
      lift: (at, much) => {
        const point = local(at.x, at.y);
        work.current?.lift(point.x, point.y, much);
      },
    }),
    [local, work],
  );

  useEffect(() => {
    tell({
      words: () =>
        (list.current.around ?? []).flatMap((refObject) => {
          if (!refObject.current) return [];
          const rect = refObject.current.getBoundingClientRect();
          return [{ ...local(rect.left, rect.top), w: rect.width, h: rect.height }];
        }),

      start: () => {
        const element = list.current.from?.current;
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return local(rect.left + rect.width / 2, rect.top + rect.height / 2);
      },

      left: () => list.current.from?.current?.setAttribute('data-gone', ''),
    });
  }, [local, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-map', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
