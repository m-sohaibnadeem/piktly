import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './show-tile.css';

export type ShowTileProps = {
  title: string;
  text: ReactNode;
  /** The thing itself, that can be tried here. */
  children: ReactNode;
  /** The whole width: the words stand beside it or above it. */
  wide?: 'beside' | 'above';
  /** The colour of the tile, and of the words on it. */
  color?: string;
  ink?: string;
  /** What is shown goes to the edges, like a picture. */
  full?: boolean;
  /** A picture under the words, down to the edge. */
  under?: ReactNode;
  className?: string;
};

/** One thing that your product does: what it is, one or two sentences, and a piece of it that works. */
export function ShowTile({ title, text, children, wide, color, ink, full, under, className }: ShowTileProps) {
  return (
    <article
      className={cx('pkm-base pkm-tile', className)}
      data-wide={wide}
      data-full={full || undefined}
      style={{ '--_tile': color, '--_on': ink } as CSSProperties}
    >
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        {under && (
          <div className="pkm-tile-under" aria-hidden="true">
            {under}
          </div>
        )}
      </div>
      <div>{children}</div>
    </article>
  );
}

/** Tiles beside each other. The wide ones have a row for themselves. */
export function ShowTiles({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('pkm-tiles', className)}>
      <div>{children}</div>
    </div>
  );
}
