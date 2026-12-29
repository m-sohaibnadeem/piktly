import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { clamp, cx, useCalm, useSize, useValue } from '../../foundation/base';
import { dice, type Pattern } from '../../foundation/bath';
import { Marbled } from '../../foundation/marbled';
import { glide } from '../../foundation/springs';
import './bookshelf.css';

export type ShelfBook = {
  title: string;
  /** Who wrote it, or when. It is at the foot of the spine. */
  by?: string;
  /** What it is about, on the cover. */
  text?: ReactNode;
  /** How long it takes to read, or how many pages it has. The longest one is the thickest. */
  long?: number;
  /** What to do with it, such as a link. It is on the cover too. */
  action?: ReactNode;
  /** The colour of its cloth. Without one it gets one from the shelf. */
  colour?: string;
  /** How its cover is marbled. */
  pattern?: Pattern;
  /** Somebody is in the middle of it: a ribbon hangs out. */
  begun?: boolean;
};

export type BookshelfProps = {
  books: ShelfBook[];
  /** Which one has been taken out. Null: none. */
  open?: number | null;
  defaultOpen?: number | null;
  onOpen?: (open: number | null) => void;
  /** What stands on it, for people who hear the page. */
  label: string;
  className?: string;
};

const PATTERNS: Pattern[] = ['combed', 'curls', 'waves', 'stones'];

/** It is not turned all the way, so that you still see how thick it is. */
const TURN = 74;

/**
 * Books on a shelf. Each one is as thick as it is long. Take one out, and it turns its cover to you, while the others move up.
 */
export function Bookshelf({ books, open, defaultOpen = 0, onOpen, label, className }: BookshelfProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const { w } = useSize(root);
  const calm = useCalm();
  const [out, setOut] = useValue<number | null>(open, defaultOpen, onOpen);
  /** Covers are painted when somebody comes near them. */
  const [near, setNear] = useState<number[]>([]);
  const small = w > 0 && w < 620;
  const [wide, high] = small ? [204, 296] : [252, 356];
  const longest = Math.max(1, ...books.map((book) => book.long ?? 1));
  const turned = (TURN * Math.PI) / 180;
  const still = calm ? { duration: 0 } : glide;

  /* On a phone the shelf is longer than the screen: the one that comes out stays in sight. */
  useEffect(() => {
    if (out === null || !small) return;
    const box = root.current!;
    const slot = box.firstElementChild!.children[out] as HTMLElement | undefined;
    if (!slot) return;

    const timer = setTimeout(() => {
      box.scrollTo({
        left: slot.offsetLeft + slot.offsetWidth / 2 - box.clientWidth / 2,
        behavior: calm ? 'auto' : 'smooth',
      });
    }, 260);

    return () => clearTimeout(timer);
  }, [out, small, calm]);

  /* No two neighbours wear the same cloth. */
  const cloths = books.reduce<number[]>((list, book, i) => {
    let next = Math.floor(dice(book.title + ' cloth')() * 6) + 1;
    while (next === list[i - 1] || next === list[i - 2]) next = (next % 6) + 1;
    return [...list, next];
  }, []);

  const come = (i: number) => setNear((list) => (list.includes(i) ? list : [...list, i]));

  const press = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && out !== null) {
      setOut(null);
      root.current!.querySelectorAll<HTMLElement>('.pkm-books-spine')[out]?.focus({ preventScroll: true });
      return;
    }

    const spines = [...root.current!.querySelectorAll<HTMLElement>('.pkm-books-spine')];
    const at = spines.indexOf(event.target as HTMLElement);
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key];
    if (at < 0 || !by) return;
    event.preventDefault();
    spines[clamp(at + by, 0, spines.length - 1)].focus();
  };

  return (
    <div className={cx('pkm-base pkm-books', className)}>
      <div
        ref={root}
        className="pkm-books-room"
        style={{ '--_high': `${high}px`, '--_wide': `${wide}px` } as React.CSSProperties}
        onKeyDown={press}
      >
        <ul aria-label={label}>
          {books.map((book, i) => {
            const random = dice(book.title);
            const thick = Math.round((small ? 30 : 34) + ((book.long ?? 1) / longest) * (small ? 24 : 34));
            const tall = Math.round(high * (0.8 + random() * 0.2));
            const cloth = book.colour ?? `var(--_cloth-${cloths[i]})`;
            const is = out === i;
            const pattern = book.pattern ?? PATTERNS[Math.floor(random() * PATTERNS.length)];
            /* The last one has nobody to its right, and leans. */
            const leans = i === books.length - 1 && books.length > 2 && !is && out !== i - 1;
            const lean = leans ? 7 : 0;
            const angle = (lean * Math.PI) / 180;

            return (
              <motion.li
                key={book.title + i}
                data-open={is || undefined}
                initial={false}
                animate={{
                  width: is
                    ? thick * Math.cos(turned) + wide * Math.sin(turned) + (small ? 26 : 44)
                    : thick * Math.cos(angle) + tall * Math.sin(angle) + 1.5,
                }}
                transition={still}
                style={
                  {
                    '--_cloth': cloth,
                    '--_thick': `${thick}px`,
                    '--_tall': `${is ? high : tall}px`,
                  } as React.CSSProperties
                }
              >
                <motion.div
                  className="pkm-books-book"
                  initial={false}
                  animate={{
                    rotateY: is ? -TURN : 0,
                    rotateZ: -lean,
                    x: is
                      ? thick * Math.cos(turned) - thick + (small ? 13 : 22)
                      : thick * (Math.cos(angle) - 1) + tall * Math.sin(angle),
                    height: is ? high : tall,
                  }}
                  transition={still}
                >
                  <button
                    type="button"
                    className="pkm-books-spine"
                    aria-expanded={is}
                    aria-controls={id + i}
                    aria-label={book.by ? `${book.title}, ${book.by}` : book.title}
                    onClick={() => {
                      come(i);
                      setOut(is ? null : i);
                    }}
                    onPointerEnter={() => come(i)}
                    onFocus={() => come(i)}
                  >
                    <b aria-hidden="true">{book.title}</b>
                    {book.by && <small aria-hidden="true">{book.by}</small>}
                  </button>
                  <div id={id + i} className="pkm-books-cover" inert={!is}>
                    <Marbled
                      seed={book.title}
                      pattern={pattern}
                      on={is || out === i + 1 || near.includes(i)}
                    />
                    <div className="pkm-books-label">
                      <strong>{book.title}</strong>
                      {book.text && <p>{book.text}</p>}
                      {book.action && <div>{book.action}</div>}
                    </div>
                  </div>
                  <i className="pkm-books-back" aria-hidden="true" />
                  {book.begun && <i className="pkm-books-mark" aria-hidden="true" />}
                </motion.div>
              </motion.li>
            );
          })}
        </ul>
      </div>
      <div className="pkm-books-board" aria-hidden="true" />
    </div>
  );
}
