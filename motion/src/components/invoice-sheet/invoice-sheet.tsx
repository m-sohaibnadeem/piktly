import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './invoice-sheet.css';

export type InvoiceSheetProps = {
  from: ReactNode;
  number: string;
  to: string;
  due: string;
  lines: { text: string; amount: string }[];
  total: string;
  /** What has become of it, like “Sent”. */
  state?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = { invoice: 'Invoice', to: 'To', due: 'Due', total: 'Total' };

/** An invoice as it is sent: from whom, for what, and how much. */
export function InvoiceSheet({
  from,
  number,
  to,
  due,
  lines,
  total,
  state,
  words,
  className,
}: InvoiceSheetProps) {
  const text = { ...WORDS, ...words };

  return (
    <div className={cx('pkm-base pkm-inv', className)}>
      <div className="pkm-inv-top">
        <b>{from}</b>
        <span className="pkm-inv-state" data-on={state ? '' : undefined}>
          {state}
        </span>
      </div>
      <p className="pkm-inv-no">
        {text.invoice} {number}
      </p>
      <p className="pkm-inv-total">{total}</p>
      <dl>
        <div>
          <dt>{text.to}</dt>
          <dd>{to}</dd>
        </div>
        <div>
          <dt>{text.due}</dt>
          <dd>{due}</dd>
        </div>
      </dl>
      <ul role="list">
        {lines.map((line) => (
          <li key={line.text}>
            <span>{line.text}</span>
            <span>{line.amount}</span>
          </li>
        ))}
        <li>
          <b>{text.total}</b>
          <b>{total}</b>
        </li>
      </ul>
    </div>
  );
}
