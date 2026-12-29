import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx, useServed, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { SHAPES } from '../../foundation/ink';
import { PICTURES, type Picture, type PictureName } from './drawings';
import { createUnfold } from './unfold';
import './feature-grid.css';

export type Feature = {
  title: string;
  text: ReactNode;
  /**
   * One of ours, or your own: `icon` is one stroke on a 24 px grid, `line` one stroke on 320 by 200 that
   * comes in from the left at 178 and ends where the point should be.
   */
  picture: PictureName | keyof typeof SHAPES | { icon: string; line?: string };
};

export type FeatureGridProps = {
  items: Feature[];
  open?: number;
  defaultOpen?: number;
  onOpen?: (index: number) => void;
  level?: 2 | 3 | 4;
  className?: string;
};

const pictureOf = (p: Feature['picture']): Picture =>
  typeof p === 'object'
    ? { line: '', ...p }
    : p in PICTURES
      ? PICTURES[p as PictureName]
      : { icon: SHAPES[p as keyof typeof SHAPES], line: '' };

/**
 * Where everything goes when one of them is four times as large. No gaps: what is left over makes a
 * neighbour wider.
 */
export function arrange(count: number, open: number, cols: number): string[] {
  const rows = count === 1 ? 2 : Math.max(2, Math.ceil((count + 3) / cols));
  let big = [0, 0];
  let best = 1e9;

  for (let row = 0; row <= rows - 2; row++)
    for (let column = 0; column <= cols - 2; column++) {
      const far = Math.abs(row * cols + column - open);

      if (far < best) {
        best = far;
        big = [row, column];
      }
    }

  const grid = Array.from({ length: rows }, () => Array<number>(cols).fill(-1));
  const at = Array.from({ length: count }, () => [0, 0, 1, 1]);
  at[open] = [big[0], big[1], 2, 2];
  for (const row of [0, 1]) for (const column of [0, 1]) grid[big[0] + row][big[1] + column] = open;
  let i = 0;

  for (let index = 0; index < rows; index++)
    for (let position = 0; position < cols; position++) {
      if (grid[index][position] >= 0) continue;
      if (i === open) i++;
      if (i < count) {
        grid[index][position] = i;
        at[i] = [index, position, 1, 1];
        i++;
      } else {
        const left = position ? grid[index][position - 1] : -1;
        const above = index ? grid[index - 1][position] : -1;

        if (left >= 0 && left !== open && at[left][2] === 1) {
          at[left][3]++;
          grid[index][position] = left;
        } else if (above >= 0 && above !== open && at[above][3] === 1) {
          at[above][2]++;
          grid[index][position] = above;
        }
      }
    }

  return at.map(([row, column, h, w]) => `${row + 1} / ${column + 1} / span ${h} / span ${w}`);
}

const columns = (count: number) =>
  count < 2
    ? 2
    : [3, 4].reduce((sum, c) => {
        const left = (perRow: number) => Math.max(2, Math.ceil((count + 3) / perRow)) * perRow - count - 3;
        return left(c) < left(sum) || (left(c) === left(sum) && count > 8) ? c : sum;
      }, 3);

/**
 * Every feature is one line. Folded up it is an icon; press it, and the same line runs out into a drawing,
 * while the tile grows and the others make room.
 */
export function FeatureGrid({
  items,
  open: given,
  defaultOpen = 0,
  onOpen,
  level = 3,
  className,
}: FeatureGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const work = useRef<ReturnType<typeof createUnfold> | null>(null);
  const served = useServed();
  const [open, setOpen] = useValue(given, defaultOpen, onOpen);
  const [live, setLive] = useState(false);
  const hand = useRef({ x: 0, y: 0, at: 0 });
  const count = items.length;
  const cols = columns(count);
  const wide = arrange(count, open, cols);
  const slim = arrange(count, open, 2);
  const Heading = `h${level}` as 'h3';
  const pictures = items.map((item) => pictureOf(item.picture));
  const key = JSON.stringify(pictures);
  const now = useRef(open);

  useIsoLayoutEffect(() => {
    now.current = open;
  });

  useIsoLayoutEffect(() => {
    const element = root.current!;
    const unfold = createUnfold(element, JSON.parse(key) as Picture[]);
    work.current = unfold;
    unfold.set(now.current, true);
    setLive(true);
    const rect = element.getBoundingClientRect();
    const seen = rect.top < innerHeight && rect.bottom > 0;
    if (seen && served) unfold.show(true);

    const viewObserver = new IntersectionObserver(
      (list) => {
        const entry = list[list.length - 1];

        if (entry.intersectionRatio > 0.4 || entry.intersectionRect.height > innerHeight * 0.5) {
          viewObserver.disconnect();
          unfold.show(false);
        }
      },
      { threshold: [0.2, 0.4, 0.5, 0.7] },
    );

    viewObserver.observe(element);
    let width = element.offsetWidth;

    const size = new ResizeObserver(() => {
      if (element.offsetWidth !== width) {
        width = element.offsetWidth;
        unfold.set(now.current, true);
      }
    });

    size.observe(element);
    let dead = false;

    document.fonts.ready.then(() => {
      if (!dead) unfold.set(now.current, true);
    });

    return () => {
      dead = true;
      unfold.end();
      viewObserver.disconnect();
      size.disconnect();
      work.current = null;
    };
  }, [key]);

  const first = useRef(true);

  useIsoLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }

    work.current?.set(open);
  }, [open]);

  useEffect(() => {
    if (open >= count && count) setOpen(count - 1);
  }, [open, count, setOpen]);

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-feat', className)}
      data-ready={live || undefined}
      style={{ '--wide': cols } as CSSProperties}
    >
      <ul>
        {items.map((item, i) => (
          <li
            key={item.title}
            data-tile
            data-open={i === open || undefined}
            style={{ '--w': wide[i], '--s': slim[i] } as CSSProperties}
          >
            <div
              className="pkm-feat-plane"
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') work.current?.stir(i);
              }}
              onPointerMove={(event) => {
                if (i !== open) return;
                const currentHand = hand.current;
                const pic = event.currentTarget.firstElementChild!.getBoundingClientRect();
                const x = event.clientX - pic.left;
                const y = event.clientY - pic.top;
                const dt = (event.timeStamp - currentHand.at) / 1000;

                if (dt < 0.12 && dt > 0)
                  work.current?.touch(i, x, y, (x - currentHand.x) / dt, (y - currentHand.y) / dt);

                hand.current = { x, y, at: event.timeStamp };
              }}
            >
              <div data-pic className="pkm-feat-pic" aria-hidden="true">
                <svg data-live="">
                  <path vectorEffect="non-scaling-stroke" d={live ? undefined : pictures[i].icon} />
                </svg>
                {!live && i === open && pictures[i].line && (
                  <svg className="pkm-feat-still" viewBox="0 0 320 186" preserveAspectRatio="xMidYMax meet">
                    <path vectorEffect="non-scaling-stroke" d={`M-900 178H6${pictures[i].line}`} />
                  </svg>
                )}
              </div>
              <div className="pkm-feat-words">
                <Heading>
                  <button
                    type="button"
                    aria-expanded={i === open}
                    onClick={() => setOpen(i)}
                    onKeyDown={(event) => {
                      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                      if (!by) return;
                      event.preventDefault();

                      root
                        .current!.querySelectorAll<HTMLElement>('button[aria-expanded]')
                        [(i + by + count) % count].focus();
                    }}
                  >
                    {item.title}
                  </button>
                </Heading>
                <div className="pkm-feat-fold">
                  <div>
                    <div className="pkm-feat-text">{item.text}</div>
                  </div>
                </div>
              </div>
              <svg className="pkm-feat-plus" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M7 1V13V7H1H13" />
              </svg>
            </div>
          </li>
        ))}
      </ul>
      <span data-dot="" className="pkm-feat-dot" aria-hidden="true" />
    </div>
  );
}
