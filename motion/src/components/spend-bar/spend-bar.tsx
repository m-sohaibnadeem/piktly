import { useRef, type ReactNode } from 'react';
import { cx, useSeen } from '../../foundation/base';
import { Piece } from '../piece/piece';
import './spend-bar.css';

export type SpendBarProps = {
  title: string;
  /** How much there may be of it. */
  limit: number;
  used: number;
  /** What it comes to in the end, if it goes on like this. */
  expected?: number;
  format?: (value: number) => string;
  words?: Partial<typeof WORDS>;
  /** What it went on, under the bar. */
  items?: { label: string; value: ReactNode }[];
  /** All of the items are read. Otherwise they fade out towards the end, as in a picture. */
  whole?: boolean;
  className?: string;
};

const WORDS = { used: 'So far', expected: 'Expected', limit: 'of {limit}' };

/** What was used of a limit, and where it is going. */
export function SpendBar({
  title,
  limit,
  used,
  expected,
  format = String,
  words,
  items,
  whole,
  className,
}: SpendBarProps) {
  const text = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.6);

  return (
    <div ref={root} className={cx('pkm-base pkm-spb', className)} data-seen={seen || undefined}>
      <Piece stack fade={!!items && !whole}>
        <div className="pkm-spb-in">
          <p>
            <b>{title}</b>
            <span>{text.limit.replace('{limit}', format(limit))}</span>
          </p>
          <div
            className="pkm-spb-bar"
            aria-hidden="true"
            style={{ '--_a': used / limit, '--_b': (expected ?? used) / limit } as React.CSSProperties}
          >
            <i />
            <i />
          </div>
          <dl>
            <div>
              <dd>{format(used)}</dd>
              <dt>{text.used}</dt>
            </div>
            {expected !== undefined && (
              <div>
                <dd>{format(expected)}</dd>
                <dt>{text.expected}</dt>
              </div>
            )}
          </dl>
          {items && (
            <ul role="list">
              {items.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <span>{item.value}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Piece>
    </div>
  );
}
