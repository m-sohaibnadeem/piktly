import { useId, useState } from 'react';
import { cx } from '../../foundation/base';
import { Figures } from '../../foundation/numeral';
import { PaperPile } from '../paper-pile/paper-pile';
import type { ReportDay } from '../week-report/week-report';
import './week-stacks.css';

const WORDS = {
  week: 'This week',
  solved: 'Solved',
  alone: 'By {agent} alone',
  shared: 'With your approval',
  reply: 'First reply',
  unit: 'seconds',
};

export type WeekStacksProps = {
  agent: string;
  days: ReportDay[];
  /** The first reply over the whole week, in seconds. */
  reply: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * A week as piles of paper, with one sheet for every conversation. The coloured ones on top are those that you were asked about:
 * choose a day, and they are lifted off.
 */
export function WeekStacks({ agent, days, reply, words, className }: WeekStacksProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const [held, setHeld] = useState<number>();
  const [over, setOver] = useState<number>();
  const now = over ?? held;
  const day = now === undefined ? undefined : days[now];
  const sum = (key: 'alone' | 'shared') => days.reduce((all, one) => all + one[key], 0);
  const alone = day ? day.alone : sum('alone');
  const shared = day ? day.shared : sum('shared');
  const most = Math.max(...days.map((one) => one.alone + one.shared));

  const facts: [string, number, string?, string?][] = [
    [text.solved, alone + shared],
    [text.alone.replace('{agent}', agent), alone, undefined, 'alone'],
    [text.shared, shared, undefined, 'shared'],
    [text.reply, day ? day.reply : reply, text.unit],
  ];

  return (
    <div className={cx('pkm-base pkm-piles', className)}>
      <div className="pkm-piles-facts">
        <p id={id}>{day?.name ?? text.week}</p>
        <dl role="status">
          {facts.map(([label, value, unit, kind]) => (
            <div key={label}>
              <dt data-kind={kind}>{label}</dt>
              <dd>
                <span className="pkm-sr">{value}</span>
                <Figures value={value} size={36} weight={2.8} />
                {unit && <small>{unit}</small>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="pkm-piles-week" onPointerLeave={() => setOver(undefined)}>
        {days.map((one, index) => (
          <button
            key={one.label}
            type="button"
            aria-pressed={held === index}
            aria-label={`${one.name}: ${one.alone + one.shared} ${text.solved}, ${one.shared} ${text.shared}`}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(index)}
            onClick={() => setHeld(held === index ? undefined : index)}
          >
            <PaperPile
              count={one.alone}
              marked={one.shared}
              room={most}
              seed={index}
              lifted={now === index}
              size="100%"
            />
            <span aria-hidden="true">{one.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
