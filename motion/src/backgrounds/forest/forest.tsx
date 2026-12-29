import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createWood } from './wood';
import './forest.css';

export type ForestHandle = {
  /** Wind goes through the wood. It starts there, a place on the screen, if you say where. */
  gust: (from?: { x: number; y: number }) => void;
};

export type ForestProps = {
  /** What stands in front of it. */
  children?: ReactNode;
  /** Where the wood begins, from 0 at the top to 1 at the foot. */
  level?: number;
  /** From 0 to 1. Change it when you like. */
  wind?: number;
  /** How many fireflies, from 0 to 1. */
  fireflies?: number;
  /** An owl that looks after you. */
  owl?: boolean;
  /** While you give this, the fireflies sit around it. */
  gather?: RefObject<HTMLElement | null> | null;
  /** How loud it is right now, from 0 to 1. Those who sit there shine with it. Read on every frame. */
  sound?: () => number;
  /** The first firefly comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** How much of it fades at the foot: 0.14. */
  fade?: number;
  /** It stays on the screen while the page goes by in front of it. */
  stay?: boolean;
  /** The wood opens where these are, so that words can be read. */
  around?: RefObject<HTMLElement | null>[];
  /** These hide it, so fireflies keep clear of them. */
  behind?: RefObject<HTMLElement | null>[];
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<ForestHandle>;
  className?: string;
};

/**
 * A wood in pen lines that grows around one firefly. Wind goes through it from tree to tree, and the
 * fireflies fall into step by themselves.
 */
export function Forest({
  children,
  level = 0.42,
  wind = 0.4,
  fireflies = 0.6,
  owl = true,
  gather,
  sound,
  from,
  fade = 0.14,
  stay,
  around,
  behind,
  part = 0.2,
  ref,
  className,
}: ForestProps) {
  const { root, canvas, work, local, tell, boxes } = useScene(
    createWood,
    { level, wind, flies: fireflies, owl, fade },
    { part },
  );

  const list = useRef({ around, behind, from, gather, sound });

  useIsoLayoutEffect(() => {
    list.current = { around, behind, from, gather, sound };
  });

  useImperativeHandle(ref, () => ({ gust: (at) => work.current?.gust(at && local(at.x, at.y)) }), [
    local,
    work,
  ]);

  useEffect(() => {
    const box = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      return { ...local(rect.left, rect.top), w: rect.width, h: rect.height };
    };

    /* Where the words stand when the page is at its top, however far it has been scrolled. */
    tell({
      words: () => {
        const d = stay
          ? canvas.current!.getBoundingClientRect().top - root.current!.getBoundingClientRect().top
          : 0;

        return boxes(list.current.around).map((area) => ({ ...area, y: area.y + d }));
      },

      things: () => boxes(list.current.behind),

      meet: () => {
        const element = list.current.gather?.current;
        if (!element) return null;
        const area = box(element);
        return area.y + area.h > 0 && area.y < canvas.current!.clientHeight ? area : null;
      },

      sound: () => list.current.sound?.() ?? 0,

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
    <div ref={root} className={cx('pkm-base pkm-wood', className)} data-stay={stay || undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
