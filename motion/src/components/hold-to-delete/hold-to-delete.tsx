import {
  useEffect,
  useImperativeHandle,
  useInsertionEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Ink } from '../../foundation/ink';
import { createReel } from '../../foundation/reel';
import { Fit, Written } from '../../foundation/written';
import { glide, snap, spring, useCorner } from '../../foundation/springs';
import './hold-to-delete.css';

export type HoldToDeleteProps = {
  /** What is deleted. The line goes through these words. */
  name: string;
  /** A quiet second line: "248 photos". */
  note?: ReactNode;
  /** Everything that goes with it. Shown as a card, and crossed out one by one while you hold. */
  loses?: string[];
  /** One sentence above that list. */
  warning?: string;
  /**
   * Called once, when the hold is complete. "Deleted" is only said when the promise has resolved; if it
   * fails, everything comes back out.
   */
  onDelete: () => unknown;
  /** Brings it back. Without it there is no undo. */
  onUndo?: () => unknown;
  /** The row has folded away: take it out of your list. */
  onGone?: () => void;
  /** Milliseconds to hold. Longer for things that matter more. */
  hold?: number;
  /** Milliseconds in which it can be undone. */
  undo?: number;
  /** Only the bin, for lists. */
  compact?: boolean;
  /**
   * Two presses instead of holding, for people who can't or don't want to hold. Screen readers get this by
   * themselves.
   */
  twice?: boolean;
  /** Something in front of the name. */
  icon?: ReactNode;
  label?: string;
  failed?: string;
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
};

type Phase = 'ready' | 'holding' | 'sure' | 'taking' | 'gone' | 'giving' | 'over';
const MOUTH = '18.5px 7px'; // the lid turns on its right end
const HOLD = 450; // a press this soon after something changed was meant for what was there before

export function HoldToDelete({
  name,
  note,
  loses,
  warning,
  onDelete,
  onUndo,
  onGone,
  hold = loses ? 1900 : 1000,
  undo = 6000,
  compact,
  twice,
  icon,
  label = 'Hold to delete',
  failed = 'That didn’t work. It’s still here.',
  disabled,
  ref,
}: HoldToDeleteProps) {
  const corner = useCorner();
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const lid = useRef<SVGGElement>(null);
  const bin = useRef<HTMLSpanElement>(null);
  const drain = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [inside, setInside] = useState(false);
  const [came, setCame] = useState<'fail' | 'undo' | null>(null);
  const [hint, setHint] = useState(false);
  const [trouble, setTrouble] = useState<string>();
  const now = useRef(phase);

  const to = (value: Phase) => {
    now.current = value;
    armed.current = performance.now() + HOLD;
    setPhase(value);
  };

  const armed = useRef(0);
  const call = useRef({ onDelete, onUndo, onGone, hold });

  useInsertionEffect(() => {
    call.current = { onDelete, onUndo, onGone, hold };
  });

  const reel = useRef<ReturnType<typeof createReel>>(null);
  const alive = useRef(true);
  const both = useRef({ sent: false, taken: false });
  const by = useRef<{ id?: number; key?: string; spent?: boolean; mine?: boolean }>({});
  const timer = useRef(0);
  useImperativeHandle(ref, () => root.current!);

  /* It is gone when two things are true: the bin has it, and your server says so. */
  const settle = () => {
    if (both.current.sent && both.current.taken && now.current === 'taking') {
      to('gone');
    }
  };

  const letGo = () => {
    if (now.current !== 'holding') return;
    const short = reel.current!.far() < 0.3;
    reel.current!.release();
    now.current = 'ready';
    setPhase('ready');

    if (short) {
      setHint(true);
      timer.current = window.setTimeout(() => setHint(false), 1600);
    }
  };

  useEffect(() => {
    alive.current = true;

    reel.current = createReel(
      {
        layer: layer.current!,
        line: line.current!,
        bin: bin.current!,
        lid: lid.current!,
        words: () => [...root.current!.querySelectorAll<HTMLElement>('[data-words]')],
      },
      {
        hold: () => call.current.hold,
        full: () => {
          by.current.spent = true;
          both.current = { sent: false, taken: false };
          setInside(false);
          setTrouble(undefined);
          to('taking');

          try {
            navigator.vibrate?.(14);
          } catch {
            /* not allowed here */
          }

          new Promise((ok) => ok(call.current.onDelete())).then(
            () => {
              both.current.sent = true;
              if (alive.current) settle();
            },
            () => {
              if (!alive.current) return;
              setTrouble(failed);
              setCame('fail');
              to('giving');
              reel.current?.give();
            },
          );
        },

        taken: () => {
          both.current.taken = true;
          setInside(true);
          settle();
        },
        given: () => setInside(false),
        rest: () => {
          if (now.current === 'giving') {
            setCame(null);
            to('ready');
          }
        },
      },
    );

    const away = () => {
      if (document.hidden || !document.hasFocus()) letGo();
    };

    const loose = (event: globalThis.PointerEvent) => {
      if (!by.current.key && by.current.id === event.pointerId) letGo();
    };

    addEventListener('pointerup', loose);
    addEventListener('pointercancel', loose);
    addEventListener('blur', away);
    document.addEventListener('visibilitychange', away);

    return () => {
      alive.current = false;
      reel.current?.end();
      clearTimeout(timer.current);
      removeEventListener('pointerup', loose);
      removeEventListener('pointercancel', loose);
      removeEventListener('blur', away);
      document.removeEventListener('visibilitychange', away);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = () => {
    if (now.current !== 'gone') return;
    const element = root.current!;

    if (element.contains(document.activeElement)) {
      const all = [...document.querySelectorAll<HTMLElement>('.pkm-hold-button:not(:disabled)')].filter(
        (target) => target === button.current || !target.closest('[inert]'),
      );

      const i = all.indexOf(button.current!);
      (all[i + 1] ?? all[i - 1])?.focus({ preventScroll: true });
    }

    to('over');
  };

  /* The time to undo is the line you see. While the keyboard is on Undo it waits for you. */
  const [waits, setWaits] = useState(false);

  const run = useRef<Animation>(null);

  useEffect(() => {
    if (phase !== 'gone') return;
    if (!onUndo) {
      const t = setTimeout(() => leave(), 1100);
      return () => clearTimeout(t);
    }

    const animation = drain.current!.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: undo,
      fill: 'both',
    });

    run.current = animation;
    animation.onfinish = () => leave();

    if (button.current?.matches(':focus-visible')) {
      animation.pause();
      setWaits(true);
    }

    return () => {
      animation.onfinish = null;
      animation.pause();
      run.current = null;
      setWaits(false);
    };
  }, [phase, !!onUndo, undo]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = () => {
    if (disabled || (now.current !== 'ready' && now.current !== 'sure') || performance.now() < armed.current)
      return false;
    if (!reel.current!.press()) return false;
    clearTimeout(timer.current);
    setHint(false);
    setTrouble(undefined);
    now.current = 'holding';
    setPhase('holding');
    return true;
  };

  const two = () => {
    if (disabled || performance.now() < armed.current) return;
    if (now.current === 'ready') {
      to('sure');
      clearTimeout(timer.current);

      timer.current = window.setTimeout(() => {
        if (now.current === 'sure') to('ready');
      }, 5000);
    } else if (now.current === 'sure') {
      clearTimeout(timer.current);
      reel.current!.all();
    }
  };

  const back = async () => {
    if (now.current !== 'gone' || performance.now() < armed.current) return;
    to('giving');
    setTrouble(undefined);

    try {
      await call.current.onUndo?.();
    } catch {
      if (alive.current) {
        setTrouble('It couldn’t be brought back.');
        to('gone');
      }

      return;
    }

    if (alive.current) {
      setCame('undo');

      if (loses) timer.current = window.setTimeout(() => reel.current?.give(), 340);
      else reel.current?.give();
    }
  };

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button) return;
    by.current = { id: event.pointerId, mine: true };
    if (twice || now.current === 'gone') return;
    if (begin())
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* already let go: the window hears it */
      }
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (now.current !== 'holding' || by.current.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const far = 44;

    if (
      event.clientX < rect.left - far ||
      event.clientX > rect.right + far ||
      event.clientY < rect.top - far ||
      event.clientY > rect.bottom + far
    )
      letGo();
  };

  const up = (event: PointerEvent<HTMLButtonElement>) => {
    if (by.current.id !== event.pointerId) return;
    if (!by.current.key) letGo();
    const mine = by.current;

    setTimeout(() => {
      mine.mine = false;
      mine.spent = false;
    }, 60);
  };

  const press = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape' && now.current === 'holding') {
      letGo();
      by.current.spent = true;
      return;
    }

    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (by.current.spent || event.repeat) {
      event.preventDefault();
      return;
    }

    if (twice || now.current === 'gone') return;
    event.preventDefault();
    by.current = { key: event.key };
    begin();
  };

  const lift = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (by.current.key || by.current.spent) event.preventDefault();
    letGo();
    by.current = {};
  };

  const click = (event: MouseEvent<HTMLButtonElement>) => {
    if (by.current.spent) {
      event.preventDefault();
      return;
    }

    if (now.current === 'gone') {
      void back();
      return;
    }

    if (twice || !by.current.mine) two();
  };

  const undoing = (phase === 'gone' || (phase === 'giving' && came !== 'fail')) && !!onUndo;

  const words =
    phase === 'holding' || hint
      ? 'Keep holding'
      : phase === 'sure'
        ? 'Press again'
        : phase === 'taking'
          ? 'Deleting'
          : undoing
            ? 'Undo'
            : phase === 'gone' || phase === 'over'
              ? 'Deleted'
              : twice
                ? 'Delete'
                : label;

  const empty = inside && phase !== 'ready';
  const small = compact && !undoing && phase !== 'sure';

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={root}
        className="pkm-hold"
        data-phase={phase}
        data-card={loses ? '' : undefined}
        data-inside={empty || undefined}
        role="group"
        aria-label={name}
        inert={phase === 'over'}
        initial={false}
        animate={phase === 'over' ? { height: 0, opacity: 0 } : { height: 'auto', opacity: 1 }}
        transition={{ ...glide, opacity: { duration: 0.16 } }}
        onAnimationComplete={() => {
          if (now.current === 'over') call.current.onGone?.();
        }}
      >
        <div className="pkm-hold-in">
          {icon && <span className="pkm-hold-icon">{icon}</span>}
          <div className="pkm-hold-what">
            <p className="pkm-hold-name">
              <span data-words="">{name}</span>
            </p>
            {(note || trouble) && (
              <p className="pkm-hold-note" data-trouble={trouble ? '' : undefined}>
                <span className="pkm-hold-size">{trouble ?? note}</span>
                <Written text={trouble ?? 'note'}>{trouble ?? note}</Written>
              </p>
            )}
            <AnimatePresence>
              {empty && phase !== 'taking' && !came && (
                <motion.p
                  key="gone"
                  className="pkm-hold-gone"
                  data-trouble={trouble ? '' : undefined}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                >
                  <Written text={trouble && phase === 'gone' ? trouble : 'Deleted'} />
                  {onUndo && <i ref={drain} data-waits={waits || undefined} />}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          {loses && (
            <motion.div
              className="pkm-hold-loses"
              initial={false}
              animate={{
                height: phase === 'gone' || phase === 'over' || (phase === 'giving' && !came) ? 0 : 'auto',
              }}
              transition={spring(300, 34)}
            >
              <div>
                {warning && <p className="pkm-hold-warn">{warning}</p>}
                <ul>
                  {loses.map((lose) => (
                    <li key={lose}>
                      <span data-words="">{lose}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
          <motion.button
            ref={button}
            layout
            type="button"
            className="pkm-hold-button"
            data-small={small || undefined}
            data-undo={undoing || undefined}
            disabled={disabled}
            aria-label={
              undoing
                ? `Undo, bring back ${name}`
                : phase === 'sure'
                  ? `Press again to delete ${name}`
                  : `${twice ? 'Delete' : label} ${name}`
            }
            aria-disabled={phase === 'taking' || phase === 'giving' || undefined}
            style={{ borderRadius: corner(20) }}
            whileTap={{ scale: 0.97 }}
            transition={snap}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
            onKeyDown={press}
            onKeyUp={lift}
            onClick={click}
            onBlur={() => {
              letGo();
              by.current = {};

              if (run.current?.playState === 'paused') {
                run.current.play();
                setWaits(false);
              }
            }}
            onFocus={(event) => {
              if (run.current && event.currentTarget.matches(':focus-visible')) {
                run.current.pause();
                setWaits(true);
              }
            }}
            onContextMenu={(event) => {
              if (now.current === 'holding') event.preventDefault();
            }}
          >
            <motion.span layout="position" className="pkm-hold-face" transition={snap}>
              <span ref={bin} className="pkm-hold-bin">
                <Ink
                  shape={
                    undoing
                      ? 'back'
                      : phase === 'taking' && inside
                        ? 'loop'
                        : phase === 'gone' || phase === 'over'
                          ? 'check'
                          : 'bin'
                  }
                  size={18}
                  weight={1.5}
                />
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6.25 7L7 18A1.75 1.75 0 0 0 8.75 19.5H15.25A1.75 1.75 0 0 0 17 18L17.75 7" />
                  <g ref={lid} style={{ transformOrigin: MOUTH }}>
                    <path d="M5 7H19M9 7V5.5A1 1 0 0 1 10 4.5H14A1 1 0 0 1 15 5.5V7" />
                  </g>
                </svg>
              </span>
              {!small && (
                <span className="pkm-hold-words">
                  {!undoing && phase !== 'gone' && phase !== 'over' && (
                    <span className="pkm-hold-widest" aria-hidden="true">
                      <span>{twice ? 'Delete' : label}</span>
                      <span>Keep holding</span>
                      <span>Press again</span>
                    </span>
                  )}
                  <Fit text={words} />
                </span>
              )}
            </motion.span>
          </motion.button>
          <div ref={layer} className="pkm-hold-line" aria-hidden="true">
            <svg
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path ref={line} />
            </svg>
          </div>
        </div>
        <span className="pkm-sr" role="status">
          {phase === 'sure'
            ? 'Press again to delete'
            : phase === 'gone' || phase === 'over'
              ? (trouble ?? `${name} was deleted.${onUndo ? ' You can undo this.' : ''}`)
              : (trouble ?? (hint ? `Keep holding to delete ${name}` : ''))}
        </span>
      </motion.div>
    </MotionConfig>
  );
}
