import { useId, useState, type ReactNode } from 'react';
import { cx, isPromise } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import './ask-card.css';

export type AskFact = { label: string; value: ReactNode };

export type AskCardProps = {
  /** What it wants to do, as a question. */
  question: string;
  /** What you need to know to say yes. */
  facts?: AskFact[];
  /** Why it asks. */
  why?: ReactNode;
  yes?: string;
  no?: string;
  /** Return a promise, and the button waits for it. */
  onAnswer: (yes: boolean) => unknown;
  /** The title is somewhere else already. It is still read out. */
  quiet?: boolean;
  className?: string;
};

/** A question from an agent before it does something: what, how much, to whom, and why it asks. */
export function AskCard({
  question,
  facts = [],
  why,
  yes = 'Yes, go on',
  no = 'No',
  onAnswer,
  quiet,
  className,
}: AskCardProps) {
  const id = useId();
  const [said, setSaid] = useState<boolean | null>(null);

  const answer = async (value: boolean) => {
    if (said !== null) return;
    setSaid(value);
    try {
      const result = onAnswer(value);
      if (isPromise(result)) await result;
    } catch {
      setSaid(null);
    }
  };

  return (
    <div role="group" aria-labelledby={id} className={cx('pkm-base pkm-askc', className)}>
      <p id={id} className={quiet ? 'pkm-sr' : 'pkm-askc-q'}>
        {question}
      </p>
      {facts.length > 0 && (
        <dl>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {why && <p className="pkm-askc-why">{why}</p>}
      <div className="pkm-askc-do">
        <button
          type="button"
          className="pkm-pill"
          data-small
          data-turn
          disabled={said === false}
          onClick={() => answer(true)}
        >
          {said === true && <Ink shape="check" size={16} weight={1.7} />}
          {yes}
        </button>
        <button
          type="button"
          className="pkm-pill"
          data-small
          disabled={said === true}
          onClick={() => answer(false)}
        >
          {said === false && <Ink shape="cross" size={16} weight={1.7} />}
          {no}
        </button>
      </div>
    </div>
  );
}
