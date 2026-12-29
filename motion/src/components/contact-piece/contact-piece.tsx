import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Face } from '../../foundation/face';
import { Ink } from '../../foundation/ink';
import { Piece } from '../piece/piece';
import './contact-piece.css';

export type ContactPieceProps = {
  name: string;
  role: string;
  facts: { label: string; value: ReactNode }[];
  /** Where all of it is from. */
  source: string;
  className?: string;
};

/** Somebody new, with what was found out about them, and where it was found. */
export function ContactPiece({ name, role, facts, source, className }: ContactPieceProps) {
  return (
    <div className={cx('pkm-base pkm-cntc', className)}>
      <Piece stack>
        <div className="pkm-cntc-top">
          <Face name={name} size={40} />
          <div>
            <b>{name}</b>
            <span>{role}</span>
          </div>
        </div>
        <dl>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <p>
          <Ink shape="check" size={15} weight={1.8} still />
          {source}
        </p>
      </Piece>
    </div>
  );
}
