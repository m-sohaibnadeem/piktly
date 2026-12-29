import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Ink, type InkShape } from '../../foundation/ink';
import './stopped-run.css';

export type StoppedStep = {
  id: string;
  title: string;
  /** `done` went well, `fail` is where it stopped, `run` is being tried again, and `ask` waits for whoever is reading. */
  state: 'done' | 'fail' | 'run' | 'ask';
  text?: ReactNode;
  /** What can be done about it. */
  children?: ReactNode;
};

const SIGN: Record<StoppedStep['state'], InkShape> = {
  done: 'check',
  fail: 'cross',
  run: 'wave',
  ask: 'ask',
};
const WORDS = { done: 'Done', fail: 'It stopped here', run: 'It is being tried again', ask: 'Your turn' };

export type StoppedRunProps = {
  title: string;
  label: string;
  steps: StoppedStep[];
  heading?: 1 | 2;
  /** Said to those who can’t see the signs. */
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Something did not work, such as a page that is not there. It is told as what it is: what was done, where it stopped, and what you can do now. */
export function StoppedRun({ title, label, steps, heading = 1, words, className }: StoppedRunProps) {
  const Title = `h${heading}` as 'h1';
  const text = { ...WORDS, ...words };

  return (
    <div className={cx('pkm-base pkm-halt', className)}>
      <Title>{title}</Title>
      <ol aria-label={label}>
        {steps.map((step) => (
          <li key={step.id} data-state={step.state}>
            <span>
              <Ink shape={SIGN[step.state]} size={20} weight={1.7} />
              <span className="pkm-sr">{text[step.state]}</span>
            </span>
            <div>
              <b>{step.title}</b>
              {step.text && <p>{step.text}</p>}
              {step.children}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
