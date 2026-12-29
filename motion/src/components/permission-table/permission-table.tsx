import { useId, useRef, type ReactNode } from 'react';
import { cx, say, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createSprings, type SpringSet } from '../../foundation/springs-set';
import { NumberStepper } from '../number-stepper/number-stepper';
import './permission-table.css';

/** `free`: alone. `ask`: it asks first. `never`: not at all. */
export type Permission = 'free' | 'ask' | 'never';

export type PermissionRow = {
  id: string;
  label: string;
  mark?: ReactNode;
  /** What is true then, in a few words. */
  says: Record<Permission, string>;
  /** Alone only up to this much. Above it, it asks. */
  limit?: { min: number; max: number; step: number };
};

export type PermissionValue = Record<string, { may: Permission; limit?: number }>;

const WORDS = {
  what: 'What it can do',
  free: 'Alone',
  ask: 'Asks first',
  never: 'Never',
  limit: 'Alone up to',
  all: 'All of them: {may}',
};

const COLUMNS: Permission[] = ['free', 'ask', 'never'];

export type PermissionTableProps = {
  rows: PermissionRow[];
  value?: PermissionValue;
  defaultValue: PermissionValue;
  onChange?: (value: PermissionValue) => void;
  label: string;
  sign?: '$' | '€' | '£';
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * What an agent may do alone, what it has to ask for, and what it may never do. One string runs through all
 * the answers, so you see at a glance how much it is trusted with.
 */
export function PermissionTable({
  rows,
  value: given,
  defaultValue,
  onChange,
  label,
  sign = '$',
  words,
  className,
}: PermissionTableProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const { w, h, rtl } = useSize(root);
  const [value, setValue] = useValue(given, defaultValue, onChange);
  const springs = useRef<SpringSet | null>(null);

  const set = (row: string, change: Partial<PermissionValue[string]>) =>
    setValue({ ...value, [row]: { ...value[row], ...change } });

  useIsoLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const made = createSprings((at) => {
      const knobs = [...element.querySelectorAll<HTMLElement>('[data-knob]')];
      const spots = knobs.map((knob) => {
        const key = knob.dataset.knob!;
        const spot = [at(`${key}.x`), at(`${key}.y`)];
        knob.style.transform = `translate(${spot[0]}px, ${spot[1]}px) translate(-50%, -50%)`;
        return spot;
      });
      let d = '';
      spots.forEach(([x, y], index) => {
        if (!index) {
          d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
          return;
        }
        const [px, py] = spots[index - 1];
        const pull = (y - py) * 0.5;
        d += `C${px.toFixed(1)} ${(py + pull).toFixed(1)} ${x.toFixed(1)} ${(y - pull).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      });
      element.querySelector('.pkm-may-string path')?.setAttribute('d', d);
    });
    springs.current = made;
    return () => {
      made.end();
      springs.current = null;
    };
  }, []);

  const placed = useRef('');
  useIsoLayoutEffect(() => {
    const element = root.current;
    const made = springs.current;
    if (!element || !made || !w) return;
    const box = element.getBoundingClientRect();
    /* When the room changes, nothing travels: only an answer does. */
    const room = `${w}/${rtl}/${rows.length}`;
    const now = placed.current !== room || matchMedia('(prefers-reduced-motion: reduce)').matches;
    placed.current = room;
    for (const row of rows) {
      const stop = element.querySelector(`[data-stop="${CSS.escape(row.id)}/${value[row.id].may}"]`);
      if (!stop) continue;
      const spot = stop.getBoundingClientRect();
      made.to(`${row.id}.x`, spot.left - box.left + spot.width / 2, { now });
      made.to(`${row.id}.y`, spot.top - box.top + spot.height / 2, { now });
    }
    made.go();
  }, [rows, value, w, h, rtl]);

  return (
    <div ref={root} className={cx('pkm-base pkm-may', className)} role="group" aria-label={label}>
      <svg className="pkm-may-string" aria-hidden="true">
        <path />
      </svg>
      <div className="pkm-may-head">
        <span aria-hidden="true">{text.what}</span>
        {COLUMNS.map((may) => (
          <button
            key={may}
            type="button"
            aria-label={say(text.all, { may: text[may] })}
            onClick={() =>
              setValue(Object.fromEntries(rows.map((row) => [row.id, { ...value[row.id], may }])))
            }
          >
            {text[may]}
          </button>
        ))}
      </div>
      {rows.map((row) => {
        const { may, limit } = value[row.id];
        return (
          <div key={row.id} className="pkm-may-row" role="radiogroup" aria-label={row.label}>
            <div className="pkm-may-what">
              {row.mark && <span aria-hidden="true">{row.mark}</span>}
              <div>
                <b>{row.label}</b>
                <small aria-live="polite">{row.says[may]}</small>
                {row.limit && may === 'free' && (
                  <span className="pkm-may-limit">
                    <span aria-hidden="true">{text.limit}</span>
                    <NumberStepper
                      small
                      hideLabel
                      label={`${row.label}: ${text.limit}`}
                      sign={sign}
                      value={limit ?? row.limit.min}
                      onChange={(next) => set(row.id, { limit: next })}
                      min={row.limit.min}
                      max={row.limit.max}
                      step={row.limit.step}
                    />
                  </span>
                )}
              </div>
            </div>
            {COLUMNS.map((one) => (
              <label key={one} className="pkm-may-stop">
                <input
                  type="radio"
                  name={`${id}-${row.id}`}
                  checked={may === one}
                  aria-label={text[one]}
                  onChange={() => set(row.id, { may: one })}
                />
                <i data-stop={`${row.id}/${one}`} aria-hidden="true" />
              </label>
            ))}
          </div>
        );
      })}
      {rows.map((row) => (
        <span
          key={row.id}
          className="pkm-may-knob"
          data-knob={row.id}
          data-may={value[row.id].may}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
