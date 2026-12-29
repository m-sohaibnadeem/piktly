import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './opening-product.css';

export type OpeningProductProps = {
  /** The navigation. */
  bar?: ReactNode;
  title: string;
  text: ReactNode;
  /** The buttons. */
  children: ReactNode;
  /** One quiet line under the buttons. */
  note?: string;
  /** The product itself, not a picture of it. */
  product: ReactNode;
  /**
   * Puts all of it on a background: `(page) => <Folds>{page}</Folds>`. The words are marked, so the background makes room
   * for them. Without it, the product stands on one plain colour.
   */
  on?: (page: ReactNode) => ReactNode;
  className?: string;
};

/**
 * A first screen for a product that can speak for itself. What it is, what to press and the product are there at once, and
 * nothing has to be waited for.
 */
export function OpeningProduct({
  bar,
  title,
  text,
  children,
  note,
  product,
  on,
  className,
}: OpeningProductProps) {
  const page = (
    <div className={cx('pkm-base pkm-showfirst', className)} data-on={!!on || undefined}>
      {bar && <div className="pkm-showfirst-bar">{bar}</div>}
      <header>
        <h1 data-stone>{title}</h1>
        <div data-stone>
          <p>{text}</p>
          <div className="pkm-showfirst-do">{children}</div>
          {note && <p className="pkm-showfirst-note">{note}</p>}
        </div>
      </header>
      <div className="pkm-showfirst-stage">{product}</div>
    </div>
  );

  return on ? on(page) : page;
}
