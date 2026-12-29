import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './open-book.css';

export type BookPage = { title: string; lines: string[] };

export type OpenBookProps = {
  /** The left one and the right one. */
  pages: [BookPage, BookPage];
  /** The line that is meant: on which page, and which one. Without it, none is marked. */
  page?: number;
  line?: number;
  /** Somebody who reads along, over the edge of the book. A picture, so nothing is read out. */
  reader?: ReactNode;
  /** The number of the left page. */
  first?: number;
  className?: string;
};

/** An open book, with one line marked. On a phone there is one page at a time: the one that is meant. */
export function OpenBook({ pages, page = 0, line, reader, first = 14, className }: OpenBookProps) {
  return (
    <div className={cx('pkm-base pkm-open-book', className)}>
      {reader && (
        <div className="pkm-open-book-reader" aria-hidden="true">
          {reader}
        </div>
      )}
      <div className="pkm-open-book-cover" aria-hidden="true" />
      <div className="pkm-open-book-pages">
        {pages.map((one, index) => (
          <article key={one.title} data-on={index === page || undefined}>
            <h4>{one.title}</h4>
            {one.lines.map((text, at) => (
              <p key={at}>
                <span data-meant={(index === page && at === line) || undefined}>{text}</span>
              </p>
            ))}
            <small aria-hidden="true">{index + first}</small>
          </article>
        ))}
      </div>
    </div>
  );
}
