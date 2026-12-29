import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './feature-tiles.css';

export type FeatureTileProps = {
  id?: string;
  title: string;
  text: ReactNode;
  /** How many of twelve columns it takes. */
  span?: 4 | 5 | 6 | 7 | 8 | 12;
  /** Behind the picture. Night makes the whole tile dark. */
  ground?: 'plain' | 'hatch' | 'dots' | 'night';
  /** The picture stands above the words. */
  first?: boolean;
  /** Something to do, under the words. */
  action?: ReactNode;
  /** The picture. */
  children: ReactNode;
};

/** What it is called, a sentence about it, and a picture of it. */
export function FeatureTile({
  id,
  title,
  text,
  span = 4,
  ground,
  first,
  action,
  children,
}: FeatureTileProps) {
  return (
    <li id={id} className="pkm-ftile" data-span={span} data-ground={ground} data-first={first || undefined}>
      <div className="pkm-ftile-words">
        <h3>{title}</h3>
        <p>{text}</p>
        {action}
      </div>
      <div className="pkm-ftile-picture">{children}</div>
    </li>
  );
}

/** Tiles on twelve columns, each with one picture. */
export function FeatureTiles({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul role="list" className={cx('pkm-base pkm-ftiles', className)}>
      {children}
    </ul>
  );
}
