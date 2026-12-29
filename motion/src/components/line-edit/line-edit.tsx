import { useRef } from 'react';
import { cx, useSeen } from '../../foundation/base';
import { Piece } from '../piece/piece';
import './line-edit.css';

export type EditPiece = string | { out: string } | { in: string; by?: string };
export type LineEditProps = {
  title: string;
  when?: string;
  text: EditPiece[];
  /** What it was before, the last one first. */
  before?: { id: string; title: string; when: string }[];
  className?: string;
};

/** A change to a text: what went, what came, and who is writing. Under it, everything that it was before. */
export function LineEdit({ title, when, text, before, className }: LineEditProps) {
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.6);

  return (
    <div ref={root} className={cx('pkm-base pkm-ledit', className)} data-seen={seen || undefined}>
      <Piece fade={!!before}>
        <p className="pkm-ledit-top">
          <b>{title}</b>
          <span>{when}</span>
        </p>
        <p className="pkm-ledit-text">
          {text.map((piece, i) =>
            typeof piece === 'string' ? (
              piece
            ) : 'out' in piece ? (
              <del key={i}>{piece.out}</del>
            ) : (
              <ins key={i}>
                <span>{piece.in}</span>
                {piece.by && (
                  <i aria-hidden="true">
                    <em>{piece.by}</em>
                  </i>
                )}
              </ins>
            ),
          )}
        </p>
        {before && (
          <ul role="list">
            {before.map((one) => (
              <li key={one.id}>
                <span>{one.title}</span>
                <span>{one.when}</span>
              </li>
            ))}
          </ul>
        )}
      </Piece>
    </div>
  );
}
