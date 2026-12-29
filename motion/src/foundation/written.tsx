import { useState, type ReactNode } from 'react';
import './written.css';

/** Words that are written over the old ones from left to right, instead of blinking from one to the next. */
export function Written({
  text,
  className,
  children,
}: {
  text: string;
  className?: string;
  children?: ReactNode;
}) {
  const node = children ?? text;

  const [pair, setPair] = useState<{ now: string; node: ReactNode; old: ReactNode; n: number }>({
    now: text,
    node,
    old: null,
    n: 0,
  });

  if (pair.now !== text) setPair({ now: text, node, old: pair.node, n: pair.n + 1 });
  else if (children && pair.node !== node) setPair({ ...pair, node });

  return (
    <span className={'pkm-written' + (className ? ' ' + className : '')} aria-hidden>
      {pair.old !== null && (
        <span key={pair.n + 'o'} data-out>
          {pair.old}
        </span>
      )}
      <span key={pair.n} data-in={pair.n || undefined}>
        {node}
      </span>
    </span>
  );
}

/** Written words in a box that is always exactly as wide as they are. */
export function Fit({ text, className }: { text: string; className?: string }) {
  return (
    <span className={'pkm-fit' + (className ? ' ' + className : '')}>
      <span>{text}</span>
      <Written text={text} />
    </span>
  );
}
