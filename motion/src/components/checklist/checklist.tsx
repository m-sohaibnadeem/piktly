import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cx, isPromise, messageOf, say, useValue, without } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Figures } from '../../foundation/numeral';
import { glide } from '../../foundation/springs';
import { Thread } from '../../foundation/thread';
import { Cross } from './cross';
import './checklist.css';

/** One stroke each, so the box itself is pulled into the tick. */
const BOX =
  'M12 4.25H16A3.75 3.75 0 0 1 19.75 8V16A3.75 3.75 0 0 1 16 19.75H8A3.75 3.75 0 0 1 4.25 16V8A3.75 3.75 0 0 1 8 4.25H12';

const TICK = 'M4.5 12.75L9.75 18L19.75 6.25';
const DASH = 'M5.5 12H18.5';
export type CheckState = boolean | 'some';

function Mark({ on, size = 24 }: { on: CheckState; size?: number }) {
  return (
    <span className="pkm-todo-mark" data-on={on || undefined}>
      <Thread
        d={on === 'some' ? DASH : on ? TICK : BOX}
        width={size}
        height={size}
        stroke={(on ? 2 : 1.6) * (24 / size)}
        time={0.42}
      />
    </span>
  );
}

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'defaultChecked' | 'onChange' | 'size'
> & {
  label?: string;
  note?: string;
  checked?: CheckState;
  defaultChecked?: boolean;
  onChange?: (on: boolean) => void;
};

/** The box is one line. Press it, and that line is pulled into a tick. */
export function Checkbox({
  label,
  note,
  checked,
  defaultChecked = false,
  onChange,
  className,
  id: given,
  ...rest
}: CheckboxProps) {
  const own = useId();
  const id = given ?? own;
  const [on, set] = useValue<CheckState>(checked, defaultChecked, onChange as (v: CheckState) => void);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current!.indeterminate = on === 'some';
  }, [on]);

  return (
    <label className={cx('pkm-base pkm-todo-row', className)} data-on={on === true || undefined}>
      <input
        {...rest}
        ref={input}
        id={id}
        type="checkbox"
        checked={on === true}
        aria-describedby={note ? own + 'n' : rest['aria-describedby']}
        aria-labelledby={label ? own + 'l' : rest['aria-labelledby']}
        onChange={(event) => set(event.target.checked)}
      />
      <Mark on={on} />
      {(label || note) && (
        <span className="pkm-todo-text">
          {label && <span id={own + 'l'}>{label}</span>}
          {note && <small id={own + 'n'}>{note}</small>}
        </span>
      )}
    </label>
  );
}

const WORDS = {
  count: '{done} of {all} done',
  of: 'of',
  all: 'All of them',
  failed: 'That didn’t work. Nothing was changed.',
};

export type ChecklistItem = { id: string; label: string; note?: string; done?: boolean; disabled?: boolean };

export type ChecklistProps = {
  items: ChecklistItem[];
  /** Return a promise to save it: if it fails, the tick is taken back. */
  onChange?: (id: string, done: boolean, items: ChecklistItem[]) => unknown;
  title?: string;
  /** Lets go of the ones that are done: they sink below the others. */
  sink?: boolean;
  /** Crosses out what is done. */
  strike?: boolean;
  /** A box in front of the title, for all of them at once. */
  all?: (done: boolean) => unknown;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** One thing to do. The words are cut up, so that each of them can give way when the line goes through. */
function Row({
  item,
  id,
  strike,
  busy,
  change,
  children,
}: {
  item: ChecklistItem;
  id: string;
  strike: boolean;
  busy: boolean;
  change: (on: boolean) => void;
  children?: ReactNode;
}) {
  const on = !!item.done;
  const right = /[\u0590-\u08ff\ufb1d-\ufefc]/.test(item.label);
  const way = right ? (/\p{Script=Latin}/u.test(item.label) ? undefined : 'rtl') : 'ltr'; // words of two directions in one line stay whole, or they would change places

  return (
    <label
      className="pkm-todo-row"
      data-on={on || undefined}
      data-strike={strike || undefined}
      data-busy={busy || undefined}
    >
      <input
        type="checkbox"
        checked={on}
        disabled={item.disabled}
        aria-labelledby={id + item.id}
        aria-describedby={item.note ? id + item.id + 'n' : undefined}
        onChange={(event) => change(event.target.checked)}
      />
      <span className="pkm-todo-spot">
        <Cross id={item.id + item.label} on={on} strike={strike} disabled={item.disabled} onDone={change} />
      </span>
      <span className="pkm-todo-text">
        <span id={id + item.id}>
          <b dir={way}>
            {(way ? item.label.split(/(\s+)/) : [item.label]).map((word, i) =>
              word.trim() ? (
                <span key={i} data-w={way ? 'cut' : ''} data-past={(on && strike) || undefined}>
                  {word}
                </span>
              ) : (
                word
              ),
            )}
          </b>
        </span>
        {children}
      </span>
    </label>
  );
}

/**
 * Cross it out: pull the line out of the box and through the words, or press. When nothing is left, the pen
 * goes once around the number.
 */
export function Checklist({
  items,
  onChange,
  title,
  sink,
  strike = true,
  all,
  words,
  className,
}: ChecklistProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [wait, setWait] = useState<Record<string, boolean>>({});
  const [problem, setProblem] = useState('');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
    };
  }, []);

  const list = items.map((item) => ({ ...item, done: wait[item.id] ?? !!item.done }));
  const done = list.filter((item) => item.done).length;

  const [low, setLow] = useState<string[]>(() =>
    sink ? items.filter((item) => item.done).map((item) => item.id) : [],
  );

  const doneIds = list
    .filter((item) => item.done)
    .map((item) => item.id)
    .join('\n');

  useEffect(() => {
    if (!sink) return;

    const timer = setTimeout(
      () =>
        setLow((was) => {
          const now = doneIds ? doneIds.split('\n') : [];

          return [
            ...now.filter((value) => !was.includes(value)),
            ...was.filter((value) => now.includes(value)),
          ];
        }),
      calm ? 0 : 620,
    );

    return () => clearTimeout(timer);
  }, [doneIds, sink, calm]);

  const shown = sink
    ? [
        ...list.filter((item) => !low.includes(item.id)),
        /* the newest first, so that it only passes what is still open */
        ...low.flatMap((value) => list.find((item) => item.id === value) ?? []),
      ]
    : list;

  const seen = useRef(items);

  useIsoLayoutEffect(() => {
    seen.current = items;
  });

  const change = (item: ChecklistItem, on: boolean) => {
    setProblem('');

    const result = onChange?.(
      item.id,
      on,
      seen.current.map((checklistItem) =>
        checklistItem.id === item.id ? { ...checklistItem, done: on } : checklistItem,
      ),
    );

    if (!isPromise(result)) return;
    setWait((previous) => ({ ...previous, [item.id]: on }));

    const end = () => alive.current && setWait((previous) => without(previous, item.id));

    result.then(end, (reason) => {
      end();
      if (alive.current) setProblem(messageOf(reason, labels.failed));
    });
  };

  return (
    <div
      className={cx('pkm-base pkm-todo', className)}
      role="group"
      aria-labelledby={title ? id + 't' : undefined}
    >
      {title && (
        <div className="pkm-todo-head">
          {all ? (
            <label className="pkm-todo-row">
              <input
                type="checkbox"
                checked={done === list.length && !!done}
                aria-labelledby={id + 't'}
                ref={(input) => {
                  if (input) input.indeterminate = done > 0 && done < list.length;
                }}
                onChange={() => {
                  all(done < list.length);
                }}
              />
              <Mark on={done === 0 ? false : done === list.length ? true : 'some'} />
              <span className="pkm-todo-text">
                <span id={id + 't'}>{title}</span>
              </span>
            </label>
          ) : (
            <span id={id + 't'} className="pkm-todo-title">
              {title}
            </span>
          )}
          <span className="pkm-todo-count" aria-hidden="true">
            <Figures value={done} size={14.5} weight={1.3} /> {labels.of}{' '}
            <Figures value={list.length} size={14.5} weight={1.3} />
            <svg
              className="pkm-todo-round"
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
              data-on={(done === list.length && !!done) || undefined}
            >
              <path
                pathLength="1"
                d="M71 5C40 -2 6 4 4 19C2 35 34 39 56 37C82 35 99 28 96 17C93 6 60 1 30 7"
              />
            </svg>
          </span>
        </div>
      )}
      <ul>
        {shown.map((item) => (
          <motion.li key={item.id} layout={calm || !sink ? false : 'position'} transition={glide}>
            <Row item={item} id={id} strike={strike} busy={item.id in wait} change={(on) => change(item, on)}>
              {item.note && <small id={id + item.id + 'n'}>{item.note}</small>}
            </Row>
          </motion.li>
        ))}
      </ul>
      <p className="pkm-todo-problem" role="alert">
        {problem}
      </p>
      <span className="pkm-sr" role="status">
        {say(labels.count, { done, all: list.length })}
      </span>
    </div>
  );
}
