import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useNow } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { Strand, type Mood } from '../../foundation/strand';
import { Written } from '../../foundation/written';
import { glide, snap, spring } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import './agent-steps.css';

export type Step = {
  id: string;
  /** While it happens: "Searching the code". */
  label: string;
  /** Afterwards: "Found it in 3 files". */
  done?: string;
  /**
   * `asking` waits for the person: put the question in `children`. `skipped` was not needed, `stopped` was
   * cut short: the job then never counts as finished.
   */
  status: 'waiting' | 'active' | 'asking' | 'done' | 'failed' | 'skipped' | 'stopped';
  /** Quiet words after the label: which file, which place. */
  detail?: string;
  /** Something it said along the way. The thread runs past it. */
  note?: boolean;
  /** What it looks like at work. Without one it is thinking. */
  shape?: Extract<InkShape, 'loop' | 'search' | 'page' | 'pencil' | 'wave'>;
  /** Milliseconds, as from Date.now(). */
  started?: number;
  ended?: number;
  /** What it found or did. Open while it happens, folded afterwards. */
  children?: ReactNode;
};

export type AgentStepsProps = {
  steps: Step[];
  /** The whole job, while it runs. */
  title: string;
  /** What to say when it is over. */
  result?: string;
  /** Is the agent still working? */
  running: boolean;
  /**
   * It was cut short: a lost connection, or stopped somewhere else. Pressing stop here is remembered by
   * itself. Without this, ticked steps would read as a finished job.
   */
  stopped?: boolean;
  /** All steps are done and it is writing the answer. */
  writing?: boolean;
  /** Fold the steps away when it is over, unless the person has been looking at them. */
  foldWhenDone?: boolean;
  /** How many steps to show. Older finished ones are wound up into one. */
  show?: number;
  onStop?: () => void;
  onRetry?: (step: Step) => void;
};

const MOOD: Partial<Record<InkShape, Mood>> = {
  loop: 'think',
  search: 'search',
  page: 'read',
  pencil: 'write',
  wave: 'think',
};

const seconds = (from?: number, to?: number | null) =>
  from && to ? Math.max(0, Math.round((to - from) / 1000)) : 0;

/** Makes a component look at the clock, only while there is something to time. */

export function AgentSteps({
  steps,
  title,
  result,
  running,
  stopped = false,
  writing = false,
  foldWhenDone = true,
  show = 8,
  onStop,
  onRetry,
}: AgentStepsProps) {
  const [open, setOpen] = useState(true);
  const [byHand, setByHand] = useState<Record<string, boolean>>({});
  const touched = useRef(false);
  const head = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const id = useId();
  const [unwound, setUnwound] = useState(false);
  const [cut, setCut] = useState(false);

  /* A step that failed is only the end of the story if nothing came after it. */
  const latest = steps.findLast((step) => step.status !== 'waiting' && !step.note);

  const failed = !running && latest?.status === 'failed';
  const question = steps.find((step) => step.status === 'asking');
  const asking = !!question;
  const now = question ?? (failed ? latest : steps.findLast((step) => step.status === 'active'));
  const working = running && !asking;
  const over = !running && !failed && !asking;

  const whole =
    over &&
    !stopped &&
    !cut &&
    steps.length > 0 &&
    steps.every((step) => step.status === 'done' || step.status === 'skipped' || step.status === 'failed');

  const time = useNow(working);
  const first = steps.find((step) => step.started)?.started;
  const last = Math.max(0, ...steps.map((step) => step.ended ?? 0));
  const total = seconds(first, working && !(writing && !now) ? time : last || undefined);

  const shape: InkShape = failed
    ? 'cross'
    : asking
      ? 'ask'
      : working
        ? writing && !now
          ? 'pencil'
          : open
            ? 'loop'
            : (now?.shape ?? 'loop')
        : whole
          ? 'check'
          : 'rest';

  const label = failed
    ? latest!.label
    : asking
      ? 'Waiting for you'
      : working
        ? open
          ? title
          : (now?.label ?? (writing ? 'Writing' : title))
        : whole
          ? (result ?? title)
          : 'Stopped';

  const fold = (to: boolean) => {
    if (!to && list.current?.contains(document.activeElement)) head.current?.focus();
    setOpen(to);
  };

  /* A new run starts open. When it is over, the thread is reeled in. */
  useChange(running, () => {
    if (!running) return;
    setByHand({});
    setUnwound(false);
    setCut(false);
    setOpen(true);
  });

  /* A question or a problem is never hidden. */
  useChange(`${asking} ${failed}`, () => {
    if (asking || failed) setOpen(true);
  });

  useEffect(() => {
    if (running) touched.current = false;
  }, [running]);

  useEffect(() => {
    if (!whole || !foldWhenDone) return;

    const timer = setTimeout(() => {
      if (!touched.current) fold(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [whole, foldWhenDone]);

  /* Long jobs: the finished end of the thread is wound up, so the list stays short. */
  let finished = steps.findIndex(
    (step) =>
      step.status === 'waiting' ||
      step.status === 'active' ||
      step.status === 'asking' ||
      step.status === 'stopped',
  );

  if (finished < 0) finished = steps.length;
  const wound = steps.length > show + 1 ? Math.max(0, Math.min(finished - 2, steps.length - show)) : 0;
  const spool = wound > 1 ? wound : 0;
  const rows = spool && !unwound ? steps.slice(spool) : steps;

  /* Rows glide to a new place only when the agent changes its mind about the order. */
  const [turn, setTurn] = useState(0);

  const ids = rows.map((row) => row.id).join('\n');

  useChange(ids, (before) => {
    const was = before.split('\n');
    const now = ids.split('\n');
    const kept = was.filter((value) => now.includes(value));
    if (kept.join() !== now.filter((value) => kept.includes(value)).join()) setTurn(turn + 1);
  });

  return (
    <MotionConfig reducedMotion="user">
      <section
        className="pkm-steps"
        data-state={failed ? 'failed' : asking ? 'asking' : whole ? 'done' : working ? 'working' : 'stopped'}
        aria-label={title}
      >
        <div className="pkm-steps-head">
          <button
            ref={head}
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => {
              touched.current = true;
              fold(!open);
            }}
          >
            <Ink shape={shape} size={18} weight={1.5} />
            <Written className="pkm-steps-title" text={label} />
            <span className="pkm-sr">{label}</span>
            {total > 0 && <Clock value={total} />}
            <motion.svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={glide}
              aria-hidden="true"
            >
              <path
                d="M4 6.25L8 10.25L12 6.25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          </button>
          <AnimatePresence initial={false}>
            {running && onStop && (
              <motion.button
                key="stop"
                type="button"
                className="pkm-steps-stop"
                aria-label="Stop"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                whileTap={{ scale: 0.86 }}
                transition={snap}
                onClick={() => {
                  setCut(true);
                  onStop();
                }}
              >
                <i />
              </motion.button>
            )}
          </AnimatePresence>
          <Strand
            mood={
              failed
                ? 'error'
                : working
                  ? (MOOD[now?.shape ?? (writing && !now ? 'pencil' : 'loop')] ?? 'think')
                  : 'rest'
            }
          />
        </div>
        <span className="pkm-sr" role="status">
          {now ? now.label : over ? label : ''}
        </span>

        <motion.div
          className="pkm-steps-fold"
          id={id}
          inert={!open}
          initial={false}
          animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
          transition={{ ...spring(300, 33), opacity: { duration: open ? 0.2 : 0.3 } }}
        >
          <ol ref={list}>
            <Line className="pkm-top" on={!!steps[0] && steps[0].status !== 'waiting'} />
            <AnimatePresence initial={false}>
              {spool > 0 && (
                <motion.li
                  key="spool"
                  data-status="done"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={glide}
                >
                  <Line className="pkm-in" on />
                  <Line className="pkm-out" on />
                  <button
                    type="button"
                    className="pkm-step"
                    aria-expanded={unwound}
                    onClick={() => {
                      touched.current = true;
                      setUnwound(!unwound);
                    }}
                  >
                    <span className="pkm-node">
                      <Ink shape={unwound ? 'pass' : 'spool'} size={20} weight={1.5} time={0.5} />
                    </span>
                    <span className="pkm-spool" aria-hidden>
                      <Figures value={spool} size={15} weight={1.3} live /> earlier steps
                    </span>
                    <span className="pkm-sr">{spool} earlier steps</span>
                  </button>
                </motion.li>
              )}
              {rows.map((row, i) => {
                const next = rows[i + 1];
                const stuck = failed && row === latest;
                const live = row.status === 'active' || row.status === 'asking' || stuck;
                const shown = !!row.children && row.status !== 'waiting' && (byHand[row.id] ?? live);

                return (
                  <Row
                    key={row.id}
                    step={row}
                    last={i === rows.length - 1}
                    stuck={stuck}
                    order={turn}
                    on={!!next && next.status !== 'waiting'}
                    first={i === 0 && !spool}
                    shown={shown}
                    onRetry={onRetry}
                    toggle={() => {
                      touched.current = true;
                      setByHand((previous) => ({ ...previous, [row.id]: !shown }));
                    }}
                  />
                );
              })}
            </AnimatePresence>
          </ol>
        </motion.div>
      </section>
    </MotionConfig>
  );
}

function Clock({ value }: { value: number }) {
  const minutes = Math.floor(value / 60);

  return (
    <span className="pkm-clock" aria-hidden>
      {minutes > 0 && (
        <>
          <Figures value={minutes} size={13} weight={1.15} live />m{' '}
        </>
      )}
      <Figures value={value % 60} size={13} weight={1.15} live />s
    </span>
  );
}

function Row({
  step: step,
  first,
  last,
  on,
  shown,
  stuck,
  order,
  toggle,
  onRetry,
}: {
  step: Step;
  first: boolean;
  /** It failed, and nothing came after it. */
  stuck: boolean;
  order: number;
  last: boolean;
  /** The thread has gone on to the next step. */
  on: boolean;
  shown: boolean;
  toggle: () => void;
  onRetry?: (s: Step) => void;
}) {
  const begun = step.status !== 'waiting';
  const active = step.status === 'active';
  const tick = useNow(active);
  const id = useId();

  const shape: InkShape | null = {
    waiting: null,
    active: step.shape ?? ('loop' as const),
    asking: 'ask' as const,
    done: step.note ? ('pass' as const) : ('knot' as const),
    failed: 'cross' as const,
    skipped: 'pass' as const,
    stopped: 'rest' as const,
  }[step.status];

  const text = step.status === 'done' ? (step.done ?? step.label) : step.label;
  const time = seconds(step.started, active ? tick : step.ended);
  const can = begun && !!step.children;

  /* At the very end the thread has nowhere to go: a plain tick, or it lies down. */
  const end = last && shape === 'knot' ? 'check' : last && shape === 'pass' ? 'rest' : shape;

  return (
    <motion.li
      layout="position"
      layoutDependency={order}
      data-status={step.status}
      data-note={step.note || undefined}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={glide}
    >
      <Line className={first ? 'pkm-in pkm-first' : 'pkm-in'} on={begun} />
      {!last && <Line className="pkm-out" on={on} />}
      <button
        type="button"
        className="pkm-step"
        disabled={!can}
        aria-expanded={can ? shown : undefined}
        aria-controls={can ? id : undefined}
        onClick={toggle}
      >
        <span className="pkm-node">
          <Ink
            shape={end}
            size={20}
            weight={1.5}
            delay={active ? (first ? 0.2 : 0.52) : 0}
            time={end === 'knot' ? 0.52 : end === 'pass' ? 0.4 : undefined}
          />
        </span>
        <Written className="pkm-step-label" text={text}>
          {text}
          {step.detail && <small>{step.detail}</small>}
        </Written>
        <span className="pkm-sr">
          {text}
          {step.detail && `, ${step.detail}`}
          {
            {
              waiting: ', not started',
              active: ', in progress',
              asking: ', waiting for you',
              done: step.note ? '' : ', done',
              failed: ', failed',
              skipped: ', skipped',
              stopped: ', stopped',
            }[step.status]
          }
        </span>
        {time > 0 && step.status !== 'asking' && <Clock value={time} />}
      </button>
      <AnimatePresence initial={false}>
        {stuck && onRetry && (
          <motion.button
            key="again"
            type="button"
            className="pkm-again"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            whileTap={{ scale: 0.95 }}
            transition={glide}
            onClick={() => onRetry(step)}
          >
            Try again
          </motion.button>
        )}
      </AnimatePresence>
      {can && (
        <motion.div
          id={id}
          className="pkm-more"
          inert={!shown}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: shown ? 'auto' : 0, opacity: shown ? 1 : 0 }}
          transition={{ ...glide, opacity: { duration: shown ? 0.25 : 0.12 } }}
        >
          <div>{step.children}</div>
        </motion.div>
      )}
    </motion.li>
  );
}

const Line = ({ on, className }: { on: boolean; className: string }) => (
  <svg className={'pkm-line ' + className} data-on={on || undefined} aria-hidden="true">
    <line x1="10" x2="10" y1="0" y2="100%" pathLength={1} />
  </svg>
);
