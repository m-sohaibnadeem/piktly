import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookSpine } from '../../components/book-spine/book-spine';
import { cx, say, useCalm, useValue } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { settle } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { MarkedText } from '../../components/marked-text/marked-text';
import { SearchField } from '../../components/search-field/search-field';
import { findPages, type FoundPage, type HelpBook } from './find';
import './help-shelf.css';

export type { HelpBook, HelpPage } from './find';

const WORDS = {
  search: 'Write a word or a question',
  books: 'Choose a book',
  pages: '{n} pages',
  most: 'Read most',
  one: 'One page about it',
  many: '{n} pages about it',
  none: 'No page says that yet',
};

export type HelpShelfProps = {
  title: string;
  text?: ReactNode;
  books: HelpBook[];
  /** The ids of the pages that are shown before anybody looks for something. */
  most: string[];
  query?: string;
  onQuery?: (query: string) => void;
  /** Somebody beside the books. */
  friend?: (state: 'waits' | 'found' | 'none') => ReactNode;
  /** What people can do when no page helps them, such as asking a person. */
  none?: (query: string) => ReactNode;
  /** Puts the shelf on a background: `(part) => <Folds>{part}</Folds>`. */
  on?: (part: ReactNode) => ReactNode;
  /** Words that say nothing, in your language, with spaces between them. */
  small?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * Your help pages as books on a shelf. Every page is a slip of paper in its book: write a word, and the pages
 * that say something about it come up.
 */
export function HelpShelf({
  title,
  text,
  books,
  most,
  query: given,
  onQuery,
  friend,
  none,
  on,
  small,
  words,
  className,
}: HelpShelfProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const [query, setQuery] = useValue(given, '', onQuery);
  const [chosen, setChosen] = useState<string | null>(null);
  const asked = query.trim();
  const book = asked ? undefined : books.find((one) => one.id === chosen);
  const found = findPages(books, asked, small);
  const up = new Set(asked ? found.map((one) => one.page.id) : book?.pages.map((page) => page.id));

  const all = books.flatMap((one) =>
    one.pages.map((page): FoundPage => ({
      page,
      book: one,
      line: page.text.flat()[0],
      lineAt: [],
      titleAt: [],
    })),
  );
  const list = asked
    ? found
    : book
      ? all.filter((one) => one.book === book)
      : most.flatMap((page) => all.find((one) => one.page.id === page) ?? []);
  const name = !asked
    ? (book?.title ?? labels.most)
    : found.length > 1
      ? say(labels.many, { n: found.length })
      : found.length
        ? labels.one
        : labels.none;

  const part = (
    <header className="pkm-base pkm-hshelf-top">
      <div data-stone>
        <h1 tabIndex={-1}>{title}</h1>
        {text && <p>{text}</p>}
        <SearchField label={labels.search} value={query} onChange={setQuery} aria-controls={id} />
      </div>
      <div className="pkm-hshelf-board" role="group" aria-label={labels.books}>
        {books.map((one) => {
          const count = one.pages.filter((page) => up.has(page.id)).length;

          return (
            <button
              key={one.id}
              type="button"
              aria-pressed={one === book}
              aria-label={`${one.title}, ${say(labels.pages, { n: asked ? count : one.pages.length })}`}
              data-less={(up.size > 0 && !count) || undefined}
              style={{ '--_high': `${(one.tall ?? 0.9) * 100}%` } as CSSProperties}
              onClick={() => {
                setQuery('');
                setChosen(one === book ? null : one.id);
              }}
            >
              <span className="pkm-hshelf-slips">
                {one.pages.map((page) => (
                  <i key={page.id} data-up={up.has(page.id) || undefined} />
                ))}
              </span>
              <BookSpine title={one.title} color={one.color} tall={1} />
            </button>
          );
        })}
        {friend && (
          <div className="pkm-hshelf-friend">
            {friend(!asked ? 'waits' : found.length ? 'found' : 'none')}
          </div>
        )}
      </div>
    </header>
  );

  return (
    <div className={cx('pkm-hshelf', className)}>
      {on ? on(part) : part}
      <section
        id={id}
        className="pkm-base pkm-hshelf-pages"
        aria-labelledby={id + 'n'}
        hidden={!asked && !list.length}
      >
        <h2 id={id + 'n'} aria-label={name}>
          <Fit text={name} />
        </h2>
        <span className="pkm-sr" role="status">
          {asked && name}
        </span>
        <ul role="list">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((one) => (
              <motion.li
                key={one.page.id}
                layout={calm ? false : 'position'}
                initial={{ opacity: 0, y: calm ? 0 : -14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={calm ? { duration: 0 } : settle}
              >
                <a href={safeLink(one.page.href)}>
                  <i style={{ background: one.book.color }} />
                  <span>
                    <b>
                      <MarkedText text={one.page.title} at={one.titleAt} />
                    </b>
                    <MarkedText text={one.line} at={one.lineAt} />
                    <small>{one.book.title}</small>
                  </span>
                </a>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {asked && !found.length && none && <div className="pkm-hshelf-none">{none(asked)}</div>}
      </section>
    </div>
  );
}
