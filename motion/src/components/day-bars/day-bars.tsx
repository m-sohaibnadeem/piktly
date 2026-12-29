import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { clamp, cx, useSeen } from '../../foundation/base';
import './day-bars.css';

export type BarRun = {
  id: string;
  /** Minutes since midnight. */
  at: number;
  state: 'done' | 'ask' | 'fail';
};

const WORDS = {
  label: 'Runs of a day',
  runs: '{n} runs',
  one: '1 run',
  ask: '{n} waits for you',
  fail: '{n} stopped',
};

export type DayBarsProps = {
  runs: BarRun[];
  /** From when to when, in hours. */
  from?: number;
  to?: number;
  /** Minutes in one bar. */
  every?: number;
  /** Under it: the last ones, for example. */
  children?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** How much ran in a day, as bars of small marks. What waits and what stopped has a colour. Move over it to read it. */
export function DayBars({ runs, from = 8, to = 18, every = 15, children, words, className }: DayBarsProps) {
  const text = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.4);
  const bars = useMemo(() => {
    const out = Array.from({ length: ((to - from) * 60) / every }, (_, i) => ({
      at: from * 60 + i * every,
      runs: [] as BarRun[],
    }));
    for (const run of runs)
      out[clamp(Math.floor((run.at - from * 60) / every), 0, out.length - 1)].runs.push(run);
    /* What needs somebody stands on top, where it is seen. */
    for (const bar of out) bar.runs.sort((a, b) => Number(a.state !== 'done') - Number(b.state !== 'done'));
    return out;
  }, [runs, from, to, every]);
  const rest = Math.max(
    0,
    bars.findIndex((bar) => bar.runs.some((run) => run.state === 'ask')),
  );
  const [own, setOwn] = useState<number | null>(null);
  const at = own ?? rest;
  const { [at]: bar } = bars;
  const count = (state: BarRun['state']) => bar.runs.filter((run) => run.state === state).length;
  const says = [
    bar.runs.length === 1 ? text.one : text.runs.replace('{n}', String(bar.runs.length)),
    count('ask') && text.ask.replace('{n}', String(count('ask'))),
    count('fail') && text.fail.replace('{n}', String(count('fail'))),
  ]
    .filter(Boolean)
    .join(', ');

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const part = (event.clientX - box.left) / box.width;
    setOwn(clamp(Math.floor((rtl ? 1 - part : part) * bars.length), 0, bars.length - 1));
  };
  const key = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[event.key];
    if (step === undefined && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    setOwn(step ? clamp(at + step, 0, bars.length - 1) : event.key === 'Home' ? 0 : bars.length - 1);
  };

  return (
    <div ref={root} className={cx('pkm-base pkm-dbars', className)} data-seen={seen || undefined}>
      <div
        className="pkm-dbars-plot"
        role="slider"
        tabIndex={0}
        aria-label={text.label}
        aria-valuemin={0}
        aria-valuemax={bars.length - 1}
        aria-valuenow={at}
        aria-valuetext={`${clock(bar.at)}: ${says}`}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => setOwn(null)}
        onKeyDown={key}
        onBlur={() => setOwn(null)}
      >
        <p
          className="pkm-dbars-says"
          aria-hidden="true"
          style={{ '--_at': (at + 0.5) / bars.length } as React.CSSProperties}
        >
          <span>
            <b>{clock(bar.at)}</b> {says}
          </span>
        </p>
        <div className="pkm-dbars-bars" aria-hidden="true">
          {bars.map((one, i) => (
            <span key={one.at} data-on={i === at || undefined} style={{ '--_i': i } as React.CSSProperties}>
              {one.runs.map((run) => (
                <i key={run.id} data-state={run.state} />
              ))}
            </span>
          ))}
        </div>
      </div>
      <div className="pkm-dbars-hours" aria-hidden="true">
        {Array.from({ length: (to - from) / 2 + 1 }, (_, i) => (
          <span key={i} style={{ '--_x': (i * 2) / (to - from) } as React.CSSProperties}>
            {String(from + i * 2).padStart(2, '0')}:00
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
