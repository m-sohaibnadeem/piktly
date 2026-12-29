import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createNight } from './stars';
import './night-sky.css';

export type NightSkyHandle = {
  /** Turns the whole sky by so many degrees, and every star draws its arc. */
  turn: (degrees: number) => void;
  /** A shooting star, from a place on the screen. */
  shoot: (from?: { x: number; y: number }) => void;
};

export type NightSkyProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /**
   * What everything turns around: a place from 0 to 1, or something on your page, such as the full stop of a
   * title.
   */
  pole?: { x: number; y: number } | RefObject<HTMLElement | null>;
  /** How far it is turned, in degrees. Change it, and it glides there. */
  turn?: number;
  /** The thin circles and lines of a star atlas. */
  chart?: boolean;
  /** One line joins stars into pictures: by itself, and under the hand. */
  pictures?: boolean;
  /** False: the star that draws them has no colour of its own, because that one is a point on your page. */
  one?: boolean;
  /** How much of it fades at the foot: 0.16. */
  fade?: number;
  /** It is not drawn over these, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** These hide it: no picture is drawn behind them. */
  behind?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<NightSkyHandle>;
  className?: string;
};

/**
 * The sky of an old star atlas, in one colour. It turns around one point, and a wandering star draws
 * pictures from star to star.
 */
export function NightSky({
  children,
  pole,
  turn = 0,
  chart = true,
  pictures = true,
  one = true,
  fade = 0.16,
  around,
  behind,
  part = 0.2,
  ref,
  className,
}: NightSkyProps) {
  const fixed = pole && 'x' in pole ? pole : undefined;

  const { root, canvas, work, local, tell, boxes } = useScene(
    createNight,
    { x: fixed?.x ?? 0.5, y: fixed?.y ?? 0.42, turn, one, chart, pictures, fade },
    { part },
  );

  const list = useRef({ around, behind, pole });

  useIsoLayoutEffect(() => {
    list.current = { around, behind, pole };
  });

  useImperativeHandle(
    ref,
    () => ({
      turn: (d) => work.current?.push(d),
      shoot: (from) => {
        const point = from && local(from.x, from.y);
        work.current?.shoot(point?.x, point?.y);
      },
    }),
    [local, work],
  );

  useEffect(() => {
    tell({
      words: () => boxes(list.current.around),

      solid: () => boxes(list.current.behind),

      pole: () => {
        const p = list.current.pole;
        if (!p || !('current' in p) || !p.current) return null;
        const rect = p.current.getBoundingClientRect();
        return local(rect.left + rect.width / 2, rect.top + rect.height / 2);
      },
    });
  }, [boxes, local, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-night', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
