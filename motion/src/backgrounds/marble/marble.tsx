import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { cx } from '../../foundation/base';
import type { Pattern } from '../../foundation/bath';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useScene } from '../../foundation/scene';
import { createTank, type TankOptions, type TankScene } from './tank';
import './marble.css';

export type { Pattern } from '../../foundation/bath';

export type MarbleHandle = {
  /** A drop, at a place on the screen. `ink` is which of the inks it is. */
  drop: (at: { x: number; y: number }, ink?: number) => void;
  /** A needle goes through it, from one place on the screen to another. */
  draw: (from: { x: number; y: number }, to: { x: number; y: number }) => void;
  /** A comb goes over all of it. */
  comb: (pattern: Pattern) => void;
  /** Clear water. */
  clear: () => void;
  /** Paints what is on the water onto another canvas, as large as that is on the page. */
  print: (canvas: HTMLCanvasElement) => void;
};

export type MarbleProps = {
  /** What lies on it. */
  children?: ReactNode;
  /** `stones` are drops as they fell. The others are combed: straight, in waves, or into curls. */
  pattern?: Pattern;
  /** How large a drop is, in pixels: 30. */
  size?: number;
  /** Your own inks, as many as you like. Without them there are four. */
  inks?: string[];
  /** Another word is another sheet. The same word is always the same one. */
  seed?: string;
  /** It gives way under the hand, and a press is a drop: true. */
  hand?: boolean;
  /** It begins as clear water. */
  empty?: boolean;
  /** Which of the inks a press lets fall. Without it, one after the other. */
  ink?: number;
  /** How many drops there are now. */
  onDrops?: (count: number) => void;
  /** The first drop comes out of this, such as the full stop of a title. It gets `data-gone` then. */
  from?: RefObject<HTMLElement | null>;
  /** What lies on it. The first drop falls beside it. */
  around?: RefObject<HTMLElement | null>[];
  /** False: no drop has the colour of the point, because that one is on your page. */
  one?: boolean;
  /** Wait until this much of it is in view. */
  part?: number;
  ref?: Ref<MarbleHandle>;
  className?: string;
};

/**
 * Ink on water, as marbled paper is made. One drop falls in, the next one pushes it aside, and when it is
 * full a comb goes through. The newest drop is always the bright one.
 */
export function Marble({
  children,
  pattern = 'combed',
  size = 30,
  inks,
  seed = 'quire',
  hand = true,
  empty = false,
  ink,
  onDrops,
  from,
  around,
  one = true,
  part = 0.2,
  ref,
  className,
}: MarbleProps) {
  const { root, canvas, work, local, boxes, tell } = useScene<TankOptions, TankScene>(
    createTank,
    { pattern, size, seed, one, hand, empty, ink: ink ?? null },
    { part },
  );

  const pots = useRef<HTMLSpanElement>(null);
  const given = useRef({ from, around, onDrops });
  const key = inks?.join('|') ?? '';
  const list = useMemo(() => (key ? key.split('|') : null), [key]);

  useIsoLayoutEffect(() => {
    given.current = { from, around, onDrops };
  });

  useEffect(() => {
    tell({
      inks: () => [...pots.current!.children].map((pot) => getComputedStyle(pot).color),

      start: () => {
        const rect = given.current.from?.current?.getBoundingClientRect();
        return rect ? local(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
      },

      left: () => given.current.from?.current?.setAttribute('data-gone', ''),
      words: () => boxes(given.current.around),
      told: (n) => given.current.onDrops?.(n),
    });

    work.current?.colours();
  }, [boxes, local, tell, work]);

  useEffect(() => {
    work.current?.colours();
  }, [key, work]);

  useImperativeHandle(
    ref,
    () => ({
      drop: (at, which) => {
        const point = local(at.x, at.y);
        work.current?.drop(point.x, point.y, which);
      },

      draw: (a, b) => {
        const [p, q] = [local(a.x, a.y), local(b.x, b.y)];
        work.current?.draw(p.x, p.y, q.x, q.y);
      },

      comb: (next) => work.current?.comb(next),
      clear: () => work.current?.clear(),

      print: (paper) => {
        const to = paper.getContext('2d');
        const density = Math.min(devicePixelRatio || 1, 2);
        const [wide, high] = [paper.clientWidth, paper.clientHeight];
        if (!to || !wide) return;
        paper.width = Math.round(wide * density);
        paper.height = Math.round(high * density);
        work.current?.paint(to, wide, high);
      },
    }),
    [local, work],
  );

  return (
    <div ref={root} className={cx('pkm-base pkm-marble', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      <span ref={pots} hidden>
        {(list ?? [1, 2, 3, 4]).map((colour, i) => (
          <i
            key={i}
            data-ink={list ? undefined : colour}
            style={list ? { color: String(colour) } : undefined}
          />
        ))}
      </span>
      {children}
    </div>
  );
}
