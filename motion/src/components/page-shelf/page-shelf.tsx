import { useId, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookSpine } from '../book-spine/book-spine';
import { cx, useCalm, without } from '../../foundation/base';
import { Figures } from '../../foundation/numeral';
import { settle } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import type { Gap } from '../page-gaps/page-gaps';
import { ReceiptButton } from '../receipt-button/receipt-button';
import './page-shelf.css';

export type ShelfGap = Gap & {
  /** What stands on the back of the new book. */
  title: string;
  color: string;
};
export type ShelfBook = { title: string; color: string; /** From 0.7 to 1. */ tall?: number };

const WORDS = {
  waiting: 'people without an answer',
  people: 'people ask',
  add: 'Write this page',
  added: 'On the shelf',
  undo: 'Undo',
  none: 'Every question has a page',
};

export type PageShelfProps = {
  /** What there is already. */
  books: ShelfBook[];
  gaps: ShelfGap[];
  /** Before which of the books each gap is. */
  between: number[];
  onAdd?: (gap: Gap) => void;
  onUndo?: (gap: Gap) => void;
  /** Somebody at the end of the shelf. It is told how many gaps are left. */
  friend?: (left: number) => ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Your help pages as books, and an empty place for everything that people ask and no page says. */
export function PageShelf({ books, gaps, between, onAdd, onUndo, friend, words, className }: PageShelfProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const [now, setNow] = useState(0);
  const [added, setAdded] = useState<Record<string, true>>({});
  const gap = gaps[now];
  const done = added[gap.id];
  const open = gaps.filter((one) => !added[one.id]);
  const left = open.reduce((sum, one) => sum + one.people, 0);

  const press = () => {
    setAdded((old) => (done ? without(old, gap.id) : { ...old, [gap.id]: true }));
    (done ? onUndo : onAdd)?.(gap);
  };

  return (
    <div className={cx('pkm-base pkm-pshelf', className)}>
      <div className="pkm-pshelf-board">
        {books.map((book, index) => (
          <div key={book.title} className="pkm-pshelf-part">
            {between.map(
              (at, which) =>
                at === index && (
                  <button
                    key={which}
                    type="button"
                    className="pkm-pshelf-gap"
                    aria-pressed={which === now}
                    data-full={added[gaps[which].id]}
                    aria-controls={id}
                    aria-label={`${gaps[which].question} ${gaps[which].people} ${text.people}`}
                    onClick={() => setNow(which)}
                  >
                    <span aria-hidden="true">?</span>
                    <AnimatePresence initial={false}>
                      {added[gaps[which].id] && (
                        <motion.span
                          key="book"
                          className="pkm-pshelf-new"
                          initial={{ y: calm ? 0 : -330, rotate: calm ? 0 : -9 }}
                          animate={{ y: 0, rotate: 0 }}
                          exit={{ y: calm ? 0 : -330, rotate: calm ? 0 : 6 }}
                          transition={calm ? { duration: 0 } : settle}
                        >
                          <BookSpine title={gaps[which].title} color={gaps[which].color} tall={1} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                ),
            )}
            <BookSpine {...book} />
          </div>
        ))}
        {friend && <div className="pkm-pshelf-friend">{friend(open.length)}</div>}
      </div>
      <div className="pkm-pshelf-card" id={id}>
        <p className="pkm-pshelf-left" role="status">
          <Figures value={left} size={36} weight={2.8} />
          <span className="pkm-sr">{left}</span>
          <span>{left ? text.waiting : text.none}</span>
        </p>
        <p>
          <Fit text={gap.question} />
          <small>
            {gap.people} {text.people}
          </small>
        </p>
        <div>
          <ReceiptButton
            strong
            label={done ? text.added : text.add}
            shape={done ? 'check' : null}
            over={done ? 'good' : undefined}
            off={done}
            onPress={press}
          />
          {done && <ReceiptButton label={text.undo} onPress={press} />}
        </div>
      </div>
    </div>
  );
}
