import { useRef } from 'react';
import { cx, useSeen } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { Piece } from '../piece/piece';
import './tries-line.css';

export type Try = {
  id: string;
  at: string;
  text: string;
  ok?: boolean;
  /** How long it waited before the next one. */
  wait?: string;
};

/** Something went wrong, it waited a little longer each time, and in the end it worked. */
export function TriesLine({ title, tries, className }: { title: string; tries: Try[]; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.6);

  return (
    <div ref={root} className={cx('pkm-base pkm-tries', className)} data-seen={seen || undefined}>
      <Piece>
        <p>{title}</p>
        <ol role="list">
          {tries.map((one, i) => (
            <li key={one.id} data-ok={one.ok || undefined} style={{ '--_i': i } as React.CSSProperties}>
              <span aria-hidden="true">
                <Ink
                  shape={seen ? (one.ok ? 'check' : 'cross') : null}
                  size={13}
                  weight={1.8}
                  delay={i * 0.45}
                />
              </span>
              <b>{one.text}</b>
              <time>{one.at}</time>
              {one.wait && <em>{one.wait}</em>}
            </li>
          ))}
        </ol>
      </Piece>
    </div>
  );
}
