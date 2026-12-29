import { useId, useState } from 'react';
import { cx, without } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { ReceiptButton } from '../receipt-button/receipt-button';
import './page-gaps.css';

export type Gap = {
  id: string;
  question: string;
  /** How many people asked it. */
  people: number;
  /** What the agent would write. */
  draft: string;
};

const WORDS = {
  waiting: 'people without an answer',
  people: 'people',
  add: 'Add to the help pages',
  added: 'Added',
  undo: 'Undo',
  none: 'Every question has a page',
};

export type PageGapsProps = {
  gaps: Gap[];
  onAdd?: (gap: Gap) => void;
  onUndo?: (gap: Gap) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** What people ask that your pages don’t say, the most asked first, with a draft for each. */
export function PageGaps({ gaps, onAdd, onUndo, words, className }: PageGapsProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const [open, setOpen] = useState(gaps[0]?.id);
  const [added, setAdded] = useState<Record<string, true>>({});
  const left = gaps.reduce((sum, gap) => sum + (added[gap.id] ? 0 : gap.people), 0);

  return (
    <div className={cx('pkm-base pkm-gaps', className)}>
      <p className="pkm-gaps-left" role="status">
        <Figures value={left} size={36} weight={2.6} />
        <span className="pkm-sr">{left}</span>
        <span>{left ? text.waiting : text.none}</span>
      </p>
      <ul role="list">
        {gaps.map((gap) => {
          const done = added[gap.id];
          return (
            <li key={gap.id} data-done={done}>
              <button
                type="button"
                aria-expanded={open === gap.id}
                aria-controls={id + gap.id}
                onClick={() => setOpen(gap.id)}
              >
                <Ink shape={done ? 'check' : 'ask'} size={18} weight={1.6} still />
                <span>{gap.question}</span>
                <small>
                  {gap.people} {text.people}
                </small>
              </button>
              <Fold open={open === gap.id} id={id + gap.id}>
                <div className="pkm-gaps-draft">
                  <p>{gap.draft}</p>
                  <div>
                    <ReceiptButton
                      strong
                      label={done ? text.added : text.add}
                      shape={done ? 'check' : null}
                      over={done ? 'good' : undefined}
                      onPress={() => {
                        setAdded({ ...added, [gap.id]: true });
                        onAdd?.(gap);
                      }}
                    />
                    {done && (
                      <button
                        type="button"
                        className="pkm-pill"
                        onClick={() => {
                          setAdded(without(added, gap.id));
                          onUndo?.(gap);
                        }}
                      >
                        {text.undo}
                      </button>
                    )}
                  </div>
                </div>
              </Fold>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
