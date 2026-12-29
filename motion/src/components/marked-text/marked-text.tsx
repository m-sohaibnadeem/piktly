import { cx } from '../../foundation/base';
import './marked-text.css';

/** From which letter to which one. */
export type Marking = [from: number, to: number];

export type MarkedTextProps = { text: string; at: Marking[]; className?: string };

/** Words with some of them marked, like with a felt pen. The marks may not cross each other. */
export function MarkedText({ text, at, className }: MarkedTextProps) {
  const list = [...at].sort((a, b) => a[0] - b[0]);

  return (
    <span className={cx('pkm-marked', className)}>
      {list.map(([from, to], index) => (
        <span key={from}>
          {text.slice(index ? list[index - 1][1] : 0, from)}
          <mark>{text.slice(from, to)}</mark>
        </span>
      ))}
      {text.slice(list.at(-1)?.[1] ?? 0)}
    </span>
  );
}
