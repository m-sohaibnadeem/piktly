import { useId, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { clamp, cx, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Figures } from '../../foundation/numeral';
import { Fit } from '../../foundation/written';
import { Tabs } from '../tabs/tabs';
import { curve, even, ticks } from './curve';
import './line-chart.css';
import { feel } from '../../foundation/springs';

const WORDS = {
  range: 'Time',
  before: 'Before',
  now: 'Now',
  table: 'Show the numbers',
  hide: 'Hide the numbers',
  when: 'When',
  empty: 'Nothing to show yet',
};

export type ChartPoint = {
  label: string;
  value: number;
  /** The same moment one period earlier. Drawn quietly behind. */
  before?: number;
};

export type ChartRange = { id: string; label: string; points: ChartPoint[] };

export type LineChartProps = {
  label: string;
  ranges: ChartRange[];
  range?: string;
  defaultRange?: string;
  onRange?: (id: string) => void;
  /** How a number is written on the axis and in the table. */
  format?: (n: number) => string;
  /** For the large number. */
  sign?: '$' | '€' | '£';
  decimals?: number;
  unit?: string;
  /**
   * The axis starts here. Leave it out and it starts at 0, or lower. "fit" starts near the lowest number:
   * only for things where the change matters and not the size.
   */
  from?: number | 'fit';
  height?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const COUNT = 96;

const NONE: ChartPoint[] = [];

/**
 * One line for all of it. Another week or another year, and the same line bends into it, and the bead stays
 * on it.
 */
export function LineChart({
  label,
  ranges,
  range,
  defaultRange = ranges[0]?.id,
  onRange,
  format = (count) => count.toLocaleString('en-US', { maximumFractionDigits: 2 }),
  sign,
  decimals = 0,
  unit,
  from = 0,
  height = 200,
  words,
  className,
}: LineChartProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [at, setAt] = useValue<string>(range, defaultRange, onRange);
  const now = ranges.find((chartRange) => chartRange.id === at) ?? ranges[0];
  const pts = now?.points ?? NONE;
  const last = pts.length - 1;
  const [spot, setSpot] = useState<number | null>(null);
  const [rows, setRows] = useState(false);
  const i = Math.min(spot ?? last, last);
  const box = useRef<HTMLDivElement>(null);
  const { w, rtl } = useSize(box);
  const line = useRef<SVGPathElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const old = useRef<SVGPathElement>(null);
  const bead = useRef<SVGGElement>(null);
  const hair = useRef<SVGLineElement>(null);

  const areaRef = useRef({
    y: null as Float64Array | null,
    v: new Float64Array(COUNT + 1),
    b: null as Float64Array | null,
    bv: new Float64Array(COUNT + 1),
    x: -1,
    xv: 0,
    raf: 0,
    last: 0,
    w: 0,
    key: '',
  });

  const { lo, hi, marks } = useMemo(() => {
    const all = pts.flatMap((chartPoint) =>
      chartPoint.before === undefined ? [chartPoint.value] : [chartPoint.value, chartPoint.before],
    );

    return ticks(
      from === 'fit' ? Math.min(...all) : Math.min(from, ...all),
      Math.max(...all, from === 'fit' ? -Infinity : from + 1e-9),
    );
  }, [pts, from]);

  const hasOld = pts.some((chartPoint) => chartPoint.before !== undefined);
  const TOP = 10;
  const yOf = (count: number) => TOP + (1 - (count - lo) / (hi - lo)) * (height - TOP);
  const xOf = (step: number) => (last ? (rtl ? 1 - step / last : step / last) : 0.5) * w;
  const text = (chartPoint: ChartPoint) => format(chartPoint.value) + (unit ? ' ' + unit : '');

  useIsoLayoutEffect(() => {
    const area = areaRef.current;
    if (!w || !pts.length) return;

    const goal = curve(
      pts.map((chartPoint) => yOf(chartPoint.value)),
      COUNT,
    );

    const was = hasOld
      ? curve(
          pts.map((chartPoint) => yOf(chartPoint.before ?? chartPoint.value)),
          COUNT,
        )
      : null;

    const grown = last ? i / last : 0.5;
    const key = now.id + pts.length;

    const at1 = (a: Float64Array, ratio: number) => {
      const position = clamp(ratio, 0, 1) * COUNT;
      const j = Math.min(COUNT - 1, Math.floor(position));
      return a[j] + (a[j + 1] - a[j]) * (position - j);
    };

    const side = (ratio: number) => (rtl ? 1 - ratio : ratio) * w;

    const path = (values: Float64Array) => {
      let d = '';

      for (let j = 0; j <= COUNT; j++)
        d += (j ? 'L' : 'M') + side(j / COUNT).toFixed(1) + ' ' + values[j].toFixed(2);

      return d;
    };

    const paint = () => {
      const d = path(area.y!);
      line.current!.setAttribute('d', d);

      fill.current!.setAttribute(
        'd',
        d + `L${side(1)} ${yOf(Math.max(lo, 0))}L${side(0)} ${yOf(Math.max(lo, 0))}Z`,
      );

      if (old.current && area.b) old.current.setAttribute('d', path(area.b));
      const x = side(area.x);

      bead.current!.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${at1(area.y!, area.x).toFixed(2)})`,
      );

      hair.current!.setAttribute('x1', x.toFixed(1));
      hair.current!.setAttribute('x2', x.toFixed(1));
    };

    const land = () => {
      area.y = goal.slice();
      area.b = was?.slice() ?? null;
      area.v.fill(0);
      area.bv.fill(0);
      area.x = grown;
      area.xv = 0;
      area.last = 0;
      area.raf = 0;
      paint();
    };

    const fresh = !area.y || area.w !== w;
    area.w = w;

    if (fresh || calm) {
      land();
      area.key = key;
      return;
    }

    if (area.key !== key) {
      area.key = key;
      area.last = 0;
    }

    if (was && !area.b) area.b = was.slice();
    let elapsed = 0;

    const frame = (ms: number) => {
      let dt = Math.min(0.04, area.last ? ((ms - area.last) / 1000) * feel().pace : 0.016);
      area.last = ms;
      let far = 0;

      for (; dt > 0; dt -= 0.005) {
        const h = Math.min(dt, 0.005);
        elapsed += h;

        for (let j = 0; j <= COUNT; j++) {
          const pull = Math.min(1, Math.max(0, (elapsed - j * 0.0016) * 12));
          area.v[j] += ((goal[j] - area.y![j]) * 230 * pull - area.v[j] * 23) * h;

          if (was && area.b) area.bv[j] += ((was[j] - area.b[j]) * 230 * pull - area.bv[j] * 26) * h;
        }

        /* Neighbours hold on to each other, so it bends and never tears. */
        for (let j = 1; j < COUNT; j++) area.v[j] += (area.v[j - 1] + area.v[j + 1] - 2 * area.v[j]) * 0.12;

        for (let j = 0; j <= COUNT; j++) {
          area.y![j] += area.v[j] * h;
          if (was && area.b) area.b[j] += area.bv[j] * h;
        }

        area.xv += ((grown - area.x) * 640 - area.xv * 44) * h;
        area.x += area.xv * h;
      }

      for (let j = 0; j <= COUNT; j++)
        far = Math.max(far, Math.abs(goal[j] - area.y![j]), Math.abs(area.v[j]) / 30);

      if (far < 0.12 && Math.abs(grown - area.x) * w < 0.1 && Math.abs(area.xv) * w < 4) {
        land();
        return;
      }

      paint();
      area.raf = requestAnimationFrame(frame);
    };

    area.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(area.raf);
  }, [w, rtl, pts, lo, hi, height, i, calm, hasOld]);

  const near = (item: { clientX: number; currentTarget: Element }) => {
    const rect = item.currentTarget.getBoundingClientRect();
    const ratio = clamp((item.clientX - rect.left) / rect.width, 0, 1);
    setSpot(Math.round((rtl ? 1 - ratio : ratio) * last));
  };

  const otherChartPoint = pts[i];
  const some = w < 380 ? 3 : w < 620 ? 5 : 7;
  const steps = last < some ? pts.map((_, index) => index) : even(last, Math.ceil(last / (some - 1)));

  return (
    <figure className={cx('pkm-base pkm-plane pkm-plot', className)} aria-labelledby={id + 't'}>
      <div className="pkm-plot-top">
        <figcaption id={id + 't'}>{label}</figcaption>
        {ranges.length > 1 && (
          <Tabs
            label={labels.range}
            items={ranges.map((chartRange) => ({ id: chartRange.id, label: chartRange.label }))}
            value={now.id}
            onChange={(value) => {
              setSpot(null);
              setAt(value);
            }}
          />
        )}
      </div>
      {!otherChartPoint ? (
        <p className="pkm-plot-none">{labels.empty}</p>
      ) : (
        <>
          <div className="pkm-plot-now">
            <span className="pkm-plot-big">
              <Figures value={otherChartPoint.value} sign={sign} decimals={decimals} size={36} weight={2.9} />
              {unit && <small>{unit}</small>}
            </span>
            <span className="pkm-plot-when">
              <Fit text={otherChartPoint.label} />
              {otherChartPoint.before !== undefined && (
                <span className="pkm-plot-then">
                  <i />
                  {labels.before} {format(otherChartPoint.before)}
                </span>
              )}
            </span>
          </div>
          <div className="pkm-plot-area">
            <div className="pkm-plot-axis" aria-hidden="true" style={{ height }}>
              {marks.map((mark) => (
                <span key={mark} style={{ top: yOf(mark) }}>
                  {format(mark)}
                </span>
              ))}
            </div>
            <div className="pkm-plot-box" ref={box} style={{ height }}>
              <svg width="100%" height={height} aria-hidden="true">
                {marks.map((mark) => (
                  <line
                    key={mark}
                    className="pkm-plot-grid"
                    x2="100%"
                    y1={yOf(mark)}
                    y2={yOf(mark)}
                    data-zero={mark === 0 || undefined}
                  />
                ))}
                <line
                  ref={hair}
                  className="pkm-plot-hair"
                  y1={TOP - 6}
                  y2={height}
                  data-on={spot !== null || undefined}
                />
                <path ref={fill} className="pkm-plot-fill" />
                {hasOld && <path ref={old} className="pkm-plot-old" />}
                <path ref={line} className="pkm-plot-line" />
                <g ref={bead} className="pkm-plot-bead" data-on={spot !== null || undefined}>
                  <circle r="6.5" />
                  <circle r="4.5" />
                </g>
              </svg>
              <input
                type="range"
                min={0}
                max={last}
                step={1}
                value={i}
                aria-label={label}
                aria-valuetext={`${otherChartPoint.label}: ${text(otherChartPoint)}`}
                onPointerMove={near}
                onPointerDown={near}
                onPointerLeave={() => setSpot(null)}
                onChange={(event) => setSpot(+event.target.value)}
                onBlur={() => setSpot(null)}
              />
            </div>
            <div className="pkm-plot-under" aria-hidden="true">
              {steps.map((step) => (
                <span
                  key={step + pts[step].label}
                  style={{ left: xOf(step) }}
                  data-end={(step === 0 && 'a') || (step === last && 'b') || undefined}
                >
                  {pts[step].label}
                </span>
              ))}
            </div>
          </div>
          <div className="pkm-plot-foot">
            {hasOld && (
              <span className="pkm-plot-key">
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
            <div className="pkm-plot-rows">
              <table aria-label={label}>
                <thead>
                  <tr>
                    <th scope="col">{labels.when}</th>
                    <th scope="col">{labels.now}</th>
                    {hasOld && <th scope="col">{labels.before}</th>}
                  </tr>
                </thead>
                <tbody>
                  {pts.map((chartPoint, index) => (
                    <tr key={index}>
                      <th scope="row">{chartPoint.label}</th>
                      <td>{text(chartPoint)}</td>
                      {hasOld && <td>{chartPoint.before === undefined ? '' : format(chartPoint.before)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>
        </>
      )}
    </figure>
  );
}
