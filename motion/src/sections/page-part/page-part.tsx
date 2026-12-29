import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './page-part.css';

export type PagePartProps = {
  /** For links to it: #prices */
  id?: string;
  title: string;
  text?: ReactNode;
  /** The name is only for those who can’t see the page: what is in it speaks for itself. */
  quiet?: boolean;
  children?: ReactNode;
  className?: string;
};

/** One part of a page: what it is called, one sentence about it, and the thing itself. */
export function PagePart({ id, title, text, quiet, children, className }: PagePartProps) {
  const name = useId();

  return (
    <section id={id} aria-labelledby={name} className={cx('pkm-base pkm-part', className)}>
      <header className={quiet ? 'pkm-sr' : undefined}>
        <h2 id={name}>{title}</h2>
        {text && <p>{text}</p>}
      </header>
      {children}
    </section>
  );
}
