import { useId, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Checkbox } from '../checklist/checklist';
import { cx, say, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { feel } from '../../foundation/springs';
import { useRows } from './rows';
import './table.css';

const WORDS = {
  chosen: 'chosen',
  all: 'Choose all',
  one: 'Choose {row}',
  none: 'Choose nothing',
  empty: 'Nothing here yet',
  up: 'sorted, smallest first',
  down: 'sorted, largest first',
};

export type TableSort = { by: string; down?: boolean };

export type TableColumn<T> = {
  id: string;
  label: string;
  /** What it is sorted by, and shown if there is no `render`. */
  value?: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  end?: boolean;
  /**
   * Its numbers are amounts. Sort by it, and the line under every row is as long as its amount: the longest
   * goes all the way. Not for years and the like.
   */
  amount?: boolean;
  /** Can't be sorted. */
  fixed?: boolean;
  width?: number | string;
};

export type TableProps<T> = {
  label: string;
  columns: TableColumn<T>[];
  rows: T[];
  /** Its `id`, if you leave it out. */
  rowId?: (row: T) => string;
  /** The name of a row, for people who can't see it. The first column, if you leave it out. */
  rowName?: (row: T) => string;
  sort?: TableSort;
  defaultSort?: TableSort;
  onSort?: (sort: TableSort) => void;
  /** The rows come sorted already, from a server. */
  sorted?: boolean;
  chosen?: string[];
  defaultChosen?: string[];
  onChosen?: (ids: string[]) => void;
  /** What can be done with the chosen ones. Rows can only be chosen if you give this. */
  actions?: (ids: string[], clear: () => void) => ReactNode;
  empty?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const valueOf = <T,>(column: TableColumn<T>, row: T) =>
  column.value ? column.value(row) : (row as Record<string, string | number>)[column.id];

/**
 * The lines between the rows are strings, and every row is carried on its own. Sort by an amount, and the
 * lines are the chart.
 */
export function Table<T>({
  label,
  columns,
  rows,
  rowId = (r) => String((r as { id?: string | number }).id),
  rowName,
  sort,
  defaultSort,
  onSort,
  sorted,
  chosen,
  defaultChosen = [],
  onChosen,
  actions,
  empty,
  words,
  className,
}: TableProps<T>) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [by, setBy] = useValue<TableSort | undefined>(sort, defaultSort, onSort as (v?: TableSort) => void);
  const [picked, pick] = useValue(chosen, defaultChosen, onChosen);
  const scroll = useRef<HTMLDivElement>(null);
  const { w, rtl } = useSize(scroll);
  const mark = useRef<SVGPathElement>(null);
  const head = useRef<HTMLTableRowElement>(null);

  const arrowRef = useRef({
    a: 0,
    b: 0,
    x: 0,
    d: 0,
    va: 0,
    vb: 0,
    vx: 0,
    vd: 0,
    on: false,
    raf: 0,
    last: 0,
  });

  const list = useMemo(() => {
    const tableColumn = columns.find((column) => column.id === by?.by);
    if (!tableColumn || sorted) return rows;
    const direction = by!.down ? -1 : 1;

    return rows
      .map((row, i) => ({ r: row, i, v: valueOf(tableColumn, row) }))
      .sort(
        (p, q) =>
          (typeof p.v === 'number' && typeof q.v === 'number'
            ? p.v - q.v
            : String(p.v ?? '').localeCompare(String(q.v ?? ''), undefined, {
                numeric: true,
                sensitivity: 'base',
              })) * direction || p.i - q.i,
      )
      .map((row) => row.r);
  }, [rows, by, sorted, columns]);

  const there = list.map(rowId);
  const names = there.join('\n');

  const live = useMemo(() => {
    const set = new Set(names.split('\n'));
    return picked.filter((value) => set.has(value));
  }, [picked, names]);

  const lit = new Set(live);
  const some = live.length > 0;
  const clear = () => pick([]);

  useIsoLayoutEffect(() => {
    const arrow = arrowRef.current;

    const element =
      by && head.current?.querySelector<HTMLElement>(`[data-col="${CSS.escape(by.by)}"] button > span`);

    const svg = mark.current!;

    if (!element) {
      svg.setAttribute('d', '');
      arrow.on = false;
      return;
    }

    const box = head.current!.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const right = !!element.closest('[data-end]') !== rtl;

    const entry = {
      a: rect.left - box.left,
      b: rect.right - box.left,
      x: right ? rect.left - box.left - 11 : rect.right - box.left + 11,
      d: by!.down ? 1 : -1,
    };

    const paint = () => {
      const lift = Math.max(-5, Math.min(5, (arrow.va + arrow.vb) / 420));
      const middle = (arrow.a + arrow.b) / 2;
      const tip = 21 + arrow.d * 5;

      svg.setAttribute(
        'd',
        `M${arrow.a.toFixed(1)} 36.5Q${middle.toFixed(1)} ${(36.5 + lift * 2).toFixed(1)} ${arrow.b.toFixed(1)} 36.5M${arrow.x.toFixed(1)} 16V26M${(arrow.x - 3.5).toFixed(1)} ${(tip - arrow.d * 3.5).toFixed(1)}L${arrow.x.toFixed(1)} ${tip.toFixed(1)}L${(arrow.x + 3.5).toFixed(1)} ${(tip - arrow.d * 3.5).toFixed(1)}`,
      );
    };

    const land = () => {
      Object.assign(arrow, entry, { va: 0, vb: 0, vx: 0, vd: 0, on: true, last: 0 });
      paint();
    };

    if (!arrow.on || calm) {
      land();
      return;
    }

    const ahead = entry.b > arrow.b;

    const frame = (ms: number) => {
      let dt = Math.min(0.04, arrow.last ? ((ms - arrow.last) / 1000) * feel().pace : 0.016);
      arrow.last = ms;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);

        arrow.va += ((entry.a - arrow.a) * (ahead ? 260 : 560) - arrow.va * (ahead ? 24 : 32)) * h;

        arrow.vb += ((entry.b - arrow.b) * (ahead ? 560 : 260) - arrow.vb * (ahead ? 32 : 24)) * h;

        arrow.vx += ((entry.x - arrow.x) * 400 - arrow.vx * 30) * h;
        arrow.vd += ((entry.d - arrow.d) * 420 - arrow.vd * 26) * h;
        arrow.a += arrow.va * h;
        arrow.b += arrow.vb * h;
        arrow.x += arrow.vx * h;
        arrow.d += arrow.vd * h;
      }

      if (
        Math.abs(entry.a - arrow.a) +
          Math.abs(entry.b - arrow.b) +
          Math.abs(entry.x - arrow.x) +
          Math.abs(entry.d - arrow.d) * 4 <
          0.12 &&
        Math.abs(arrow.va) + Math.abs(arrow.vb) + Math.abs(arrow.vd) < 1
      ) {
        land();
        return;
      }

      paint();
      arrow.raf = requestAnimationFrame(frame);
    };

    arrow.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(arrow.raf);
  }, [by?.by, by?.down, w, rtl, calm, columns, rows.length, !!actions]);

  const now = columns.find((column) => column.id === by?.by);
  const most = now?.amount ? Math.max(0, ...list.map((r) => Math.abs(Number(valueOf(now, r)) || 0))) : 0;
  const parts = now?.amount && most ? list.map((r) => (Number(valueOf(now, r)) || 0) / most) : null;
  const drawn = columns.some((column) => column.amount);
  const at = useRows({ keys: there, parts, calm, w, rtl, by: by?.by, room: drawn });

  /* Press a box, and pull over the ones below: they get the same. */
  const count = useRef(1);

  if (some) count.current = live.length;
  const pull = useRef<{ from: number; to: number; on: boolean; was: string[] } | null>(null);
  const skip = useRef(false);

  const rowAt = (event: PointerEvent) => {
    const kids = [...at.body.current!.children] as HTMLElement[];
    const top = at.body.current!.getBoundingClientRect().top;
    const y = event.clientY - top;
    let best = 0;

    kids.forEach((kid, i) => {
      if (y >= kid.offsetTop - kids[0].offsetTop) best = i;
    });

    return best;
  };

  const down = (event: PointerEvent) => {
    if (event.button || event.pointerType === 'touch' || !(event.target as Element).closest('.pkm-grid-box'))
      return;

    const i = rowAt(event);
    pull.current = { from: i, to: i, on: !lit.has(there[i]), was: live };
  };

  const move = (event: PointerEvent) => {
    const currentPull = pull.current;
    if (!currentPull || !event.buttons) return;
    const i = rowAt(event);
    if (i === currentPull.to) return;
    if (!skip.current) {
      skip.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    currentPull.to = i;
    const over = new Set(there.slice(Math.min(currentPull.from, i), Math.max(currentPull.from, i) + 1));

    pick(
      currentPull.on
        ? [...currentPull.was.filter((value) => !over.has(value)), ...over]
        : currentPull.was.filter((value) => !over.has(value)),
    );
  };

  const up = () => {
    pull.current = null;

    if (skip.current)
      setTimeout(() => {
        skip.current = false;
      });
  };

  return (
    <div
      ref={at.root}
      className={cx('pkm-base pkm-plane pkm-grid', className)}
      data-amounts={drawn || undefined}
      data-many={list.length > 24 || undefined}
    >
      <div className="pkm-grid-scroll" ref={scroll} tabIndex={0} role="region" aria-label={label}>
        <div className="pkm-grid-all">
          <table ref={at.table} aria-label={label}>
            <thead>
              <tr ref={head}>
                {actions && (
                  <th scope="col" className="pkm-grid-box">
                    <Checkbox
                      aria-label={labels.all}
                      checked={live.length === list.length && some ? true : some ? 'some' : false}
                      disabled={!list.length}
                      onChange={() => pick(live.length === list.length ? [] : there)}
                    />
                  </th>
                )}
                {columns.map((column) => {
                  const on = by?.by === column.id;

                  return (
                    <th
                      key={column.id}
                      scope="col"
                      data-col={column.id}
                      data-end={column.end || undefined}
                      data-on={on || undefined}
                      style={{ width: column.width }}
                      aria-sort={on ? (by!.down ? 'descending' : 'ascending') : undefined}
                    >
                      {column.fixed ? (
                        <span>{column.label}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setBy({ by: column.id, down: on ? !by!.down : false })}
                        >
                          <span>{column.label}</span>
                        </button>
                      )}
                    </th>
                  );
                })}
                <td className="pkm-grid-mark" aria-hidden="true">
                  <svg>
                    <path ref={mark} />
                  </svg>
                </td>
              </tr>
            </thead>
            <tbody
              ref={at.body}
              onPointerDown={actions && down}
              onPointerMove={actions && move}
              onPointerUp={actions && up}
              onPointerCancel={actions && up}
              onClickCapture={(event) => {
                if (skip.current) event.preventDefault();
              }}
            >
              {list.map((r) => {
                const key = rowId(r);
                const on = lit.has(key);

                return (
                  <tr key={key} data-on={on || undefined}>
                    {actions && (
                      <td className="pkm-grid-box">
                        <Checkbox
                          aria-label={say(labels.one, {
                            row: rowName?.(r) ?? String(valueOf(columns[0], r) ?? key),
                          })}
                          checked={on}
                          onChange={(next) =>
                            pick(next ? [...live, key] : live.filter((value) => value !== key))
                          }
                        />
                      </td>
                    )}
                    {columns.map((column, i) => {
                      const inside = column.render ? column.render(r) : valueOf(column, r);

                      return i === 0 ? (
                        <th
                          key={column.id}
                          scope="row"
                          data-end={column.end || undefined}
                          data-by={by?.by === column.id || undefined}
                        >
                          {inside}
                        </th>
                      ) : (
                        <td
                          key={column.id}
                          data-end={column.end || undefined}
                          data-by={by?.by === column.id || undefined}
                        >
                          {inside}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div ref={at.gone} className="pkm-grid-gone" aria-hidden="true" />
          <svg className="pkm-grid-lines" aria-hidden="true">
            <path ref={at.hair} />
            <path ref={at.ink} data-ink="" />
            <path ref={at.less} data-less="" />
          </svg>
        </div>
        {!list.length && <div className="pkm-grid-none">{empty ?? labels.empty}</div>}
      </div>
      {actions && (
        <div
          className="pkm-grid-bar"
          data-on={some || undefined}
          inert={!some}
          role="toolbar"
          aria-label={`${live.length} ${labels.chosen}`}
        >
          <button type="button" className="pkm-tap" aria-label={labels.none} onClick={clear}>
            <Ink shape="cross" size={18} weight={1.6} />
          </button>
          <span className="pkm-grid-many">
            <Figures value={count.current} size={18} weight={1.5} live /> {labels.chosen}
          </span>
          <span className="pkm-grid-do">{actions(live, clear)}</span>
        </div>
      )}
      <span className="pkm-sr" role="status" id={id}>
        {some
          ? `${live.length} ${labels.chosen}`
          : by
            ? `${columns.find((column) => column.id === by.by)?.label ?? ''}, ${by.down ? labels.down : labels.up}`
            : ''}
      </span>
    </div>
  );
}
