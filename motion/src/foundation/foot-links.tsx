import type { ReactNode } from 'react';
import { safeLink } from './link';
import './foot-links.css';

export type FootColumn = { title: string; items: { label: string; href: string }[] };

/** What stands at the end of a page: a note, the way back up, and everything else that there is. */
export function FootLinks({
  links = [],
  note,
  top = 'Back to the top',
}: {
  links?: FootColumn[];
  note?: ReactNode;
  /** The words of the link to the top of the page. Empty, and there is none. */
  top?: string;
}) {
  return (
    <div className="pkm-foot">
      <div>
        {note && <small>{note}</small>}
        {top && <a href="#top">{top}</a>}
      </div>
      {links.map((column) => (
        <nav key={column.title} aria-label={column.title}>
          <b>{column.title}</b>
          <ul>
            {column.items.map((item) => (
              <li key={item.href + item.label}>
                <a href={safeLink(item.href)}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
  );
}
