import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Glass } from '../../backgrounds/glass/glass';
import './closing-glass.css';

export type ClosingGlassProps = {
  id?: string;
  title: string;
  text?: ReactNode;
  /** What there is to do now: a form, or buttons. */
  children: ReactNode;
  /** The footer. It stands in the same picture. */
  foot?: ReactNode;
  /** Your name. It stands behind the glass, large, and a hand wipes the glass clear in front of it. */
  name: string;
  className?: string;
};

/** The end of a page, at night: one more thing to do, the footer, and your name in the light behind ribbed glass. */
export function ClosingGlass({ id, title, text, children, foot, name, className }: ClosingGlassProps) {
  const head = useId();

  return (
    <Glass
      className={cx('pkm-bye', className)}
      one={false}
      rib={30}
      tall={0.44}

      say={name}
      part={0.05}
    >
      <section id={id} aria-labelledby={head}>
        <h2 id={head}>{title}</h2>
        {text && <p>{text}</p>}
        <div>{children}</div>
      </section>
      {foot && <footer>{foot}</footer>}
    </Glass>
  );
}
