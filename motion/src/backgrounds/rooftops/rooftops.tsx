import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createTown } from './town';
import './rooftops.css';

export type RooftopsHandle = {
  /**
   * The light flies to a window, and the whole house wakes up. It comes from there, a place on the screen,
   * if you say where.
   */
  visit: (from?: { x: number; y: number }) => void;
};

export type RooftopsProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the first roofs are, from 0 at the top to 1 at the foot. */
  level?: number;
  /** How many people are at home, from 0 to 1. Change it, and windows light up or go dark. */
  lights?: number;
  /** One cat that walks over the roofs, and comes where you press. */
  cat?: boolean;
  /** The first light comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** How much of it fades at the foot: 0.14. */
  fade?: number;
  /** It stays on the screen while the page goes by in front of it. */
  stay?: boolean;
  /** The town is low where these are, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** These hide it, so the cat keeps clear of them. */
  behind?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<RooftopsHandle>;
  className?: string;
};

/**
 * A town in pen lines that grows out of one light. It goes from window to window until people are at home,
 * chimneys smoke, the clock on the tower is right, and a cat goes for a walk.
 */
export function Rooftops({
  children,
  level = 0.5,
  lights = 0.34,
  cat = true,
  from,
  fade = 0.14,
  stay,
  around,
  behind,
  part = 0.2,
  ref,
  className,
}: RooftopsProps) {
  const { root, canvas, work, local, tell, boxes } = useScene(
    createTown,
    { level, lights, cat, fade },
    { part },
  );

  const list = useRef({ around, behind, from });

  useIsoLayoutEffect(() => {
    list.current = { around, behind, from };
  });

  useImperativeHandle(ref, () => ({ visit: (at) => work.current?.visit(at && local(at.x, at.y)) }), [
    local,
    work,
  ]);

  useEffect(() => {
    /* Where the words stand when the page is at its top, however far it has been scrolled. */
    tell({
      words: () => {
        const d = stay
          ? canvas.current!.getBoundingClientRect().top - root.current!.getBoundingClientRect().top
          : 0;

        return boxes(list.current.around).map((box) => ({ ...box, y: box.y + d }));
      },

      things: () => boxes(list.current.behind),

      start: () => {
        const element = list.current.from?.current;
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { ...local(rect.left + rect.width / 2, rect.top + rect.height / 2), r: rect.width / 2 };
      },

      left: () => list.current.from?.current?.setAttribute('data-gone', ''),
    });
  }, [boxes, canvas, local, root, stay, tell]);

  return (
    <div ref={root} className={cx('pkm-base pkm-town', className)} data-stay={stay || undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
