import { useId, useRef, useState, type ReactNode } from 'react';
import { cx, say, useSeen } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink, type InkShape } from '../../foundation/ink';
import { scaleOf, timeText } from './scale';
import './run-timeline.css';

export { timeText } from './scale';

export type RunState = 'idle' | 'run' | 'ask' | 'done' | 'fail' | 'skip';

export type RunStep = {
  id: string;
  title: string;
  mark?: ReactNode;
  state: RunState;
  /** Milliseconds since the run began. Without an end, it is still going on. */
  start?: number;
  end?: number;
  cost?: number;
  /** It waited for a person. */
  wait?: boolean;
  /** What came of it, in one line. */
  said?: ReactNode;
  /** Everything about it. It opens in its place. */
  more?: ReactNode;
};

const SHAPE: Record<RunState, InkShape | null> = {
  idle: null,
  run: 'loop',
  ask: 'ask',
  done: 'check',
  fail: 'cross',
  skip: 'rest',
};

const WORDS = {
  work: '{time} of work',
  wait: '{time} waiting for people',
  cost: '{cost} in all',
  waits: 'waited {time}',
  now: 'waits now',
  run: 'at work',
  ask: 'waits for you',
  done: 'done',
  fail: 'went wrong',
  skip: 'not needed',
};

export type RunTimelineProps = {
  steps: RunStep[];
  label: string;
  /** Milliseconds since it began, while it runs. */
  now?: number;
  /** How a cost is written. */
  money?: (cost: number) => string;
  /** Open at first. */
  defaultOpen?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const dollars = (cost: number) => `$${cost.toFixed(cost < 1 ? 3 : 2)}`;

/** One run, step by step: when each began, how long it took, what it cost, and where it waited for somebody. */
export function RunTimeline({
  steps,
  label,
  now,
  money = dollars,
  defaultOpen,
  words,
  className,
}: RunTimelineProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.2);
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  /* A question opens by itself when it comes. */
  const asks = steps.find((step) => step.state === 'ask')?.id;
  const [asked, setAsked] = useState(asks);
  if (asks !== asked) {
    setAsked(asks);
    if (asks) setOpen(asks);
  }

  const begun = steps.filter((step) => step.start !== undefined);
  const total = Math.max(now ?? 0, ...begun.map((step) => step.end ?? step.start!), 1);
  const spans = begun.map((step) => ({ start: step.start!, end: step.end ?? total, wait: step.wait }));
  const scale = scaleOf(spans, total);
  const sum = (wait: boolean) =>
    spans.reduce((all, one) => all + (!!one.wait === wait ? one.end - one.start : 0), 0);
  const cost = steps.reduce((all, step) => all + (step.cost ?? 0), 0);

  return (
    <div ref={root} className={cx('pkm-base pkm-run', className)} data-seen={seen || undefined}>
      <p className="pkm-run-sum">
        <span>{say(text.work, { time: timeText(sum(false)) })}</span>
        {sum(true) > 0 && <span>{say(text.wait, { time: timeText(sum(true)) })}</span>}
        {cost > 0 && <span>{say(text.cost, { cost: money(cost) })}</span>}
      </p>
      <ol role="list" aria-label={label}>
        {steps.map((step, index) => {
          const { start } = step;
          const end = step.end ?? total;
          const from = start === undefined ? 0 : scale.at(start);
          const to = start === undefined ? 0 : scale.at(end);
          const time = start === undefined ? '' : timeText(end - start);
          const more = step.more ?? step.said;
          const isOpen = open === step.id && !!more;

          const row = (
            <>
              <span className="pkm-run-state">
                <Ink shape={SHAPE[step.state]} size={18} weight={1.6} />
                <span className="pkm-sr">{step.state !== 'idle' && `${text[step.state]}: `}</span>
              </span>
              <span className="pkm-run-title">
                {step.mark && <span aria-hidden="true">{step.mark}</span>}
                <span>{step.title}</span>
              </span>
              <span className="pkm-run-lane" aria-hidden="true">
                {start !== undefined && (
                  <span
                    className="pkm-run-bar"
                    data-wait={step.wait || undefined}
                    data-near-end={from > 0.55 || undefined}
                    style={
                      {
                        '--_a': `${from * 100}%`,
                        '--_b': `${(to - from) * 100}%`,
                        '--_i': index,
                      } as React.CSSProperties
                    }
                  >
                    {step.wait && scale.folded(start) && <i />}
                  </span>
                )}
              </span>
              <span className="pkm-run-time">
                {step.wait && start !== undefined
                  ? step.end === undefined
                    ? text.now
                    : say(text.waits, { time })
                  : time}
              </span>
              <span className="pkm-run-cost">{step.cost ? money(step.cost) : ''}</span>
            </>
          );

          return (
            <li key={step.id} data-state={step.state} data-open={isOpen || undefined}>
              {more ? (
                <button
                  type="button"
                  className="pkm-run-row"
                  aria-expanded={isOpen}
                  aria-controls={`${id}-${step.id}`}
                  onClick={() => setOpen(isOpen ? null : step.id)}
                >
                  {row}
                </button>
              ) : (
                <div className="pkm-run-row">{row}</div>
              )}
              {more && (
                <Fold open={isOpen} id={`${id}-${step.id}`}>
                  <div className="pkm-run-more">{more}</div>
                </Fold>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
