import { useMemo } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useValue } from '../../foundation/base';
import { glide } from '../../foundation/springs';
import './schedule-picker.css';

export type Schedule = {
  every: 'hour' | 'day' | 'weekday' | 'week' | 'month';
  /** From 0 to 23. */
  hour: number;
  /** From 0, Monday, to 6. */
  day: number;
  /** Of the month, from 1 to 28. */
  date: number;
};

const WORDS = {
  runs: 'It runs',
  hour: 'every hour',
  day: 'every day',
  weekday: 'every weekday',
  week: 'every',
  month: 'every month on the',
  at: 'at',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  often: 'How often',
  whichDay: 'Which day',
  whichDate: 'Which day of the month',
  time: 'At what time',
  oneWeek: 'once a week',
  oneMonth: 'once a month',
};

/** English endings. Change them for another language. */
const nth = (n: number) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd', 21: 'st', 22: 'nd', 23: 'rd' }[n] ?? 'th'}`;
const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export type SchedulePickerProps = {
  value?: Schedule;
  defaultValue?: Schedule;
  onChange?: (value: Schedule) => void;
  label: string;
  /** The place whose time it is. */
  zone?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** A word in the sentence that is a list to choose from. */
function Word<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <span className="pkm-when-word">
      <span aria-hidden="true">{options.find(([one]) => one === value)?.[1]}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(options.find(([one]) => String(one) === event.target.value)![0])}
      >
        {options.map(([one, name]) => (
          <option key={one} value={one}>
            {name}
          </option>
        ))}
      </select>
    </span>
  );
}

/** When something runs, as a sentence whose words can be changed. Under it is the week, with every run in it. */
export function SchedulePicker({
  value: given,
  defaultValue = { every: 'weekday', hour: 9, day: 0, date: 1 },
  onChange,
  label,
  zone,
  words,
  className,
}: SchedulePickerProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const [value, setValue] = useValue(given, defaultValue, onChange);
  const { every, hour, day, date } = value;
  const set = (change: Partial<Schedule>) => setValue({ ...value, ...change });
  const month = every === 'month';

  /* Each run has a day and an hour. The same dots move when the plan changes. */
  const runs = useMemo(() => {
    if (every === 'month') return [{ x: (date - 0.5) / 31, y: hour / 24 }];
    if (every === 'week') return [{ x: (day + 0.5) / 7, y: hour / 24 }];
    const days = every === 'weekday' ? 5 : 7;
    const hours = every === 'hour' ? Array.from({ length: 24 }, (_, i) => i) : [hour];
    return hours.flatMap((one) =>
      Array.from({ length: days }, (_, i) => ({ x: (i + 0.5) / 7, y: one / 24 })),
    );
  }, [every, hour, day, date]);

  const marks = month
    ? [1, 8, 15, 22, 29].map((n) => ({ key: nth(n), at: (n - 0.5) / 31 }))
    : text.days.map((name, i) => ({ key: name, at: (i + 0.5) / 7 }));

  return (
    <div className={cx('pkm-base pkm-when', className)} role="group" aria-label={label}>
      <p>
        {text.runs}{' '}
        <Word
          label={text.often}
          value={every}
          onChange={(next) => set({ every: next })}
          options={[
            ['hour', text.hour],
            ['day', text.day],
            ['weekday', text.weekday],
            ['week', every === 'week' ? text.week : text.oneWeek],
            ['month', every === 'month' ? text.month : text.oneMonth],
          ]}
        />
        {every === 'week' && (
          <>
            {' '}
            <Word
              label={text.whichDay}
              value={day}
              onChange={(next) => set({ day: next })}
              options={text.days.map((name, i) => [i, name])}
            />
          </>
        )}
        {month && (
          <>
            {' '}
            <Word
              label={text.whichDate}
              value={date}
              onChange={(next) => set({ date: next })}
              options={Array.from({ length: 28 }, (_, i) => [i + 1, nth(i + 1)])}
            />
          </>
        )}
        {every !== 'hour' && (
          <>
            {' '}
            {text.at}{' '}
            <Word
              label={text.time}
              value={hour}
              onChange={(next) => set({ hour: next })}
              options={Array.from({ length: 24 }, (_, i) => [i, clock(i)])}
            />
          </>
        )}
        {zone && <small> {zone}</small>}
      </p>
      <div className="pkm-when-week" aria-hidden="true">
        {[0, 6, 12, 18].map((one) => (
          <i key={one} style={{ top: `${(one / 24) * 100}%` }}>
            {clock(one)}
          </i>
        ))}
        <div>
          {runs.map((run, index) => (
            <motion.b
              key={index}
              initial={false}
              animate={{ left: `${run.x * 100}%`, top: `${run.y * 100}%` }}
              transition={calm ? { duration: 0 } : { ...glide, delay: runs.length < 8 ? index * 0.02 : 0 }}
            />
          ))}
        </div>
        <span key={String(month)}>
          {marks.map((mark) => (
            <em key={mark.key} style={{ left: `${mark.at * 100}%` }}>
              {month ? mark.key : mark.key.slice(0, 3)}
            </em>
          ))}
        </span>
      </div>
    </div>
  );
}
