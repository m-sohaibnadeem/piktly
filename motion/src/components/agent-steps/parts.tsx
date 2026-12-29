import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ink, type InkShape } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { StringProgress } from '../../foundation/string-progress';
import { glide, snap } from '../../foundation/springs';
import { safeLink } from '../../foundation/link';

/* Things to put inside a step. Use these, or anything else. */

/** What was found. Each one arrives when you add it. */
export function StepFinds({
  items,
  show = 6,
}: {
  items: { name: string; note?: string; href?: string }[];
  show?: number;
}) {
  const more = items.length > show + 1 ? items.length - show : 0;

  return (
    <ul className="pkm-finds">
      <AnimatePresence initial={false}>
        {items.slice(0, more ? show : undefined).map((item) => {
          const inside = (
            <>
              <b>{item.name}</b>
              {item.note && <small>{item.note}</small>}
            </>
          );

          return (
            <motion.li
              key={item.name}
              layout="position"
              initial={{ opacity: 0, scale: 0.7, y: -14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={glide}
            >
              {safeLink(item.href) ? (
                <a href={safeLink(item.href)} target="_blank" rel="noreferrer">
                  {inside}
                </a>
              ) : (
                <span>{inside}</span>
              )}
            </motion.li>
          );
        })}
        {more > 0 && (
          <motion.li key=" more" layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <em>and {more} more</em>
          </motion.li>
        )}
      </AnimatePresence>
    </ul>
  );
}

/** Several things at the same time, each at its own pace. */
export type Task = {
  id?: string;
  label: string;
  note?: string;
  status: 'waiting' | 'active' | 'done' | 'failed' | 'skipped' | 'stopped' | 'note';
  shape?: InkShape;
};

export function StepTasks({
  tasks,
  before = 0,
}: {
  tasks: Task[];
  /** How many came before these. */
  before?: number;
}) {
  return (
    <ul className="pkm-tasks">
      {before > 0 && (
        <li data-status="waiting">
          <i />
          <span>
            {before} before {before === 1 ? 'this' : 'these'}
          </span>
        </li>
      )}
      {tasks.map((task) => (
        <li key={task.id ?? task.label} data-status={task.status}>
          <Ink
            shape={
              {
                waiting: null,
                active: task.shape ?? ('page' as const),
                done: 'check' as const,
                failed: 'cross' as const,
                skipped: 'rest' as const,
                stopped: 'rest' as const,
                note: null,
              }[task.status]
            }
            size={16}
            weight={1.3}
          />
          <span>{task.label}</span>
          {task.note && (
            <motion.small
              key={task.note}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={glide}
            >
              {task.note}
            </motion.small>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Old words are struck out by the pen, new ones are written under them. */
export function StepEdit({
  file,
  lines,
  added,
  removed,
}: {
  file: string;
  lines: { old?: string; now?: string }[];
  added: number;
  removed: number;
}) {
  return (
    <div className="pkm-edit">
      <p>
        <b>{file}</b>
        <span className="pkm-sr">{`${added} lines added, ${removed} removed`}</span>
        <span className="pkm-added" aria-hidden>
          +<Figures value={added} size={13} weight={1.25} live />
        </span>
        <span aria-hidden>
          −<Figures value={removed} size={13} weight={1.25} live />
        </span>
      </p>
      {lines.map((line, i) => (
        <div key={i}>
          {line.old !== undefined && (
            <del>
              <span>
                {line.old}
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                  <motion.path
                    d="M0 5C14 2 26 6 41 4S70 2.4 82 4.4S96 3.4 100 3"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, delay: 0.15, ease: [0.5, 0, 0.2, 1] }}
                  />
                </svg>
              </span>
            </del>
          )}
          {line.now !== undefined && (
            <ins>
              <span>{line.now}</span>
            </ins>
          )}
        </div>
      ))}
    </div>
  );
}

/** Something that can be counted. */
export function StepCount({
  value,
  of,
  what,
  tone,
}: {
  value: number;
  of: number;
  what: string;
  tone?: 'going' | 'done' | 'failed';
}) {
  return (
    <div className="pkm-count" data-tone={tone}>
      <StringProgress value={value / of} label={what} tone={tone} />
      <p aria-hidden>
        <span>
          <Figures value={value} size={13} weight={1.4} live /> of {of} {what}
        </span>
      </p>
    </div>
  );
}

/** The agent asks before it does something. */
export function StepAsk({
  children,
  yes = 'Allow',
  no = 'Not now',
  onAnswer,
}: {
  children?: ReactNode;
  yes?: string;
  no?: string;
  onAnswer: (yes: boolean) => void;
}) {
  return (
    <div className="pkm-ask">
      {children && <p>{children}</p>}
      <motion.button
        type="button"
        className="pkm-yes"
        whileTap={{ scale: 0.95 }}
        transition={snap}
        onClick={() => onAnswer(true)}
      >
        {yes}
      </motion.button>
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        transition={snap}
        onClick={() => onAnswer(false)}
      >
        {no}
      </motion.button>
    </div>
  );
}
