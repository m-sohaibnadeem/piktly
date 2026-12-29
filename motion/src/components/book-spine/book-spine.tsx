import type { CSSProperties } from 'react';
import { cx } from '../../foundation/base';
import './book-spine.css';

export type BookSpineProps = {
  title: string;
  color: string;
  /** A part of the height of what it stands in, from 0.6 to 1. */
  tall?: number;
  className?: string;
};

/** The back of a book, with its title. Put a few of them beside each other in a row that has a height, and it is a shelf. */
export function BookSpine({ title, color, tall = 0.9, className }: BookSpineProps) {
  return (
    <span
      className={cx('pkm-base pkm-spine', className)}
      style={{ '--_back': color, '--_tall': tall } as CSSProperties}
    >
      <b>{title}</b>
    </span>
  );
}
