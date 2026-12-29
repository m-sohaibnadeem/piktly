import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { FullStop } from '../../foundation/full-stop';
import './section-title.css';

export type SectionTitleProps = {
  /** Its full stop is drawn, so you can leave it out. */
  title: string;
  text?: ReactNode;
  heading?: 1 | 2 | 3;
  className?: string;
};

/**
 * What a part of a page is called, and one line about it. All the titles of a page share one point: it is
 * the full stop of the one you are reading, and it jumps to the next when you read on.
 */
export function SectionTitle({ title, text, heading = 2, className }: SectionTitleProps) {
  const Heading = `h${heading}` as 'h2';

  return (
    <div className={cx('pkm-base pkm-title', className)}>
      <Heading>
        <FullStop>{title}</FullStop>
      </Heading>
      {text && <p>{text}</p>}
    </div>
  );
}
