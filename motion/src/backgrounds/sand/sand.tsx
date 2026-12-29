import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { boxesOf } from '../../foundation/matter';
import { useScene } from '../../foundation/scene';
import { createSand, type SandScene, type Stone } from './bed';
import './sand.css';

export type { Stone } from './bed';

export type SandHandle = {
  /** Lets a stone fall there, a place on the screen, and rakes around it. */
  drop: (at: { x: number; y: number }, size?: number) => void;
  /** Takes all stones away that have fallen. */
  clear: () => void;
  /** Looks again where your words are. */
  read: () => void;
};

export type SandProps = {
  /** What lies in it. */
  children?: ReactNode;
  /**
   * The words, and whatever else the rake has to go around. What is marked with `data-stone` inside it is
   * found by itself.
   */
  around?: RefObject<HTMLElement | null>[];
  /** How many times it goes around them, five lines at a time: 2. */
  laps?: number;
  /** Stones that lie there from the beginning. */
  stones?: Stone[];
  /** Where the light comes from: 0 in the morning, 1 in the evening. Change it, and the shadows wander. */
  day?: number;
  /** The one that rakes comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** False: the one that rakes has no colour of its own, because that one is a point on your page. */
  one?: boolean;
  /** The hand rakes too: true. What it does is put in order again when it has gone. */
  rake?: boolean;
  /**
   * It is a whole page and not a part of one: the sand goes on for as long as the page does, and every part
   * is raked when you come to it.
   */
  long?: boolean;
  /** How much of it fades at the foot: 0.12. */
  fade?: number;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<SandHandle>;
  className?: string;
};

const STONES: Stone[] = [
  { x: 0.14, y: 0.64, size: 118, turn: -18 },
  { x: 0.215, y: 0.77, size: 60, turn: 24 },
  { x: 0.87, y: 0.32, size: 88, turn: 34 },
];

/**
 * A bed of raked sand with real light on it. Your words are the stones: one point rakes around them. The
 * hand rakes too, and what it does is put in order again.
 */
export function Sand({
  children,
  around,
  laps = 2,
  stones = STONES,
  day = 0.3,
  from,
  one = true,
  rake = true,
  long = false,
  fade = 0.12,
  part = 0.2,
  ref,
  className,
}: SandProps) {
  const { root, canvas, work, local } = useScene<Parameters<typeof createSand>[2], SandScene>(
    createSand,
    { stones, laps, day, one, keep: rake, fade },
    { part, scroll: !long },
  );

  const list = useRef({ around, from });

  useIsoLayoutEffect(() => {
    list.current = { around, from };
  });

  const put = useRef(0);

  useImperativeHandle(
    ref,
    () => ({
      drop: (at, size) => {
        const point = local(at.x, at.y);
        work.current?.drop(point.x, point.y + put.current, size);
      },
      clear: () => work.current?.smoothOut(),
      read: () => work.current?.read(),
    }),
    [local, work],
  );

  useEffect(() => {
    const currentWork = work.current;
    const element = root.current!;
    const canvasElement = canvas.current!;
    if (!currentWork) return;

    const corner = () => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    };

    Object.assign(currentWork, {
      words: () =>
        boxesOf(
          [
            ...(list.current.around ?? []).flatMap((refObject) =>
              refObject.current ? [refObject.current] : [],
            ),
            ...element.querySelectorAll('[data-stone]'),
          ],
          corner(),
        ),

      start: () => {
        const target = list.current.from?.current;
        if (!target) return null;
        const rect = target.getBoundingClientRect();
        const item = corner();
        return { x: rect.left + rect.width / 2 - item.left, y: rect.top + rect.height / 2 - item.top };
      },

      left: () => list.current.from?.current?.setAttribute('data-gone', ''),
    });

    /* The canvas is higher than the window and moves with the page. */
    const see = currentWork as unknown as { see: (a: number, b: number) => void };

    let all = 0;

    const follow = (force = false) => {
      const rect = element.getBoundingClientRect();
      const a = Math.max(0, -rect.top);
      const b = Math.min(rect.height, innerHeight - rect.top);
      const high = canvasElement.offsetHeight;

      if (
        long &&
        (force || a < put.current || b > put.current + high + 1 || Math.abs(rect.height - all) > 1)
      ) {
        all = rect.height;

        const t = Math.round(
          Math.max(0, Math.min(rect.height - high, a - (high - innerHeight) * (a > put.current ? 0.3 : 0.7))),
        );

        put.current = t;
        canvasElement.style.setProperty('top', `${t}px`);
        currentWork.place(t, rect.height);
      }

      see.see(a, b);
    };

    const scroll = () => follow();
    follow(true);
    addEventListener('scroll', scroll, { passive: true, capture: true });
    let t = 0;

    const resizeObserver = new ResizeObserver(() => {
      clearTimeout(t);

      t = window.setTimeout(() => {
        currentWork.read();
        follow(true);
      }, 60);
    });

    resizeObserver.observe(element);

    for (const refObject of list.current.around ?? [])
      if (refObject.current) resizeObserver.observe(refObject.current);

    document.fonts?.ready.then(() => {
      currentWork.read();
    });

    return () => {
      clearTimeout(t);
      resizeObserver.disconnect();
      removeEventListener('scroll', scroll, { capture: true });
    };
  }, [long, canvas, root, work]);

  return (
    <div ref={root} className={cx('pkm-base pkm-sand', className)} data-long={long || undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
