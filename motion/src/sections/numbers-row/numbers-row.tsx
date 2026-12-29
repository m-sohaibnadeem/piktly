import { useId, useRef, useState, type CSSProperties } from 'react';
import { clamp, cx, useChange, useServed, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { createBend, type Told } from './bend';
import { pathOf, spell, widthOf } from './wire';
import './numbers-row.css';

export type NumberItem = {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** All the values it has had, the oldest first. With them, the number can be pressed. */
  history?: number[];
  /** When each of them was true: 'March', '2024'. */
  times?: string[];
};

export type NumbersRowProps = {
  items: NumberItem[];
  /** How tall the figures are. Smaller on narrow screens. */
  size?: number;
  locale?: string;
  /** Which one is let go, counted from 0. None: -1. */
  open?: number;
  onOpen?: (index: number) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = { now: 'Now' };

/**
 * All the numbers of a row are one wire, bent into figures. Press one, and the wire lets go and runs
 * through every value that number has had.
 */
export function NumbersRow({
  items,
  size = 64,
  locale = 'en-US',
  open: given,
  onOpen,
  words,
  className,
}: NumbersRowProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const read = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const work = useRef<ReturnType<typeof createBend> | null>(null);
  const served = useServed();
  const [live, setLive] = useState(false);
  const [open, setOpen] = useValue(given, -1, onOpen);
  const [at, setAt] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const list = items.map((item) => {
    const say = (value: number) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: item.decimals ?? 0,
        maximumFractionDigits: item.decimals ?? 0,
        numberingSystem: 'latn',
      })
        .format(value)
        .replace(/[\u00a0\u202f]/g, ' ')
        .replace(/−/g, '-');

    const entry = spell(item.prefix ?? '', say(item.value), item.suffix ?? '');

    const past = item.history?.length
      ? item.history[item.history.length - 1] === item.value
        ? item.history
        : [...item.history, item.value]
      : null;

    return {
      ...item,
      ...entry,
      say: (value: number) => (item.prefix ?? '') + say(value) + (item.suffix ?? ''),
      values: past && past.length > 1 ? past : null,
    };
  });

  const told: Told[] = list.map(({ run, values }) => ({ run, values }));
  const key = JSON.stringify(told);

  const wide = Math.max(
    ...list.map(
      (item) =>
        widthOf(item.run) +
        (item.tail ? 4 + item.tail.length * 4 : 0) +
        (item.lead ? 4 + item.lead.length * 4 : 0),
    ),
  );

  const record = list[open];
  const values = record?.values;
  const last = values ? values.length - 1 : 0;
  const now = Math.min(at, last);

  /* While it folds up it still shows what was open. */
  const [kept, setKept] = useState(open);

  useChange(open, () => {
    if (open >= 0) setKept(open);
  });

  const shown = record ?? list[kept];

  useIsoLayoutEffect(() => {
    const element = root.current!;

    const bend = createBend(element, svg.current!, dot.current!, (x, _y, tall, between) => {
      const target = read.current;
      if (!target) return;
      const half = target.offsetWidth / 2;
      const max = element.clientWidth;
      const left = clamp(x, half, max - half) - half;
      const [high, low] = between(left - 6, left + 2 * half + 6);
      const under = tall > target.offsetHeight + 14 && x > half;
      target.style.transform = `translate(${left.toFixed(1)}px, ${(under ? low + 12 : high - target.offsetHeight - 10).toFixed(1)}px)`;
    });

    work.current = bend;
    bend.set(JSON.parse(key) as Told[], true);
    setLive(true);
    const rect = element.getBoundingClientRect();
    if (served && rect.top < innerHeight && rect.bottom > 0) bend.show(true);

    const viewObserver = new IntersectionObserver(
      (data) => {
        const entry = data[data.length - 1];

        if (entry.intersectionRatio > 0.5 || entry.intersectionRect.height > innerHeight * 0.4) {
          viewObserver.disconnect();
          bend.show(false);
        }
      },
      { threshold: [0.3, 0.52, 0.8] },
    );

    viewObserver.observe(element);
    const resizeObserver = new ResizeObserver(() => bend.fit());
    resizeObserver.observe(element);

    return () => {
      bend.end();
      viewObserver.disconnect();
      resizeObserver.disconnect();
      work.current = null;
    };
  }, []);

  const first = useRef(true);

  useIsoLayoutEffect(() => {
    if (first.current) return;
    work.current?.set(JSON.parse(key) as Told[], false);
  }, [key]);

  useIsoLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      if (open < 0) return;
    }

    setAt(1e9);
    work.current?.open(values ? open : -1, 1);

    if (values && buttons.current.includes(document.activeElement as HTMLButtonElement))
      range.current?.focus({ preventScroll: true });
  }, [open]);

  const go = (count: number) => {
    setAt(count);
    work.current?.at(count / last);
  };

  const shut = () => {
    const button = buttons.current[open];
    setOpen(-1);
    if (root.current?.contains(document.activeElement)) button?.focus({ preventScroll: true });
  };

  const pointAt = (x: number) => {
    const rect = root.current!.getBoundingClientRect();
    const count = Math.round(clamp((x - rect.left) / (rect.width - 6), 0, 1) * last);
    if (count !== now) go(count);
  };

  const time = (item: typeof shown, index: number, end: number) =>
    index === end && !item?.times?.[index] ? labels.now : (item?.times?.[index] ?? '');

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-nums', className)}
      data-ready={live || undefined}
      data-open={values ? '' : undefined}
      style={{ '--big': size + 'px', '--wide': wide.toFixed(1) } as CSSProperties}
      onPointerMove={(event) => {
        const rect = root.current!.getBoundingClientRect();

        if (event.pointerType === 'mouse')
          work.current?.touch(event.clientX - rect.left, event.clientY - rect.top, event.timeStamp);
      }}
      onPointerLeave={() => work.current?.away()}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open >= 0) {
          event.stopPropagation();
          shut();
        }
      }}
    >
      <ul>
        {list.map((item, i) => {
          const inner = (
            <>
              <span
                data-run=""
                className="pkm-nums-run"
                aria-hidden="true"
                style={{ '--w': widthOf(item.run).toFixed(1) } as CSSProperties}
              >
                <svg viewBox={`0 0 ${widthOf(item.run).toFixed(1)} 24`}>
                  <path d={pathOf(item.run)} />
                </svg>
                {item.lead && <small data-lead="">{item.lead}</small>}
                {item.tail && <small>{item.tail}</small>}
              </span>
              <span className="pkm-sr">{item.say(item.value)} </span>
              <span className="pkm-nums-label">
                {item.label}
                {item.values && <Ink shape={i === open ? 'cross' : 'wave'} size={16} weight={1.5} />}
              </span>
            </>
          );

          return (
            <li key={item.label} data-on={i === open || undefined}>
              {item.values ? (
                <button
                  ref={(button) => {
                    buttons.current[i] = button;
                  }}
                  type="button"
                  aria-expanded={i === open}
                  aria-controls={id}
                  onClick={() => (i === open ? shut() : setOpen(i))}
                >
                  {inner}
                </button>
              ) : (
                <div>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
      <svg ref={svg} className="pkm-nums-wire" aria-hidden="true" />
      <span ref={dot} className="pkm-nums-dot" aria-hidden="true" />
      <div
        id={id}
        inert={!values}
        className="pkm-nums-past"
        style={{ '--row': 0 } as CSSProperties}
        onPointerMove={(event) => {
          if (values && (event.pointerType === 'mouse' || event.buttons)) pointAt(event.clientX);
        }}
        onPointerDown={(event) => {
          if (values) {
            event.currentTarget.setPointerCapture(event.pointerId);
            pointAt(event.clientX);
          }
        }}
      >
        {values && (
          <input
            ref={range}
            type="range"
            min={0}
            max={last}
            step={1}
            value={now}
            aria-label={record.label}
            aria-valuetext={`${record.say(values[now])}, ${time(record, now, last)}`}
            onChange={(event) => go(+event.target.value)}
          />
        )}
      </div>
      <div ref={read} className="pkm-nums-read" aria-hidden="true">
        {shown?.values && (
          <>
            <span>
              <Figures
                value={shown.values[Math.min(at, shown.values.length - 1)]}
                decimals={shown.decimals ?? 0}
                size={34}
                weight={2.6}
                sign={(['$', '€', '£'] as const).find((text) => text === shown.prefix)}
                live
              />
              {shown.suffix && <b>{shown.suffix}</b>}
            </span>
            <small>{time(shown, Math.min(at, shown.values.length - 1), shown.values.length - 1)}</small>
          </>
        )}
      </div>
    </div>
  );
}
