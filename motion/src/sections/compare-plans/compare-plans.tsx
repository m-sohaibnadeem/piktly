import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx, say, useAlive, useSeen, useServed } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, SHAPES } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { Written } from '../../foundation/written';
import { SectionTitle } from '../../components/section-title/section-title';
import { createLoom, type Mark } from './loom';
import './compare-plans.css';

export type ComparePlan = {
  name: string;
  /** A number is drawn. `undefined` is not said. */
  price?: number;
  /** What the price is for, such as “a month”. */
  per?: string;
};

/** Yes, no, or how much of it. `false` is also for “none”. */
export type CompareValue = boolean | string | number;

export type CompareRow = {
  label: string;
  note?: string;
  /** One for each plan, in the same order. */
  values: CompareValue[];
  /** Rows that follow each other and have the same one stand under it. */
  group?: string;
};

export type ComparePlansProps = {
  title: string;
  text?: ReactNode;
  heading?: 2 | 3;
  /** From the smallest to the largest. */
  plans: ComparePlan[];
  /** What there is to compare, with a value for each plan. A row that is the same in all of them moves to the top. */
  rows: CompareRow[];
  /** Before a price. */
  sign?: '$' | '€' | '£';
  /** The button that hangs on the thread. Give it a link or a button of yours: it is made anew for each plan. */
  action: (plan: ComparePlan, index: number) => ReactNode;
  /** Somebody asked for other things, or chose another plan. */
  onChange?: (plan: ComparePlan, needs: string[]) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = {
  /** Before the rows in which all plans are the same. */
  all: 'All of them have',
  yes: 'Yes',
  no: 'No',
  ask: 'Press what you need. The threads that don’t have it let go.',
  /** When one plan has everything that was asked for. */
  fits: '{plan} is the smallest that has all you asked for.',
  /** When somebody chose it, and it does not have everything. */
  misses: 'Not in {plan}: {things}.',
  none: 'None of them has all of that. Ask us.',
  /** What a value means when it is pressed. */
  least: '{label}: at least {value}',
};

/** The same line for a tick before the threads are there. */
const TICK = <path d={SHAPES.check} />;

/**
 * Plans side by side, without the things in which they are all the same. Every plan is a thread that ties
 * a tick where it has something.
 */
export function ComparePlans({
  title,
  text,
  heading = 2,
  plans,
  rows: given,
  sign = '$',
  action,
  onChange,
  words,
  className,
}: ComparePlansProps) {
  const t = { ...WORDS, ...words };
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const loom = useRef<ReturnType<typeof createLoom> | null>(null);
  const seen = useSeen(box, 0.2);
  const served = useServed();
  const alive = useAlive();

  /** What is the same everywhere is said once, and not in every row again. */
  const [rows, same] = useMemo(() => {
    const isSame = (row: CompareRow) => row.values.every((value) => value === row.values[0]);

    return [
      given.filter((row) => !isSame(row)),
      given.filter((row) => isSame(row) && row.values[0] !== false),
    ];
  }, [given]);

  /** Row by row, the smallest plan that has enough of it. */
  const [needs, setNeeds] = useState<Record<number, number>>({});
  const [chosen, setChosen] = useState<number | null>(null);

  const has = (plan: number, row: number) => {
    const value = rows[row].values[plan];
    return value !== false && (value === true || plan >= needs[row]);
  };

  const asked = Object.keys(needs).map(Number);
  const breaks = plans.map((_, plan) => asked.sort((a, b) => a - b).find((row) => !has(plan, row)) ?? -1);
  const enough = breaks.indexOf(-1);
  const here = chosen ?? Math.max(0, enough);
  const missing = asked.filter((row) => !has(here, row)).map((row) => rows[row].label);

  const change = (nextNeeds: Record<number, number>, nextChosen: number | null, plan: number) => {
    setNeeds(nextNeeds);
    setChosen(nextChosen);
    onChange?.(
      plans[plan],
      Object.keys(nextNeeds).map((row) => rows[+row].label),
    );
  };

  /** The plans from which on there is more of it than in the one before. */
  const levels = (row: number) =>
    rows[row].values.flatMap((value, i, all) =>
      value !== false && (i ? value !== all[i - 1] : false) ? [i] : [],
    );

  const ask = (row: number, level: number | undefined) => {
    const next = { ...needs };
    if (level === undefined || next[row] === level) delete next[row];
    else next[row] = level;

    const first = plans.findIndex((_, plan) =>
      Object.entries(next).every(([at, least]) => {
        const value = rows[+at].values[plan];
        return value !== false && (value === true || plan >= least);
      }),
    );

    change(next, null, Math.max(0, first));
  };

  /** Pressed again and again, a row goes through all there is of it, and then it is not needed any more. */
  const press = (row: number) => {
    const all = levels(row);
    ask(row, needs[row] === undefined ? all[0] : all[all.indexOf(needs[row]) + 1]);
  };

  const says = !asked.length
    ? t.ask
    : enough < 0 && chosen === null
      ? t.none
      : missing.length
        ? say(t.misses, { plan: plans[here].name, things: missing.join(', ') })
        : enough === here
          ? say(t.fits, { plan: plans[here].name })
          : t.ask;

  const again = useRef(() => {});

  useEffect(() => {
    const element = box.current!;
    const threads = createLoom(svg.current!, foot.current!);
    loom.current = threads;

    const read = () => {
      const from = element.getBoundingClientRect();
      const heads = [...element.querySelectorAll('thead th[data-plan]')].map((head) =>
        head.getBoundingClientRect(),
      );
      const lines = [...element.querySelectorAll('tbody tr[data-row]')].map((line) =>
        line.getBoundingClientRect(),
      );
      if (!heads.length || !from.width) return;

      threads.size({
        top: heads[0].bottom - from.top + 2,
        bottom: foot.current!.offsetTop + 5,
        rows: lines.map((line) => line.top + line.height / 2 - from.top),
        warps: heads.map((head, plan) => ({
          x: head.left + head.width / 2 - from.left,
          marks: rows.map((row): Mark => {
            const value = row.values[plan];
            return value === true ? 'tick' : value === false ? 'none' : 'word';
          }),
        })),
      });
    };

    read();

    const observer = new ResizeObserver(() => {
      read();
      again.current();
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
      threads.end();
      loom.current = null;
    };
  }, [rows, plans.length]);

  const key = breaks.join() + '|' + asked.join() + '|' + here;

  useIsoLayoutEffect(() => {
    again.current = () => {
      if (seen)
        loom.current?.set({
          breaks,
          needs: new Set(asked),
          at: here,
          still: served && !asked.length && !chosen,
        });
    };
  });

  useEffect(() => {
    again.current();
  }, [key, seen]);

  return (
    <div className={cx('pkm-base pkm-cmp', className)}>
      <SectionTitle title={title} text={text} heading={heading} />
      {same.length > 0 && (
        <div className="pkm-cmp-all">
          {t.all}
          <ul>
            {same.map((row) => (
              <li key={row.label}>
                <Ink shape="check" size={18} weight={1.6} still />
                {row.values[0] === true ? row.label : `${row.label}: ${row.values[0]}`}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div ref={box} className="pkm-cmp-loom" data-alive={alive || undefined}>
        <svg ref={svg} aria-hidden="true" />
        <table>
          <colgroup>
            <col />
            {plans.map((plan) => (
              <col key={plan.name} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td />
              {plans.map((plan, i) => (
                <th key={plan.name} scope="col" data-plan data-here={here === i || undefined}>
                  <button type="button" aria-pressed={here === i} onClick={() => change(needs, i, i)}>
                    <b>{plan.name}</b>
                    {plan.price !== undefined && (
                      <>
                        <Figures value={plan.price} size={34} weight={2.4} sign={sign} />
                        <span className="pkm-sr">
                          {sign}
                          {plan.price}
                        </span>
                      </>
                    )}
                    <small>{plan.per}</small>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.flatMap((row, i) => [
              ...(row.group && row.group !== rows[i - 1]?.group
                ? [
                    <tr key={'g' + i} data-group>
                      <th scope="rowgroup" colSpan={plans.length + 1}>
                        {row.group}
                      </th>
                    </tr>,
                  ]
                : []),
              <tr key={i} data-row>
                <th scope="row">
                  <button type="button" aria-pressed={needs[i] !== undefined} onClick={() => press(i)}>
                    <span>{row.label}</span>
                    {row.note && <small>{row.note}</small>}
                  </button>
                </th>
                {row.values.map((value, plan) => (
                  <td key={plan} data-off={(breaks[plan] >= 0 && breaks[plan] <= i) || undefined}>
                    {typeof value === 'boolean' ? (
                      <>
                        {value && (
                          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                            {TICK}
                          </svg>
                        )}
                        <span className="pkm-sr">{value ? t.yes : t.no}</span>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={say(t.least, { label: row.label, value })}
                        aria-pressed={needs[i] === plan}
                        onClick={() => ask(i, plan)}
                      >
                        <span>{typeof value === 'number' ? value.toLocaleString('en') : value}</span>
                      </button>
                    )}
                  </td>
                ))}
              </tr>,
            ])}
          </tbody>
        </table>
        <div className="pkm-cmp-says">
          <Written text={says} />
          <span className="pkm-sr" aria-live="polite">
            {says}
          </span>
        </div>
        <div ref={foot} className="pkm-cmp-foot">
          <i aria-hidden="true" />
          {action(plans[here], here)}
        </div>
      </div>
    </div>
  );
}
