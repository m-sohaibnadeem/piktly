import type { ReactNode } from 'react';
import { Bookshelf, type BookshelfProps } from '../../components/bookshelf/bookshelf';
import { cx } from '../../foundation/base';
import { SectionTitle } from '../../components/section-title/section-title';
import './journal.css';

export type JournalProps = Omit<BookshelfProps, 'label' | 'className'> & {
  /** Its full stop is drawn, so you can leave it out. */
  title: string;
  text?: ReactNode;
  /** What stands beside the title, such as a link to all of them. */
  children?: ReactNode;
  heading?: 2 | 3;
  className?: string;
};

/** What there is to read, on a shelf: articles, books, papers or chapters. */
export function Journal({ title, text, children, heading = 2, className, ...shelf }: JournalProps) {
  return (
    <section className={cx('pkm-base pkm-journal', className)}>
      <header>
        <SectionTitle title={title} text={text} heading={heading} />
        {children && <div>{children}</div>}
      </header>
      <Bookshelf {...shelf} label={title} />
    </section>
  );
}
