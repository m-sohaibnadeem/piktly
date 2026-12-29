import { cx } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import './found-list.css';

export type FoundItem = {
  text: string;
  /** Where it was found. */
  from?: string;
  /** It looked, and there is nothing. */
  missing?: boolean;
};

export type FoundListProps = { title: string; items: FoundItem[]; className?: string };

/** What an agent found out before it did anything, and where. */
export function FoundList({ title, items, className }: FoundListProps) {
  return (
    <div className={cx('pkm-base pkm-found', className)}>
      <p>{title}</p>
      <ul role="list">
        {items.map((one) => (
          <li key={one.text} data-missing={one.missing || undefined}>
            <Ink shape={one.missing ? 'rest' : 'check'} size={16} weight={1.6} still />
            <span>
              {one.text}
              {one.from && <small> {one.from}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
