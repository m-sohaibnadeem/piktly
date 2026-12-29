import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx, useSeen, useServed, useSize } from '../../foundation/base';
import { OneLine, type Picture } from '../../components/one-line/one-line';
import { SectionTitle } from '../../components/section-title/section-title';
import './how-it-works.css';

export type HowStep = {
  title: string;
  text?: ReactNode;
  /** What is drawn for it. */
  picture: Picture;
};

export type HowItWorksProps = {
  title: string;
  text?: ReactNode;
  heading?: 2 | 3;
  /** Three are best, two or four are fine. */
  steps: HowStep[];
  /** A link or a button that the line runs into. It fills with ink when the pen gets there. */
  children?: ReactNode;
  /** The pen goes on by itself, at the pace of somebody who reads, until it is touched. */
  plays?: boolean;
  className?: string;
};

/** How long the pen waits after a picture, in milliseconds. */
const REST = 2300;

/**
 * How it works, in one line. The pen draws a picture for the first step, goes on to the next without being
 * lifted, and runs into the button at the end.
 */
export function HowItWorks({
  title,
  text,
  heading = 2,
  steps,
  children,
  plays = true,
  className,
}: HowItWorksProps) {
  const row = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const seen = useSeen(row, 0.5);
  const served = useServed();
  const n = steps.length;
  const { h } = useSize(line);

  /** Where the pen should be, and where it is. */
  const [to, setTo] = useState(served ? n : 0);
  const [at, setAt] = useState(served ? n : 0);
  const [own, setOwn] = useState(false);
  const goal = seen && !own && !served ? Math.max(1, to) : to;
  const there = Math.floor(at + 0.004);

  useEffect(() => {
    if (!plays || own || served || !seen || there < goal || goal >= n) return;
    const timer = setTimeout(() => setTo(goal + 1), REST);
    return () => clearTimeout(timer);
  }, [plays, own, served, seen, there, goal, n]);

  const go = (next: number) => {
    setOwn(true);
    setTo(next);
  };

  return (
    <div className={cx('pkm-base pkm-how', className)}>
      <SectionTitle title={title} text={text} heading={heading} />
      <div ref={row} style={{ '--n': n, '--_ground': `${h * 0.16}px` } as React.CSSProperties}>
        <div
          className="pkm-how-line"
          data-alone={!children || undefined}
          data-in={(children && at > n - 0.01) || undefined}
        >
          <div>
            <div ref={line}>
              <OneLine
                pictures={steps.map((step) => step.picture)}
                labels={steps.map((step) => step.title)}
                at={goal}
                onAt={setAt}
                onPull={go}
              />
            </div>
          </div>
          {children && <div className="pkm-how-end">{children}</div>}
        </div>
        <ol className="pkm-how-steps">
          {steps.map((step, i) => (
            <li
              key={i}
              data-drawn={there > i || undefined}
              data-now={(Math.min(n - 1, Math.max(0, Math.ceil(at - 0.01) - 1)) === i && at > 0) || undefined}
            >
              <button type="button" onClick={() => go(i + 1)}>
                <strong>
                  <span>{step.title}</span>
                </strong>
                {step.text && <span>{step.text}</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
