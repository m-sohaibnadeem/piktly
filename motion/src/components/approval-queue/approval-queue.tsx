import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AskCard, type AskFact } from '../ask-card/ask-card';
import { cx, say } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import './approval-queue.css';

export type Approval = {
  id: string;
  question: string;
  /** Which workflow asks. */
  from: string;
  when: string;
  facts?: AskFact[];
  why?: ReactNode;
  yes?: string;
  no?: string;
  /** What exactly will be sent, or done. */
  children?: ReactNode;
};

const WORDS = {
  none: 'Nothing waits for you.',
  rest: 'New questions come here, and to your phone.',
  yes: 'You said yes',
  no: 'You said no',
  keys: 'Y for yes, N for no',
  count: '{n} questions wait for you',
};

export type ApprovalQueueProps = {
  items: Approval[];
  onAnswer: (id: string, yes: boolean) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * Everything that waits for your yes, one after the other. The answered one closes, and the next one opens in
 * the same place, so a row of them is quick work.
 */
export function ApprovalQueue({ items, onAnswer, words, className }: ApprovalQueueProps) {
  const text = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  /* What was just answered stays for a moment, to be seen. */
  const [last, setLast] = useState<{ item: Approval; yes: boolean } | null>(null);
  const open = items.find((item) => item.id === picked) ?? items[0];
  const answered = useRef(false);

  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), 2600);
    return () => clearTimeout(timer);
  }, [last]);

  /* The next one has the keyboard, but only if you were in the queue. */
  const id = open?.id;
  useEffect(() => {
    if (!answered.current) return;
    answered.current = false;
    root.current?.querySelector<HTMLElement>('[data-open] .pkm-queue-row')?.focus({ preventScroll: true });
  }, [id]);

  const answer = (item: Approval, yes: boolean) => {
    answered.current = !!root.current?.contains(document.activeElement);
    setPicked(null);
    setLast({ item, yes });
    onAnswer(item.id, yes);
  };

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-queue', className)}
      onKeyDown={(event) => {
        const key = event.key.toLowerCase();
        const typing = (event.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
        if (!open || typing || event.metaKey || event.ctrlKey || event.altKey) return;
        if (key === 'y' || key === 'n') {
          event.preventDefault();
          answer(open, key === 'y');
        }
      }}
    >
      <p className="pkm-sr" role="status">
        {last && `${last.yes ? text.yes : text.no}: ${last.item.question} `}
        {items.length ? say(text.count, { n: items.length }) : text.none}
      </p>
      <Fold open={!!last}>
        <p className="pkm-queue-said" aria-hidden="true">
          <Ink shape={last?.yes === false ? 'cross' : 'check'} size={18} weight={1.7} />
          <b>{last?.yes === false ? text.no : text.yes}</b>
          <span>{last?.item.question}</span>
        </p>
      </Fold>
      {items.length ? (
        <ul role="list">
          {items.map((item) => {
            const isOpen = item === open;
            return (
              <li key={item.id} data-open={isOpen || undefined}>
                <button
                  type="button"
                  className="pkm-queue-row"
                  aria-expanded={isOpen}
                  onClick={() => setPicked(item.id)}
                >
                  <i aria-hidden="true" />
                  <b>{item.question}</b>
                  <small>
                    {item.from}, {item.when}
                  </small>
                </button>
                <Fold open={isOpen}>
                  <div className="pkm-queue-in" data-two={item.children ? '' : undefined}>
                    {item.children && <div className="pkm-queue-what">{item.children}</div>}
                    <AskCard
                      quiet
                      question={item.question}
                      facts={item.facts}
                      why={item.why}
                      yes={item.yes}
                      no={item.no}
                      onAnswer={(yes) => answer(item, yes)}
                    />
                  </div>
                </Fold>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="pkm-queue-none">
          <Ink shape="check" size={40} weight={2} />
          <p>{text.none}</p>
          <small>{text.rest}</small>
        </div>
      )}
      {items.length > 0 && <small className="pkm-queue-keys">{text.keys}</small>}
    </div>
  );
}
