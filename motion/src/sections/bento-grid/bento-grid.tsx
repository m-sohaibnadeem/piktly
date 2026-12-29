import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { animate, useMotionValue, type AnimationPlaybackControls } from 'motion/react';
import { clamp, cx, useCalm, useSeen, useServed, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { settle, spring } from '../../foundation/springs';
import './bento-grid.css';

export type BentoItem = {
  title: string;
  text: ReactNode;
  /** What is shown in it. It can read how much room it has, from 0 to 1, in the CSS variable `--open`. */
  children?: ReactNode;
};

export type BentoGridProps = {
  /** Four of them. They meet in one point. */
  items: [BentoItem, BentoItem, BentoItem, BentoItem];
  /** Which one has the most room, counted from 0. None: -1. */
  open?: number;
  defaultOpen?: number;
  onOpen?: (index: number) => void;
  /** How high it is on a wide screen, in pixels: 620. */
  height?: number;
  level?: 2 | 3 | 4;
  className?: string;
};

/** How much of the width and of the height the open one gets, and how far the point can be pulled. */
const ROOM = 0.66;
const LEAST = 0.22;
const GAP = 12;

/** From here on it is an open one. */
const HALF = 0.54;

/** On a narrow screen they stand on top of each other: how high a closed one is, and an open one. */
const LOW = 72;
const HIGH = 330;

const soft = spring(190, 24);

/** Where the point is when one of them is open. With none, it is not in the middle either: that would be a table. */
const place = (open: number) => ({
  x: open < 0 ? 0.58 : open % 2 ? 1 - ROOM : ROOM,
  y: open < 0 ? 0.55 : open > 1 ? 1 - ROOM : ROOM,
});

/**
 * Four tiles that meet in one point. Take the point and pull it: whatever you pull it away from gets the room, and the
 * others make it. Or press a tile, and the point goes there by itself.
 */
export function BentoGrid({
  items,
  open: given,
  defaultOpen = 0,
  onOpen,
  height = 620,
  level = 3,
  className,
}: BentoGridProps) {
  const Heading = `h${level}` as 'h3';
  const [open, setOpen] = useValue(given, defaultOpen, onOpen);
  const root = useRef<HTMLDivElement>(null);
  const point = useRef<HTMLSpanElement>(null);
  const calm = useCalm();
  const served = useServed();
  const seen = useSeen(root, 0.35);
  const first = place(served ? open : -1);
  const x = useMotionValue(first.x);
  const y = useMotionValue(first.y);
  const runs = useRef<AnimationPlaybackControls[]>([]);
  const held = useRef(false);

  /* All four sizes come from the two numbers, so they can never disagree. */
  useIsoLayoutEffect(() => {
    const element = root.current!;
    const tiles = [...element.querySelectorAll<HTMLElement>('[data-tile]')];

    const lay = () => {
      const across = x.get();
      const down = y.get();
      const narrow = element.clientWidth < 640;
      element.toggleAttribute('data-wide', !narrow);

      const much = tiles.map((_, i) => {
        const wide = i % 2 ? 1 - across : across;
        const tall = i > 1 ? 1 - down : down;
        const full = (part: number) => clamp((part - 0.42) / (ROOM - 0.42), 0, 1);
        return Math.min(full(wide), full(tall));
      });

      if (narrow) {
        element.style.gridTemplateColumns = '';
        element.style.gridTemplateRows = much
          .map((part) => `${(LOW + part * (HIGH - LOW)).toFixed(1)}px`)
          .join(' ');
      } else {
        const parts = (part: number) =>
          `minmax(0, ${part.toFixed(4)}fr) minmax(0, ${(1 - part).toFixed(4)}fr)`;
        element.style.gridTemplateColumns = parts(across);
        element.style.gridTemplateRows = parts(down);
      }

      tiles.forEach((tile, i) => tile.style.setProperty('--open', much[i].toFixed(3)));

      if (point.current) {
        const turned = getComputedStyle(element).direction === 'rtl' ? 1 - across : across;
        const left = turned * (element.clientWidth - GAP) + GAP / 2;
        const top = down * (element.clientHeight - GAP) + GAP / 2;
        point.current.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      }
    };

    /* The words are laid out once, for the least room that an open tile has, and never break anew while it grows. */
    const size = () => {
      const all = element.clientWidth;
      const wide = all < 640 ? all : (all - GAP) * HALF;
      element.style.setProperty('--full', `${wide}px`);

      for (const tile of tiles) {
        const text = tile.querySelector<HTMLElement>('[data-text]')!;
        tile.style.setProperty('--text', `${text.offsetHeight}px`);
      }

      lay();
    };

    size();
    const resizeObserver = new ResizeObserver(size);
    resizeObserver.observe(element);
    const stops = [x.on('change', lay), y.on('change', lay)];

    return () => {
      resizeObserver.disconnect();
      for (const stop of stops) stop();
    };
  }, [x, y]);

  const go = (to: { x: number; y: number }, how: typeof settle) => {
    for (const run of runs.current) run.stop();

    if (calm) {
      x.set(to.x);
      y.set(to.y);
    } else runs.current = [animate(x, to.x, how), animate(y, to.y, how)];
  };

  useEffect(() => {
    if (seen && !held.current) go(place(open), soft);
  }, [open, seen, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => runs.current.forEach((run) => run.stop()), []);

  const pull = (event: PointerEvent) => {
    const rect = root.current!.getBoundingClientRect();
    const across = (event.clientX - rect.left) / rect.width;
    const rtl = getComputedStyle(root.current!).direction === 'rtl';

    const to = {
      x: clamp(rtl ? 1 - across : across, LEAST, 1 - LEAST),
      y: clamp((event.clientY - rect.top) / rect.height, LEAST, 1 - LEAST),
    };

    go(to, spring(620, 44));

    /* The tile with the most room is the open one. */
    const wide = Math.max(to.x, 1 - to.x) > HALF;
    const tall = Math.max(to.y, 1 - to.y) > HALF;
    const next = wide && tall ? (to.x < 0.5 ? 1 : 0) + (to.y < 0.5 ? 2 : 0) : -1;
    if (next !== open) setOpen(next);
  };

  /* It stays where you leave it. */
  const drop = () => {
    requestAnimationFrame(() => {
      held.current = false;
    });
  };

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-bento', className)}
      style={{ '--high': `${height}px` } as CSSProperties}
    >
      {items.map((item, i) => (
        <div key={item.title} data-tile data-on={i === open || undefined}>
          <Heading>
            <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)}>
              {item.title}
            </button>
          </Heading>
          <div className="pkm-bento-fold">
            <div data-text>{item.text}</div>
          </div>
          <div className="pkm-bento-show">{item.children}</div>
        </div>
      ))}
      {/* For the hand only. With the keyboard, the titles do the same. */}
      <span
        ref={point}
        className="pkm-bento-point"
        aria-hidden="true"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          held.current = true;
        }}
        onPointerMove={(event) => {
          if (held.current && event.buttons) pull(event);
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        onDoubleClick={() => setOpen(-1)}
      />
    </div>
  );
}
