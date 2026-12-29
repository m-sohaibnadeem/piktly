import { useState } from 'react';
import { cx, say } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { InvoiceSheet } from '../invoice-sheet/invoice-sheet';
import './bill-list.css';

export type Bill = {
  number: string;
  date: string;
  total: string;
  state: string;
  /** Somebody has to do something about it. */
  open?: boolean;
  due: string;
  lines: { text: string; amount: string }[];
  /** The file of it. */
  href?: string;
};

const WORDS = { see: 'Invoice {n} of {date}', file: 'Save as PDF' };

export type BillListProps = {
  label: string;
  /** The newest first. */
  bills: Bill[];
  /** Who sends them, and who gets them. */
  from: string;
  to: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Everything that was paid. Press one, and the invoice itself lies there. */
export function BillList({ label, bills, from, to, words, className }: BillListProps) {
  const text = { ...WORDS, ...words };
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ul role="list" aria-label={label} className={cx('pkm-base pkm-bill', className)}>
      {bills.map((bill) => {
        const { number, date, total, state, href } = bill;
        const here = open === number;
        return (
          <li key={number} data-open={here || undefined} data-turn={bill.open || undefined}>
            <button
              type="button"
              aria-expanded={here}
              aria-label={`${say(text.see, { n: number, date })}, ${total}, ${state}`}
              onClick={() => setOpen(here ? null : number)}
            >
              <b>{date}</b>
              <span>{state}</span>
              <strong>{total}</strong>
              <Ink shape={here ? 'up' : 'down'} size={16} weight={1.5} />
            </button>
            <Fold open={here}>
              <div className="pkm-bill-sheet">
                <InvoiceSheet
                  from={from}
                  number={number}
                  to={to}
                  due={bill.due}
                  lines={bill.lines}
                  total={total}
                  state={state}
                />
                {href && (
                  <a className="pkm-pill" data-small href={safeLink(href)}>
                    {text.file}
                  </a>
                )}
              </div>
            </Fold>
          </li>
        );
      })}
    </ul>
  );
}
