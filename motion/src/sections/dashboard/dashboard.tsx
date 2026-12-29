import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clamp, cx, useSeen, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Figures } from '../../foundation/numeral';
import { snap } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { even, ticks } from '../../components/line-chart/curve';
import type { ChartRange } from '../../components/line-chart/line-chart';
import { NightSky } from '../../backgrounds/night-sky/night-sky';
import { Tabs } from '../../components/tabs/tabs';
import { createBoard, places, type Board } from './board';
import './dashboard.css';

const WORDS = {
  up: '{n} more than before',
  down: '{n} less than before',
  same: 'The same as before',
  numbers: 'Numbers',
  range: 'Time',
  now: 'Now',
  before: 'Before',
  table: 'Show the numbers',
  hide: 'Hide the numbers',
  when: 'When',
};

export type DashboardNumber = {
  id: string;
  label: string;
  /** For the first range. Leave it out, and it is added up from the points, as in all other ranges. */
  value?: number;
  /** What it was before. */
  before?: number;
  /** Not the sum of the points but their average, such as for a share or a time. */
  mean?: boolean;
  sign?: '$' | '€' | '£';
  decimals?: number;
  unit?: string;
  /** Less is better, such as for the time to answer. */
  less?: boolean;
  /** The same ranges for every number, with the same moments in them. */
  ranges: ChartRange[];
  format?: (n: number) => string;
  /** The axis starts here. "fit" starts near the lowest number. */
  from?: number | 'fit';
};

export type DashboardProps = {
  /** Without a full stop: that one is drawn, and the sky turns around it. */
  title?: string;
  text?: ReactNode;
  /** At the end of the first line: notifications, a menu. */
  end?: ReactNode;
  numbers: DashboardNumber[];
  defaultNumber?: string;
  /** Everything below, such as a table or your usage. */
  children?: ReactNode;
  /** The sky behind it. It turns with the time that you look at. */
  night?: boolean;
  /** The point comes out of this, instead of out of the title. */
  origin?: RefObject<HTMLElement | null>;
  /** How far the sky is turned, in degrees, if you draw it yourself. */
  onTurn?: (degrees: number) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** The number for a whole range. */
const whole = (dashboardNumber: DashboardNumber, index: number) => {
  const chartPoints = dashboardNumber.ranges[index]?.points ?? [];

  const f = (key: 'value' | 'before') =>
    chartPoints.length && chartPoints.every((chartPoint) => chartPoint[key] !== undefined)
      ? chartPoints.reduce((sum, chartPoint) => sum + chartPoint[key]!, 0) /
        (dashboardNumber.mean ? chartPoints.length : 1)
      : undefined;

  return index === 0 && dashboardNumber.value !== undefined
    ? { value: dashboardNumber.value, before: dashboardNumber.before }
    : { value: f('value') ?? 0, before: f('before') };
};

const change = (a: number, b?: number) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : 0);
const plain = (count: number) => count.toLocaleString('en-US', { maximumFractionDigits: 2 });

/**
 * All your numbers at one moment. One of them is large. Press another and they change places, and the
 * point goes from line to line.
 */
export function Dashboard({
  title,
  text,
  end,
  numbers,
  defaultNumber = numbers[0]?.id,
  children,
  night = true,
  origin,
  onTurn,
  words,
  className,
}: DashboardProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [at, setAt] = useState(defaultNumber);
  const [range, setRange] = useState(numbers[0]?.ranges[0]?.id);
  const [spot, setSpot] = useState<number | null>(null);
  const [rows, setRows] = useState(false);
  const [top, setTop] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const stop = useRef<HTMLSpanElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const work = useRef<Board | null>(null);
  const { w, rtl } = useSize(stage);
  const seen = useSeen(stage, 0.25);

  const sel = Math.max(
    0,
    numbers.findIndex((dashboardNumber) => dashboardNumber.id === at),
  );

  const now = numbers[sel];

  const sets = useMemo(
    () =>
      numbers.map(
        (dashboardNumber) =>
          (dashboardNumber.ranges.find((chartRange) => chartRange.id === range) ?? dashboardNumber.ranges[0])
            ?.points ?? [],
      ),
    [numbers, range],
  );

  const pts = sets[sel] ?? [];
  const last = Math.max(0, pts.length - 1);
  const i = Math.min(spot ?? last, last);
  const moment = last ? i / last : 1;

  const scales = useMemo(
    () =>
      sets.map((set, index) => {
        const from = numbers[index].from ?? 'fit';

        const all = set.flatMap((chartPoint) =>
          chartPoint.before === undefined ? [chartPoint.value] : [chartPoint.value, chartPoint.before],
        );

        return ticks(
          from === 'fit' ? Math.min(...all) : Math.min(from, ...all),
          Math.max(...all, from === 'fit' ? -Infinity : from + 1e-9),
        );
      }),
    [sets, numbers],
  );

  const heights = useMemo(
    () =>
      sets.map((set, index) => {
        const { lo, hi } = scales[index];
        const y = (count: number) => (count - lo) / (hi - lo);

        return {
          now: set.map((chartPoint) => y(chartPoint.value)),
          before: set.some((chartPoint) => chartPoint.before !== undefined)
            ? set.map((chartPoint) => y(chartPoint.before ?? chartPoint.value))
            : null,
        };
      }),
    [sets, scales],
  );

  const P = useMemo(() => (w ? places(w, numbers.length, sel) : null), [w, numbers.length, sel]);
  const wide = useRef(0);
  const held = spot !== null;
  const which = Math.max(0, numbers[0]?.ranges.findIndex((chartRange) => chartRange.id === range) ?? 0);

  const totals = useMemo(
    () => numbers.map((dashboardNumber) => whole(dashboardNumber, which)),
    [numbers, which],
  );

  useIsoLayoutEffect(() => {
    const board = createBoard(stage.current!, () => {
      const element = origin?.current ?? stop.current;
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const box = stage.current!.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - box.left, y: rect.top + rect.height / 2 - box.top };
    });

    work.current = board;
    wide.current = 0;

    return () => {
      board.end();
      work.current = null;
    };
  }, []);

  useIsoLayoutEffect(() => {
    if (!P || !work.current) return;

    work.current.set(
      { at: sel, moment, rtl, places: P, numbers: heights, held },
      calm ? 'still' : wide.current !== w ? 'now' : 'glide',
    );

    wide.current = w;
  }, [P, heights, moment, rtl, held, calm, sel, w]);

  useEffect(() => {
    if (!seen || !w) return;

    const timer = setTimeout(
      () => {
        work.current?.begin(calm);
        (origin?.current ?? stop.current)?.setAttribute('data-gone', '');
      },
      calm ? 0 : 380,
    );

    return () => clearTimeout(timer);
  }, [seen, !w, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = (moment - 1) * 74 + which * 46;
  const tell = useRef(onTurn);

  useIsoLayoutEffect(() => {
    tell.current = onTurn;
  });

  useEffect(() => tell.current?.(turn), [turn]);

  /* A finger may leave, and the day stays, until it touches something else. */
  useEffect(() => {
    if (!held) return;

    const off = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('.pkm-board-panel input')) setSpot(null);
    };

    addEventListener('pointerdown', off);
    return () => removeEventListener('pointerdown', off);
  }, [held]);

  const choose = (index: number) => {
    if (index === sel) return;
    setTop(index);
    setAt(numbers[index].id);
  };

  const keys = (event: KeyboardEvent) => {
    const d = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    const count = numbers.length;

    const to =
      event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : d ? (sel + d + count) % count : -1;

    if (to < 0) return;
    event.preventDefault();
    choose(to);
    stage.current!.querySelectorAll<HTMLElement>('[role=tab][data-tab]')[to].focus();
  };

  const near = (item: { clientX: number; currentTarget: Element }) => {
    const rect = item.currentTarget.getBoundingClientRect();
    const ratio = clamp((item.clientX - rect.left) / rect.width, 0, 1);
    setSpot(Math.round((rtl ? 1 - ratio : ratio) * last));
  };

  const say = (dashboardNumber: DashboardNumber, value: number) =>
    (dashboardNumber.format
      ? dashboardNumber.format(value)
      : (dashboardNumber.sign ?? '') +
        value.toLocaleString('en-US', {
          minimumFractionDigits: dashboardNumber.decimals ?? 0,
          maximumFractionDigits: dashboardNumber.decimals ?? 0,
        })) + (dashboardNumber.unit ? ` ${dashboardNumber.unit}` : '');

  const cut = title?.replace(/\.\s*$/, '') ?? '';
  const word = cut.lastIndexOf(' ') + 1;
  const plot = P?.plot;
  const some = !plot ? 5 : plot[2] < 320 ? 3 : plot[2] < 560 ? 5 : 7;
  const steps = last < some ? pts.map((_, index) => index) : even(last, Math.ceil(last / (some - 1)));
  const scale = scales[sel];
  const old = !!heights[sel]?.before;
  const point = pts[i];
  const near2 = rtl ? 'right' : 'left';
  if (!now) return null;

  const inside = (
    <div className="pkm-board-in">
      {(title || end) && (
        <header>
          <div ref={head}>
            {title && (
              <h1>
                {cut.slice(0, word)}
                <span className="pkm-board-word">
                  {cut.slice(word)}
                  <span className="pkm-sr">.</span>
                  <span ref={stop} className="pkm-board-stop" aria-hidden="true" />
                </span>
              </h1>
            )}
            {text && <p>{text}</p>}
          </div>
          {end && <div className="pkm-board-end">{end}</div>}
        </header>
      )}
      <div
        ref={stage}
        className="pkm-board-stage"
        data-live={!!P || undefined}
        data-slim={P?.slim || undefined}
        style={{ height: P?.tall, '--rest': `${P?.rest ?? 14}px` } as CSSProperties}
      >
        {P && <div className="pkm-plane pkm-board-plate" style={{ width: P.big[2], height: P.big[3] }} />}
        <div role="tablist" aria-label={labels.numbers} onKeyDown={keys}>
          {numbers.map((dashboardNumber, index) => {
            const chartPoint = sets[index][Math.min(i, sets[index].length - 1)];
            const all = totals[index];
            const value = held && chartPoint ? chartPoint.value : all.value;
            const earlier = held && chartPoint ? chartPoint.before : all.before;
            const difference = change(value, earlier);
            const differenceOfAll = change(all.value, all.before);
            const good = difference === 0 ? undefined : difference > 0 !== !!dashboardNumber.less;
            const on = index === sel;

            return (
              <div
                key={dashboardNumber.id}
                className="pkm-plane pkm-board-one"
                data-tile
                role="presentation"
                data-on={on || undefined}
                data-top={index === top || undefined}
              >
                <button
                  type="button"
                  role="tab"
                  data-tab=""
                  id={id + dashboardNumber.id}
                  aria-selected={on}
                  aria-controls={id + 'p'}
                  aria-label={`${dashboardNumber.label}: ${say(dashboardNumber, all.value)}${all.before === undefined ? '' : `. ${(differenceOfAll > 0 ? labels.up : differenceOfAll < 0 ? labels.down : labels.same).replace('{n}', `${Math.abs(differenceOfAll)}%`)}`}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => choose(index)}
                />
                <div className="pkm-board-words" aria-hidden="true">
                  <div className="pkm-board-name">
                    <span>{dashboardNumber.label}</span>
                    {earlier !== undefined && (
                      <span
                        className="pkm-board-change"
                        data-good={good === undefined ? undefined : good ? 'yes' : 'no'}
                      >
                        <svg viewBox="0 0 16 16" width="16" height="16">
                          <motion.path
                            initial={false}
                            animate={{
                              d:
                                difference > 0
                                  ? 'M3.5 11L8 5.5L12.5 11'
                                  : difference < 0
                                    ? 'M3.5 5.5L8 11L12.5 5.5'
                                    : 'M3.5 8.5L8 8.5L12.5 8.5',
                            }}
                            transition={calm ? { duration: 0 } : snap}
                          />
                        </svg>
                        {Math.abs(difference)}%
                      </span>
                    )}
                  </div>
                  <div className="pkm-board-value">
                    <Figures
                      value={value}
                      sign={dashboardNumber.sign}
                      decimals={dashboardNumber.decimals}
                      size={44}
                      weight={3.3}
                      live={held}
                    />
                    {dashboardNumber.unit && <small>{dashboardNumber.unit}</small>}
                  </div>
                </div>
                <svg className="pkm-board-lines" aria-hidden="true">
                  <path data-hatch="" />
                  <path data-old="" />
                  <path data-line="" />
                  <circle r="0" />
                </svg>
              </div>
            );
          })}
        </div>
        <div
          id={id + 'p'}
          role="tabpanel"
          aria-labelledby={id + now.id}
          className="pkm-board-panel"
          style={P ? { width: P.big[2], height: P.big[3] } : { display: 'none' }}
        >
          {now.ranges.length > 1 && (
            <div className="pkm-board-range">
              <Tabs
                label={labels.range}
                items={now.ranges.map((chartRange) => ({ id: chartRange.id, label: chartRange.label }))}
                value={range}
                onChange={(value) => {
                  setSpot(null);
                  setRange(value);
                }}
              />
            </div>
          )}
          {plot && point && (
            <>
              <div className="pkm-board-axis" aria-hidden="true" key={now.id + range}>
                {scale.marks.map((mark) => (
                  <span
                    key={mark}
                    style={{ top: plot[1] + (1 - (mark - scale.lo) / (scale.hi - scale.lo)) * plot[3] }}
                  >
                    <i style={{ [near2]: plot[0], width: plot[2] }} />
                    <b style={{ width: plot[0] - 12 }}>{(now.format ?? plain)(mark)}</b>
                  </span>
                ))}
              </div>
              <div
                className="pkm-board-under"
                aria-hidden="true"
                key={range}
                style={{ [near2]: plot[0], width: plot[2], top: plot[1] + plot[3] + 12 }}
                data-held={held || undefined}
              >
                {steps.map((step) => (
                  <span key={step} style={{ [near2]: `${last ? (step / last) * 100 : 50}%` }}>
                    {pts[step].label}
                  </span>
                ))}
              </div>
              <div
                data-hair=""
                className="pkm-board-hair"
                aria-hidden="true"
                data-on={held || undefined}
                style={{ top: plot[1] - 26, height: plot[3] + 26 }}
              >
                <span style={{ translate: `${-(rtl ? 1 - moment : moment) * 100}% 0` }}>
                  <Fit text={point.label} />
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={last}
                step={1}
                value={i}
                style={{ [near2]: plot[0], width: plot[2], top: plot[1] - 24, height: plot[3] + 48 }}
                aria-label={now.label}
                aria-valuetext={`${point.label}: ${say(now, point.value)}${point.before === undefined ? '' : `. ${labels.before} ${say(now, point.before)}`}`}
                onPointerMove={near}
                onPointerDown={near}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse') setSpot(null);
                }}
                onPointerCancel={() => setSpot(null)}
                onChange={(event) => setSpot(+event.target.value)}
                onBlur={() => setSpot(null)}
              />
            </>
          )}
        </div>
        <svg className="pkm-board-over" aria-hidden="true">
          <g data-bead="">
            <circle r="7" />
            <circle r="5" />
          </g>
        </svg>
      </div>
      <div ref={foot} className="pkm-board-foot">
        {old && (
          <span className="pkm-board-key">
            <i data-now />
            {labels.now}
            <i />
            {labels.before}
          </span>
        )}
        <button
          type="button"
          className="pkm-pill"
          data-small
          data-quiet
          aria-label={rows ? labels.hide : labels.table}
          aria-expanded={rows}
          aria-controls={id + 'r'}
          onClick={() => setRows(!rows)}
        >
          <Fit text={rows ? labels.hide : labels.table} />
        </button>
      </div>
      <Fold open={rows} id={id + 'r'}>
        <div className="pkm-plane pkm-board-rows">
          <table aria-label={labels.numbers}>
            <thead>
              <tr>
                <th scope="col">{labels.when}</th>
                {numbers.map((dashboardNumber) => (
                  <th key={dashboardNumber.id} scope="col">
                    {dashboardNumber.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pts.map((chartPoint, index) => (
                <tr key={index}>
                  <th scope="row">{chartPoint.label}</th>
                  {numbers.map((dashboardNumber, j) => (
                    <td key={dashboardNumber.id}>
                      {sets[j][index] ? say(dashboardNumber, sets[j][index].value) : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Fold>
      {children && <div className="pkm-board-more">{children}</div>}
    </div>
  );

  return night ? (
    <NightSky
      className={cx('pkm-board', className)}
      pole={title ? stop : { x: 0.3, y: 0.1 }}
      one={false}
      turn={turn}
      fade={0.55}
      around={[head, foot]}
      behind={[stage]}
    >
      {inside}
    </NightSky>
  ) : (
    <div className={cx('pkm-base pkm-board', className)}>{inside}</div>
  );
}
