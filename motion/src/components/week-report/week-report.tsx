import { useState } from 'react';
import { cx } from '../../foundation/base';
import { Figures } from '../../foundation/numeral';
import { Written } from '../../foundation/written';
import './week-report.css';

export type ReportDay = {
  /** Under its bar: Mon */
  label: string;
  /** Above the numbers: Monday */
  name: string;
  alone: number;
  shared: number;
  /** Seconds until the first reply, the one in the middle. */
  reply: number;
};

const WORDS = {
  week: 'This week',
  solved: 'Solved',
  alone: 'By {agent} alone',
  shared: 'With your approval',
  reply: 'First reply',
  seconds: 'seconds',
};

export type WeekReportProps = {
  agent: string;
  days: ReportDay[];
  /** Seconds until the first reply, the one in the middle of the whole week. It can’t be counted from the days. */
  reply: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** A week of work in bars. Point at a day, and the numbers are those of that day. */
export function WeekReport({ agent, days, reply, words, className }: WeekReportProps) {
  const text = { ...WORDS, ...words };
  const [over, setOver] = useState<number | null>(null);
  const [kept, setKept] = useState<number | null>(null);
  const at = over ?? kept;
  const day = at === null ? null : days[at];
  const most = Math.max(...days.map((one) => one.alone + one.shared));
  const add = (what: 'alone' | 'shared') => days.reduce((sum, one) => sum + one[what], 0);
  const alone = day ? day.alone : add('alone');
  const shared = day ? day.shared : add('shared');
  const by = text.alone.replace('{agent}', agent);

  const numbers = [
    { label: text.solved, value: alone + shared },
    { label: by, value: alone, kind: 'alone' },
    { label: text.shared, value: shared, kind: 'shared' },
    { label: text.reply, value: day ? day.reply : reply, unit: text.seconds },
  ];

  return (
    <div className={cx('pkm-base pkm-week', className)}>
      <p className="pkm-week-when">
        <span className="pkm-sr">{day ? day.name : text.week}</span>
        <Written text={day ? day.name : text.week} />
      </p>
      <dl>
        {numbers.map((one) => (
          <div key={one.label}>
            <dt data-kind={one.kind}>{one.label}</dt>
            <dd>
              <span className="pkm-sr">
                {one.value} {one.unit}
              </span>
              <Figures value={one.value} size={36} weight={2.6} />
              {one.unit && <small aria-hidden="true">{one.unit}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="pkm-week-bars" onPointerLeave={() => setOver(null)}>
        {days.map((one, index) => (
          <button
            key={one.label}
            type="button"
            aria-pressed={kept === index}
            aria-label={`${one.name}: ${one.alone + one.shared} ${text.solved}, ${one.alone} ${by}, ${one.shared} ${text.shared}, ${text.reply} ${one.reply} ${text.seconds}`}
            data-dim={(at !== null && at !== index) || undefined}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(index)}
            onClick={() => setKept(kept === index ? null : index)}
          >
            <span>
              <i data-kind="shared" style={{ height: `${(one.shared / most) * 100}%` }} />
              <i data-kind="alone" style={{ height: `${(one.alone / most) * 100}%` }} />
            </span>
            {one.label}
          </button>
        ))}
      </div>
    </div>
  );
}
