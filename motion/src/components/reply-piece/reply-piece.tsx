import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Face } from '../../foundation/face';
import './reply-piece.css';

export type ReplyPieceProps = {
  who: string;
  when: string;
  /** What they wrote. */
  children: ReactNode;
  /** Who answers, and what. */
  from: string;
  reply: ReactNode;
  /** Where the answer is from. */
  source?: string;
  className?: string;
};

/** Somebody asked, and the answer is written already. */
export function ReplyPiece({ who, when, children, from, reply, source, className }: ReplyPieceProps) {
  return (
    <div className={cx('pkm-base pkm-rply', className)}>
      <p className="pkm-rply-who">
        <Face name={who} size={22} />
        <b>{who}</b>
        <span>{when}</span>
      </p>
      <p className="pkm-rply-said">{children}</p>
      <div className="pkm-rply-back">
        <p>
          <b>{from}</b>
        </p>
        <p>{reply}</p>
        {source && <small>{source}</small>}
      </div>
    </div>
  );
}
