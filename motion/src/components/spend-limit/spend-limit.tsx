import { useId, useRef } from 'react';
import { clamp, cx, say, useSize, useValue } from '../../foundation/base';
import { NumberStepper } from '../number-stepper/number-stepper';
import './spend-limit.css';

const WORDS = {
  label: 'Limit for a month',
  chart: '{spent} spent on day {day} of {days}. The limit is {limit}.',
  under: 'At this pace it ends the month at {end}, {left} under your limit.',
  over: 'At this pace it reaches your limit on day {on}. Then it stops and asks you.',
  hit: 'The limit is reached. Nothing more runs until you say so.',
  now: 'Today, {spent}',
  day: 'Day {n}',
};

export type SpendLimitProps = {
  /** What was spent until the end of each day so far. */
  spent: number[];
  /** Days in this month. */
  days?: number;
  limit?: number;
  defaultLimit: number;
  onLimit?: (limit: number) => void;
  min?: number;
  /** The top of the picture, and the highest limit. */
  max: number;
  step?: number;
  sign?: '$' | '€' | '£';
  words?: Partial<typeof WORDS>;
  className?: string;
};

const TOP = 14;
const FOOT = 26;

/** What was spent this month, where it is going, and the line that it may not cross. Pull the line. */
export function SpendLimit({
  spent,
  days = 30,
  limit: given,
  defaultLimit,
  onLimit,
  min = 0,
  max,
  step = 10,
  sign = '$',
  words,
  className,
}: SpendLimitProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const { w, h, rtl } = useSize(plot);
  const [limit, setLimit] = useValue(given, defaultLimit, onLimit);

  const today = spent.length;
  const now = spent[today - 1] ?? 0;
  /* The pace of the last week says more than the pace of the whole month. */
  const back = Math.min(7, today - 1);
  const pace = back > 0 ? (now - spent[today - 1 - back]) / back : now;
  const end = now + pace * (days - today);
  const hit = now >= limit;
  const on = !hit && end > limit ? today + Math.ceil((limit - now) / pace) : null;

  const write = (n: number) => `${sign}${Math.round(n).toLocaleString('en-US')}`;
  const wide = Math.max(1, w);
  const high = Math.max(1, h - TOP - FOOT);
  const side = (x: number) => (rtl ? wide - x : x);
  const x = (day: number) => side((day / days) * wide);
  const y = (n: number) => TOP + high * (1 - clamp(n / max, 0, 1.02));
  const line = [[0, 0], ...spent.map((n, index) => [index + 1, n])]
    .map(([day, n], index) => `${index ? 'L' : 'M'}${x(day).toFixed(1)} ${y(n).toFixed(1)}`)
    .join('');
  const goes = Math.min(end, limit);
  const until = on ? today + (limit - now) / pace : days;

  const pull = (clientY: number) => {
    const box = plot.current!.getBoundingClientRect();
    const at = (1 - (clientY - box.top - TOP) / high) * max;
    setLimit(clamp(Math.round(at / step) * step, min, max));
  };

  const said = hit
    ? text.hit
    : on
      ? say(text.over, { on: Math.min(days, on) })
      : say(text.under, { end: write(end), left: write(limit - end) });

  return (
    <div className={cx('pkm-base pkm-spend', className)} data-over={!!on || hit || undefined}>
      <div className="pkm-spend-head">
        <span aria-hidden="true">{text.label}</span>
        <NumberStepper
          small
          hideLabel
          label={text.label}
          sign={sign}
          value={limit}
          onChange={setLimit}
          min={min}
          max={max}
          step={step}
        />
      </div>
      <div ref={plot} className="pkm-spend-plot">
        {w > 0 && (
          <>
            <svg width={w} height={h} role="img" aria-labelledby={`${id}-t`}>
              <title id={`${id}-t`}>
                {say(text.chart, { spent: write(now), day: today, days, limit: write(limit) })}
              </title>
              <path className="pkm-spend-base" d={`M0 ${y(0)}H${w}`} />
              <path className="pkm-spend-under" d={`${line}V${y(0)}H${x(0)}Z`} />
              {!hit && (
                <path className="pkm-spend-next" d={`M${x(today)} ${y(now)}L${x(until)} ${y(goes)}`} />
              )}
              <path className="pkm-spend-line" d={line} />
              <circle className="pkm-spend-now" cx={x(today)} cy={y(now)} r="4.5" />
              {[1, 10, 20, days].map((day) => (
                <text
                  key={day}
                  x={x(day === 1 ? 0 : day)}
                  y={h - 4}
                  textAnchor={day === 1 ? 'start' : day === days ? 'end' : 'middle'}
                >
                  {say(text.day, { n: day })}
                </text>
              ))}
            </svg>
            <span
              className="pkm-spend-said"
              style={{ left: x(today), top: y(now) }}
              data-back={today > days * 0.55 || undefined}
              aria-hidden="true"
            >
              {say(text.now, { spent: write(now) })}
            </span>
            {on && (
              <i className="pkm-spend-stop" style={{ left: x(until), top: y(limit) }} aria-hidden="true" />
            )}
            <div
              className="pkm-spend-limit"
              style={{ top: y(limit) }}
              role="slider"
              tabIndex={0}
              aria-label={text.label}
              aria-orientation="vertical"
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={limit}
              aria-valuetext={`${write(limit)}. ${said}`}
              onPointerDown={(event) => {
                if (event.button) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                event.currentTarget.focus({ preventScroll: true });
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) pull(event.clientY);
              }}
              onKeyDown={(event) => {
                const by = {
                  ArrowUp: 1,
                  ArrowRight: 1,
                  ArrowDown: -1,
                  ArrowLeft: -1,
                  PageUp: 10,
                  PageDown: -10,
                }[event.key];
                if (!by) return;
                event.preventDefault();
                setLimit(clamp(limit + by * step, min, max));
              }}
            >
              <span aria-hidden="true">
                <svg viewBox="0 0 12 16" width="12" height="16">
                  <path d="M2.5 5L6 1.5L9.5 5M2.5 11L6 14.5L9.5 11" />
                </svg>
              </span>
            </div>
          </>
        )}
      </div>
      <p>{said}</p>
    </div>
  );
}
