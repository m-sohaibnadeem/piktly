import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './opening-window.css';

export type OpeningWindowProps = {
  title: string;
  text: ReactNode;
  actions?: ReactNode;
  /** Your product. It stands under the words, and goes on below the edge. */
  children: ReactNode;
  className?: string;
};

/** A first screen: what it is, what to do, and the product itself. */
export function OpeningWindow({ title, text, actions, children, className }: OpeningWindowProps) {
  const id = useId();

  return (
    <section aria-labelledby={id} className={cx('pkm-base pkm-opw', className)}>
      <h1 id={id}>{title}</h1>
      <p>{text}</p>
      {actions && <div className="pkm-opw-do">{actions}</div>}
      <div className="pkm-opw-in">{children}</div>
    </section>
  );
}
