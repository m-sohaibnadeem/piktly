import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './piece.css';

export type PieceProps = {
  children: ReactNode;
  /** There are more of them behind it. */
  stack?: boolean;
  /** It goes on below, out of the picture. */
  fade?: boolean;
  className?: string;
};

/** A piece of your product for a picture: one surface with a thin edge, that fades out where it goes on. */
export function Piece({ children, stack, fade, className }: PieceProps) {
  return (
    <div
      className={cx('pkm-base pkm-slice', className)}
      data-stack={stack || undefined}
      data-fade={fade || undefined}
    >
      <div className="pkm-slice-in">{children}</div>
    </div>
  );
}
