import { useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, useCalm, useChange, useSize } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import {
  addMonths,
  colOf,
  dateOf,
  dayAt,
  firstOf,
  monthOf,
  rowOf,
  say,
  weekStart as usual,
  type Day,
} from '../date-picker/days';
import './month-days.css';

const WORDS = {
  earlier: 'The month before',
  later: 'The next month',
  all: 'All days',
  wait: 'Looking for free days',
};

export type MonthDaysProps = {
  /** Any day of the month that is shown. */
  month: Day;
  onMonth: (month: Day) => void;
  /** The days that can be chosen. */
  free: ReadonlySet<Day>;
  value: Day | null;
  onChange: (day: Day) => void;
  /** Only the week of the chosen day is left. */
  folded?: boolean;
  /** "All days" was pressed. Without it there is no such button. */
  onUnfold?: () => void;
  /** The free days are still on their way. */
  wait?: boolean;
  /** The first and the last month that can be shown, as any day of them. */
  first?: Day;
  last?: Day;
  /** 0 is Sunday. Without it, what is usual for the `locale`. */
  weekStart?: number;
  locale?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const ROW = 46;
const LONG = { weekday: 'long', day: 'numeric', month: 'long' } as const;
const SHORT = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The days of a month, and the free ones are paper. Choose one, and the other weeks fold into its week. */
export function MonthDays({
  month,
  onMonth,
  free,
  value,
  onChange,
  folded: asked = false,
  onUnfold,
  wait,
  first = -Infinity,
  last = Infinity,
  weekStart,
  locale = 'en-US',
  words,
  className,
}: MonthDaysProps) {
  const labels = { ...WORDS, ...words };
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const { rtl, w } = useSize(root);
  const start = weekStart ?? usual(locale);
  const page = monthOf(month);
  const top = rowOf(firstOf(page), start);
  const here = value !== null && monthOf(value) === page;
  const folded = asked && here;
  const line = here ? rowOf(value, start) - top : 0;
  const how = calm ? { duration: 0 } : glide;

  /* Which way the pages go. */
  const [way, setWay] = useState(1);
  useChange(page, (before) => setWay(page > before ? 1 : -1));

  const turn = (by: number) => onMonth(firstOf(page + by));

  /* The button goes away: you are back on the day that you had. */
  const unfold = () => {
    onUnfold?.();
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-day="${value}"]`)?.focus());
  };

  /* The arrows go from one free day to the next, and over the end of the month. */
  const keys = (event: KeyboardEvent<HTMLButtonElement>, day: Day) => {
    const side = rtl ? -1 : 1;
    const step = { ArrowLeft: -side, ArrowRight: side, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      const to = addMonths(day, event.key === 'PageDown' ? 1 : -1);
      if (monthOf(to) < monthOf(first) || monthOf(to) > monthOf(last)) return;
      event.preventDefault();
      return onMonth(firstOf(monthOf(to)));
    }
    if (!step) return;
    event.preventDefault();
    for (
      let to = day + step, tries = 0;
      tries < 31;
      to += Math.abs(step) === 7 && tries < 5 ? step : Math.sign(step), tries++
    )
      if (free.has(to) && monthOf(to) === page) {
        root.current!.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
        return;
      }
  };

  return (
    <div ref={root} className={cx('pkm-base pkm-month', className)} data-folded={folded || undefined}>
      <div className="pkm-month-bar">
        <p aria-live="polite">
          <span className="pkm-sr">
            {folded ? say(value!, locale, LONG) : say(month, locale, { month: 'long', year: 'numeric' })}
          </span>
          <Written
            text={
              folded
                ? say(value!, locale, w > 400 ? LONG : SHORT)
                : say(month, locale, { month: 'long', year: 'numeric' })
            }
          />
        </p>
        {folded && !onUnfold ? null : folded ? (
          <button type="button" className="pkm-pill" data-small onClick={unfold}>
            {labels.all}
          </button>
        ) : (
          <>
            {wait && (
              <span className="pkm-month-wait" role="status">
                <Ink shape="loop" size={18} weight={1.7} />
                <span className="pkm-sr">{labels.wait}</span>
              </span>
            )}
            <button
              type="button"
              className="pkm-tap"
              aria-label={labels.earlier}
              disabled={page <= monthOf(first)}
              onClick={() => turn(-1)}
            >
              <Ink shape={rtl ? 'right' : 'left'} size={20} weight={1.7} />
            </button>
            <button
              type="button"
              className="pkm-tap"
              aria-label={labels.later}
              disabled={page >= monthOf(last)}
              onClick={() => turn(1)}
            >
              <Ink shape={rtl ? 'left' : 'right'} size={20} weight={1.7} />
            </button>
          </>
        )}
      </div>
      <div className="pkm-month-names" aria-hidden="true">
        {Array.from({ length: 7 }, (_, col) => (
          <span key={col}>{say(dayAt(0, col, start), locale, { weekday: 'short' })}</span>
        ))}
      </div>
      <motion.div
        className="pkm-month-view"
        initial={false}
        animate={{ height: folded ? ROW : ROW * 6 }}
        transition={how}
      >
        <AnimatePresence initial={false} custom={way * (rtl ? -1 : 1)}>
          <motion.div
            key={page}
            custom={way * (rtl ? -1 : 1)}
            variants={{
              from: (to: number) => ({ x: `${to * 100}%` }),
              here: { x: 0 },
              to: (to: number) => ({ x: `${to * -100}%` }),
            }}
            initial="from"
            animate="here"
            exit="to"
            transition={how}
          >
            {here && (
              <motion.i
                aria-hidden="true"
                className="pkm-month-here"
                initial={{ x: `${colOf(value, start) * (rtl ? -100 : 100)}%`, y: line * ROW, scale: 0.6 }}
                animate={{
                  x: `${colOf(value, start) * (rtl ? -100 : 100)}%`,
                  y: folded ? 0 : line * ROW,
                  scale: 1,
                }}
                transition={how}
              />
            )}
            {Array.from({ length: 6 }, (_, row) => {
              const away = folded && row !== line;
              return (
                <motion.div
                  key={row}
                  className="pkm-month-week"
                  inert={away}
                  initial={false}
                  animate={{ y: folded ? 0 : row * ROW, opacity: away ? 0 : 1 }}
                  transition={calm ? how : { ...glide, opacity: { duration: 0.16 } }}
                >
                  {Array.from({ length: 7 }, (_, col) => {
                    const day = dayAt(top + row, col, start);
                    if (monthOf(day) !== page) return <span key={col} />;
                    return free.has(day) ? (
                      <button
                        key={col}
                        type="button"
                        data-day={day}
                        aria-pressed={day === value}
                        aria-label={say(day, locale, LONG)}
                        onClick={() => onChange(day)}
                        onKeyDown={(event) => keys(event, day)}
                      >
                        {dateOf(day)}
                      </button>
                    ) : (
                      <span key={col}>{dateOf(day)}</span>
                    );
                  })}
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
