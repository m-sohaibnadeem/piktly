import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useNow } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { Wire, type WireState } from '../../foundation/wire';
import { Fit, Written } from '../../foundation/written';
import { glide, snap, spring } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import './approve-action.css';

export type ActionField = {
  id: string;
  label: string;
  value: string;
  /** The person may change it before saying yes. */
  edit?: boolean;
};

export type ActionStatus = 'asking' | 'working' | 'done' | 'failed' | 'denied' | 'expired';

export type ApproveActionProps = {
  /** The question, with the facts in it: "Send this email to 240 people?" */
  title: string;
  /** While it happens: "Sending to 240 people". */
  doing: string;
  /** Afterwards: "Sent to 240 people". */
  done: string;
  /** When it is refused or runs out of time: "Nothing was sent". */
  undone: string;
  status: ActionStatus;
  error?: string;
  /** Who asks. */
  from?: string;
  /** What it wants to reach. */
  to: { label: string; icon: InkShape };
  /** Why it wants this. */
  why?: string;
  /** Exactly what will be used. What you see here is what `onApprove` gets. */
  fields?: ActionField[];
  /** Anything else to look at first. */
  children?: ReactNode;
  yes?: string;
  no?: string;
  /** For things that hurt if they are wrong: a second press with these words, such as "Yes, pay €1,240". */
  sure?: string;
  /** What cannot be undone, in one line. */
  warning?: string;
  /** Milliseconds in which it can still be stopped. Nothing happens before they are over. 0 turns it off. */
  grace?: number;
  /** How long a yes is good for. The first one is chosen. */
  scopes?: { id: string; label: string; note?: string }[];
  /** A moment, as from Date.now(), after which the question is withdrawn. */
  expires?: number;
  /** false: another question comes first. */
  turn?: boolean;
  onApprove: (answer: { values: Record<string, string>; scope?: string }) => void;
  onDeny: () => void;
  /** After a no: what it should do instead. */
  onInstead?: (text: string) => void;
  onExpire?: () => void;
  /** Ask again, after it failed or ran out of time. */
  onAgain?: () => void;
};

type Phase = 'ask' | 'sure' | 'going' | 'said';
const HOLD = 450; // a press this soon after something changed was meant for what was there before

export function ApproveAction(props: ApproveActionProps) {
  const {
    title,
    doing,
    done,
    undone,
    status,
    error,
    from = 'Your agent',
    to,
    why,
    fields = [],
    children,
    yes = 'Allow',
    no = 'Not now',
    sure,
    warning,
    grace = 5000,
    scopes,
    expires,
    turn = true,
    onAgain,
    onInstead,
  } = props;

  const call = useRef(props);

  useInsertionEffect(() => {
    call.current = props;
  });

  const id = useId();
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>('ask');
  const [since, setSince] = useState(0);
  const [scope, setScope] = useState(scopes?.[0]?.id);
  const [choosing, setChoosing] = useState(false);
  const [told, setTold] = useState('');
  const start = () => Object.fromEntries(fields.map((field) => [field.id, field.value]));
  const [values, setValues] = useState(start);
  const [changed, setChanged] = useState(false);
  const asking = status === 'asking';
  const view = asking ? phase : status;
  const waits = asking && !turn;
  const over = status === 'done' || status === 'denied' || status === 'expired';

  /* When it is over, it folds to one line. You can open it to see what you agreed to. */
  const [open, setOpen] = useState(!over);

  /* The agent changed the question while you were looking at it: your answer was for the old one. */
  const said = JSON.stringify([title, fields, sure, warning, to.label]);

  const armed = useRef(0);

  const arm = () => {
    armed.current = performance.now() + HOLD;
  };

  useChange(said, () => {
    if (asking && phase === 'said') return;
    setValues(start());
    if (!asking) return;
    setPhase('ask');
    setChanged(true);
  });

  useEffect(arm, [said, phase, status, turn]);

  useChange(status, () => {
    if (status === 'asking') {
      setPhase('ask');
      setTold('');
      setOpen(true);
    } else {
      setChoosing(false);
      setChanged(false);
    }
  });

  /* The yes leaves only when the time to undo is over. If the page is closed before that, nothing was
     allowed. */
  const answer = useRef({ values, scope });

  useInsertionEffect(() => {
    answer.current = { values, scope };
  });

  useEffect(() => {
    if (phase !== 'going' || !asking) return;

    const timer = setTimeout(
      () => {
        setPhase('said');
        call.current.onApprove(answer.current);
      },
      Math.max(0, since + grace - Date.now()),
    );

    return () => clearTimeout(timer);
  }, [phase, since, grace, asking]);

  const late = useTime(
    asking && !waits && phase !== 'going' && phase !== 'said' ? expires : undefined,
    useCallback(() => call.current.onExpire?.(), []),
  );

  const left = useTime(phase === 'going' && asking ? since + grace : undefined);

  const empty = fields.find((field) => field.edit && !values[field.id]?.trim());

  const allow = (byHand = false) => {
    if (!asking || waits || empty || performance.now() < armed.current) return;
    if (sure && phase === 'ask' && !byHand) {
      setPhase('sure');
      return;
    }

    setChoosing(false);
    setChanged(false);

    if (grace > 0) {
      setSince(Date.now());
      setPhase('going');
    } else {
      setPhase('said');
      call.current.onApprove(answer.current);
    }
  };

  const refuse = () => {
    if (performance.now() < armed.current) return;
    if (phase === 'going' || phase === 'sure') setPhase('ask');
    else if (phase === 'ask') call.current.onDeny();
  };

  const touched = useRef(false);

  useEffect(() => {
    if (!over) {
      touched.current = false;
      return;
    }

    if (status === 'denied' && onInstead && !told) return;

    const timer = setTimeout(() => {
      if (!touched.current) setOpen(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [over, status, told, !!onInstead]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = open && !waits;
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!shown && inner.current?.contains(document.activeElement)) head.current?.focus();
  }, [shown]);

  const wire: WireState = {
    ask: 'cut',
    sure: 'near',
    going: 'tied',
    said: 'busy',
    working: 'busy',
    done: 'done',
    failed: 'snapped',
    denied: 'reeled',
    expired: 'slack',
  }[view] as WireState;

  const shape: InkShape | null = waits
    ? null
    : (
        {
          ask: 'ask',
          sure: 'ask',
          going: 'loop',
          said: 'loop',
          working: 'loop',
          done: 'check',
          failed: 'cross',
          denied: 'rest',
          expired: 'rest',
        } as const
      )[view];

  const words = {
    ask: title,
    sure: title,
    going: title.replace(/\?$/, ''),
    said: doing,
    working: doing,
    done,
    failed: error ?? 'It didn’t work',
    denied: told ? `You said: ${told}` : undone,
    expired: `Too late. ${undone}`,
  }[view];

  const steady = view === 'ask' || view === 'sure' || view === 'going';

  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && steady && phase !== 'going') {
      event.preventDefault();
      allow();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={root}
        tabIndex={-1}
        className="pkm-approve"
        data-view={waits ? 'waits' : view}
        role="group"
        aria-labelledby={id + 't'}
        onKeyDown={keys}
      >
        <button
          ref={head}
          type="button"
          className="pkm-ap-head"
          disabled={!over}
          aria-expanded={over ? open : undefined}
          aria-controls={over ? id : undefined}
          onClick={() => {
            touched.current = true;
            setOpen(!open);
          }}
        >
          <Ink shape={shape} size={18} weight={1.5} />
          <Written className="pkm-ap-title" text={words} />
          <span className="pkm-ap-ghost" id={id + 't'}>
            {words}
          </span>
          {waits && <small>Next</small>}
          {over && (
            <motion.svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, rotate: open ? 180 : 0 }}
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
          )}
        </button>
        <span className="pkm-sr" role="status">
          {waits
            ? ''
            : view === 'ask'
              ? `${from} asks: ${title}${changed ? ' The question has changed.' : ''}`
              : view === 'sure'
                ? 'Press again to confirm'
                : view === 'going'
                  ? 'Not sent yet. You can still undo it.'
                  : words}
        </span>

        <motion.div
          id={id}
          className="pkm-ap-fold"
          inert={!shown}
          initial={false}
          animate={{ height: shown ? 'auto' : 0, opacity: shown ? 1 : 0 }}
          transition={{ ...spring(300, 33), opacity: { duration: shown ? 0.25 : 0.2 } }}
        >
          <div ref={inner} className="pkm-ap-in">
            <div className="pkm-ap-wire">
              <Wire
                state={wire}
                since={since}
                lasts={grace}
                onJoin={asking && !empty ? () => allow(true) : undefined}
              />
              <span className="pkm-ap-to">
                <Ink
                  shape={view === 'done' ? 'check' : view === 'failed' ? 'cross' : to.icon}
                  size={20}
                  weight={1.5}
                />
              </span>
              <p>
                <span>{from}</span>
                <span>{to.label}</span>
              </p>
            </div>
            <Fold on={changed && asking}>
              <p className="pkm-ap-changed">It changed the question. Please look again.</p>
            </Fold>
            {why && <p className="pkm-ap-why">{why}</p>}
            {fields.length > 0 && (
              <div className="pkm-ap-fields">
                {fields.map((field) => (
                  <Field
                    key={field.id}
                    field={field}
                    value={values[field.id] ?? field.value}
                    locked={!(view === 'ask' || view === 'sure')}
                    onChange={(value) => {
                      setValues((previous) => ({ ...previous, [field.id]: value }));
                      if (phase === 'sure') setPhase('ask');
                    }}
                  />
                ))}
              </div>
            )}
            {children}
            <Fold on={!!warning && (view === 'ask' || view === 'sure' || view === 'going')}>
              <p className="pkm-ap-warn">{warning}</p>
            </Fold>

            <Fold on={steady}>
              <div className="pkm-ap-foot">
                <AnimatePresence initial={false} mode="popLayout">
                  {view === 'going' ? (
                    <motion.span
                      key="left"
                      className="pkm-ap-left"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    >
                      Starts in <Figures value={Math.max(1, left)} size={14} weight={1.35} live />
                    </motion.span>
                  ) : late > 0 && late <= 60 ? (
                    <motion.span
                      key="late"
                      className="pkm-ap-left"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    >
                      Waits <Figures value={late} size={14} weight={1.35} live /> s
                    </motion.span>
                  ) : scopes && scopes.length > 1 ? (
                    <motion.button
                      key="scope"
                      type="button"
                      className="pkm-ap-scope"
                      aria-expanded={choosing}
                      aria-controls={id + 's'}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.08 } }}
                      onClick={() => setChoosing(!choosing)}
                    >
                      <Fit text={scopes.find((item) => item.id === scope)?.label ?? ''} />
                      <svg
                        viewBox="0 0 16 16"
                        width="14"
                        height="14"
                        data-open={choosing || undefined}
                        aria-hidden="true"
                      >
                        <path
                          d="M4 6.25L8 10.25L12 6.25"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </motion.button>
                  ) : (
                    <i key="none" />
                  )}
                </AnimatePresence>
                <AnimatePresence initial={false} mode="popLayout">
                  {view !== 'going' && (
                    <motion.button
                      key="no"
                      layout
                      type="button"
                      className="pkm-ap-no"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
                      whileTap={{ scale: 0.95 }}
                      transition={snap}
                      onClick={refuse}
                    >
                      <Fit text={view === 'sure' ? 'Go back' : no} />
                      <span className="pkm-sr">{view === 'sure' ? 'Go back' : no}</span>
                    </motion.button>
                  )}
                </AnimatePresence>
                <motion.button
                  layout
                  type="button"
                  className="pkm-ap-yes"
                  data-undo={view === 'going' || undefined}
                  disabled={!!empty}
                  whileTap={{ scale: 0.95 }}
                  transition={snap}
                  onClick={() => (view === 'going' ? refuse() : allow())}
                >
                  <motion.span layout="position" transition={snap}>
                    <AnimatePresence initial={false}>
                      {view === 'going' && (
                        <motion.i
                          key="i"
                          initial={{ width: 0, opacity: 0 }}
                          animate={{ width: 24, opacity: 1 }}
                          exit={{ width: 0, opacity: 0 }}
                          transition={snap}
                        >
                          <Ink shape="back" size={16} weight={1.5} />
                        </motion.i>
                      )}
                    </AnimatePresence>
                    <Fit text={view === 'going' ? 'Undo' : view === 'sure' ? sure! : yes} />
                    <span className="pkm-sr">{view === 'going' ? 'Undo' : view === 'sure' ? sure : yes}</span>
                  </motion.span>
                </motion.button>
              </div>
            </Fold>
            {empty && steady && <p className="pkm-ap-empty">Fill in “{empty.label}” first.</p>}
            {scopes && (
              <Fold on={choosing && (view === 'ask' || view === 'sure')} id={id + 's'}>
                <div className="pkm-ap-scopes" role="radiogroup" aria-label="How long is this yes good for?">
                  {scopes.map((item) => (
                    <label key={item.id}>
                      <input
                        type="radio"
                        name={id}
                        checked={scope === item.id}
                        onChange={() => setScope(item.id)}
                        onClick={(event) => {
                          if (event.detail) setTimeout(() => setChoosing(false), 260);
                        }}
                      />
                      <Ink shape={scope === item.id ? 'check' : null} size={16} weight={1.5} />
                      <span>
                        {item.label}
                        {item.note && <small>{item.note}</small>}
                      </span>
                    </label>
                  ))}
                </div>
              </Fold>
            )}
            <Fold on={(view === 'failed' || view === 'expired') && !!onAgain}>
              <div className="pkm-ap-foot">
                <i />
                <button type="button" className="pkm-ap-no" onClick={() => call.current.onAgain?.()}>
                  {view === 'failed' ? 'Try again' : 'Ask me again'}
                </button>
              </div>
            </Fold>
            {onInstead && (
              <Fold on={view === 'denied' && !told}>
                <Instead
                  onSend={(text) => {
                    setTold(text);
                    call.current.onInstead?.(text);
                  }}
                />
              </Fold>
            )}
          </div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}

/** Whole seconds until a moment, and a call when it has come. */
function useTime(until?: number, onOver?: () => void) {
  const now = useNow(until !== undefined, 200, until);

  useEffect(() => {
    if (until === undefined || !onOver) return;
    const timer = setTimeout(onOver, Math.max(0, until - Date.now()));
    return () => clearTimeout(timer);
  }, [until, onOver]);

  return until === undefined || now === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
}

/**
 * A part that opens and closes. If you were in it with the keyboard, you are taken along and not dropped at
 * the top of the page.
 */
function Fold({ on, id, children }: { on: boolean; id?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = box.current!;
    const here = document.activeElement;
    if (on || !here || !element.contains(here)) return;
    const root = element.closest<HTMLElement>('.pkm-approve')!;

    const next = here.matches(':focus-visible')
      ? root.querySelector<HTMLElement>('.pkm-ap-part:not([inert]) :is(input, button):not(:disabled)')
      : null;

    (next ?? root.querySelector<HTMLElement>('.pkm-ap-head:enabled') ?? root).focus({ preventScroll: true });
  }, [on]);

  return (
    <motion.div
      ref={box}
      id={id}
      className="pkm-ap-part"
      inert={!on}
      initial={false}
      animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
      transition={{ ...glide, opacity: { duration: on ? 0.25 : 0.12 } }}
    >
      {children}
    </motion.div>
  );
}

/** One fact. If it may be changed you just write in it: it looks the same before, during and after. */
function Field({
  field: actionField,
  value,
  locked,
  onChange,
}: {
  field: ActionField;
  value: string;
  locked: boolean;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const mine = value !== actionField.value;
  const box = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="pkm-ap-field" data-edit={(actionField.edit && !locked) || undefined}>
      {actionField.edit ? <label htmlFor={id}>{actionField.label}</label> : <span>{actionField.label}</span>}
      <div className="pkm-ap-value">
        <span aria-hidden={actionField.edit || undefined}>
          {value}
          {actionField.edit && '\u200b'}
        </span>
        {actionField.edit && (
          <textarea
            ref={box}
            id={id}
            value={value}
            readOnly={locked}
            rows={1}
            onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                box.current?.blur();
              }
            }}
          />
        )}
        {actionField.edit && <i aria-hidden="true" />}
      </div>
      <AnimatePresence initial={false}>
        {actionField.edit && mine && (
          <motion.span
            key="mine"
            className="pkm-ap-mine"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={glide}
          >
            {locked ? (
              'Changed'
            ) : (
              <button
                type="button"
                onClick={() => {
                  onChange(actionField.value);
                  box.current?.focus();
                }}
              >
                Put back
              </button>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function Instead({ onSend }: { onSend: (t: string) => void }) {
  const [text, set] = useState('');
  const id = useId();

  return (
    <form
      className="pkm-ap-instead"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) onSend(text.trim());
      }}
    >
      <label htmlFor={id} className="pkm-sr">
        What should it do instead?
      </label>
      <input
        id={id}
        value={text}
        onChange={(event) => set(event.target.value)}
        placeholder="What should it do instead?"
        autoComplete="off"
      />
      <button type="submit" aria-label="Tell it" disabled={!text.trim()}>
        <Ink shape={text.trim() ? 'up' : 'rest'} size={18} weight={1.6} />
      </button>
    </form>
  );
}
