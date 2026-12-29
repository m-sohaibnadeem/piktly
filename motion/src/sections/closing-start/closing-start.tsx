import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './closing-start.css';

export type ClosingStartProps = {
  id?: string;
  title: string;
  text?: ReactNode;
  /** What there is to do: a form, or buttons. */
  children: ReactNode;
  /** Puts it on a background: `(part) => <Folds>{part}</Folds>`. The words are marked, so it makes room for them. */
  on?: (part: ReactNode) => ReactNode;
  className?: string;
};

/** The last thing on a page: what to do now, and the form for it. */
export function ClosingStart({ id, title, text, children, on, className }: ClosingStartProps) {
  const name = useId();

  const part = (
    <div className="pkm-last-in">
      <div data-stone>
        <h2 id={name}>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      <div>{children}</div>
    </div>
  );

  return (
    <section id={id} aria-labelledby={name} className={cx('pkm-base pkm-last', className)}>
      <div className="pkm-last-box">{on ? on(part) : part}</div>
    </section>
  );
}
