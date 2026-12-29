import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import './customer-names.css';

export type Customer = {
  name: string;
  /** A sign in `currentColor`, or their whole logo with `logo`. */
  mark?: ReactNode;
  /** The mark has their name in it already. */
  logo?: boolean;
  href?: string;
};
export type CustomerNamesProps = { title: string; items: Customer[]; className?: string };

/** Who uses it, in one quiet row. It does not move. */
export function CustomerNames({ title, items, className }: CustomerNamesProps) {
  return (
    <section className={cx('pkm-base pkm-names', className)} aria-label={title}>
      <p>{title}</p>
      <ul role="list">
        {items.map((one) => {
          const inside = (
            <>
              {one.mark && <span aria-hidden="true">{one.mark}</span>}
              <span className={one.logo ? 'pkm-sr' : undefined}>{one.name}</span>
            </>
          );
          return (
            <li key={one.name}>
              {one.href ? <a href={safeLink(one.href)}>{inside}</a> : <div>{inside}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
