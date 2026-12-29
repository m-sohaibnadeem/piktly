import { useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, useCalm, useChange, useSize } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { settle } from '../../foundation/springs';
import { marksOf, wordsOf, type HelpBook as Book } from '../help-shelf/find';
import { MarkedText } from '../../components/marked-text/marked-text';
import './help-book.css';

const WORDS = { inside: 'In this book', next: 'Next page' };

export type HelpBookProps = {
  book: Book;
  /** The id of the page that is open. */
  page: string;
  /** What somebody was looking for. It is marked on the page. */
  query?: string;
  /** Above the book: the way back. */
  back?: { label: string; href: string };
  /** At the end of the page, such as “Did this help?”. */
  end?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** One help page, in its book: what else is in it stands on the left, and another page is turned to. */
export function HelpBook({ book, page: open, query = '', back, end, words, className }: HelpBookProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const { rtl } = useSize(root);
  const at = Math.max(
    0,
    book.pages.findIndex((one) => one.id === open),
  );
  const page = book.pages[at];
  const next = book.pages[at + 1];
  const [on, setOn] = useState(true);
  useChange(at, (before) => setOn(at > before));

  const asked = wordsOf(query);
  const text = (line: string) => <MarkedText text={line} at={query ? marksOf(asked, line).at : []} />;
  /* It is turned over the middle of the book: away from you when you go on, and back when you go back. */
  const away = rtl ? 96 : -96;
  const turn = {
    enter: (goes: boolean) => ({ rotateY: goes ? 0 : away, zIndex: goes ? 0 : 1 }),
    open: { rotateY: 0 },
    leave: (goes: boolean) => ({ rotateY: goes ? away : 0.01, zIndex: goes ? 1 : 0 }),
  };

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-hbook', className)}
      style={{ '--_cover': book.color } as object}
    >
      {back && (
        <a className="pkm-pill" data-small href={safeLink(back.href)}>
          <Ink shape="left" size={16} weight={1.7} />
          {back.label}
        </a>
      )}
      <div className="pkm-hbook-cover">
        <nav aria-labelledby={id}>
          <p id={id}>
            <span className="pkm-sr">{labels.inside}: </span>
            {book.title}
          </p>
          <ol>
            {book.pages.map((one) => (
              <li key={one.id}>
                <a href={safeLink(one.href)} aria-current={one === page ? 'page' : undefined}>
                  {one.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="pkm-hbook-turn">
          <AnimatePresence initial={false} mode="popLayout" custom={on}>
            <motion.article
              key={page.id}
              custom={on}
              variants={turn}
              initial="enter"
              animate="open"
              exit="leave"
              transition={calm ? { duration: 0 } : { ...settle, zIndex: { duration: 0 } }}
            >
              <h1 tabIndex={-1}>{text(page.title)}</h1>
              {page.text.map((part, index) =>
                typeof part === 'string' ? (
                  <p key={index}>{text(part)}</p>
                ) : (
                  <ol key={index}>
                    {part.map((step) => (
                      <li key={step}>{text(step)}</li>
                    ))}
                  </ol>
                ),
              )}
              <footer>
                {end}
                {next && (
                  <a className="pkm-hbook-next" href={safeLink(next.href)}>
                    <small>{labels.next}</small>
                    {next.title}
                  </a>
                )}
              </footer>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
