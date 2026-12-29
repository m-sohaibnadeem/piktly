import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect, useNow } from '../../foundation/clock';
import { Figures } from '../../foundation/numeral';
import { glide, snap } from '../../foundation/springs';
import { Thread } from '../../foundation/thread';
import { Fit } from '../../foundation/written';
import { TICK, clean, codeIn, drawn } from './marks';
import './one-time-code.css';

const WORDS = {
  checking: 'Checking',
  done: 'Confirmed',
  wrong: 'That code isn’t right',
  resend: 'Send a new code',
  soon: 'New code in',
  seconds: 's',
  sending: 'Sending',
  sent: 'A new code is on its way',
  notSent: 'That didn’t work',
};

export type OneTimeCodeWords = Partial<typeof WORDS>;

export type OneTimeCodeProps = {
  /**
   * Called when the last place is filled. Return a promise: the tick comes only when it has resolved. Throw
   * an Error if the code is wrong: its message is shown.
   */
  onComplete?: (code: string, signal: AbortSignal) => unknown;
  onChange?: (code: string) => void;
  length?: number;
  /** How many stand together. 0 for no gaps. */
  group?: number;
  /** Letters too, not only digits. */
  letters?: boolean;
  /** Where the code is: "It is in your mail". */
  hint?: string;
  /** Sends another one. */
  onResend?: () => unknown;
  /** Seconds before that can be asked for. */
  wait?: number;
  label?: string;
  name?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  words?: OneTimeCodeWords;
  className?: string;
};

type State = 'idle' | 'checking' | 'wrong' | 'done';
const CELL = 44;
const GAP = 14;
const SIDE = 14;
const TALL = 36;

/**
 * Every place is a line lying down. A digit is that same line, pulled up. When the code is right, all of
 * them run together into one tick.
 */
export function OneTimeCode({
  onComplete,
  onChange,
  length = 6,
  group = length % 3 === 0 ? 3 : length === 8 ? 4 : 0,
  letters,
  hint = '',
  onResend,
  wait = 30,
  label = 'One-time code',
  name,
  autoFocus,
  disabled,
  words,
  className,
}: OneTimeCodeProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [code, setCode] = useState('');
  const [shown, setShown] = useState<string[]>([]);
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState('');
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [bump, setBump] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const next = useRef<[number, number] | null>(null);
  const run = useRef<AbortController | null>(null);
  const fall = useRef(0);

  /* What is drawn goes after what is typed, one place at a time: a pasted code is written, not dropped. */
  useEffect(() => {
    const places = Array.from({ length }, (_, i) => i);

    const off = (now: string[]) => {
      const add = places.filter((i) => code[i] !== undefined && now[i] !== code[i]);
      return add.length ? add : places.filter((i) => code[i] === undefined && now[i] !== undefined).reverse();
    };

    let timer = 0;

    const step = () =>
      setShown((now) => {
        const todo = off(now);
        if (!todo.length) return now;
        const out = [...now];

        for (const i of calm ? todo : todo.slice(0, 1)) {
          if (code[i] === undefined) delete out[i];
          else out[i] = code[i];
        }

        return out;
      });

    step();

    if (!calm) {
      let n = length;

      timer = window.setInterval(() => {
        step();
        if (--n <= 0) clearInterval(timer);
      }, 48);
    }

    return () => clearInterval(timer);
  }, [code, length, calm]);

  const call = useRef({ onComplete, onChange, onResend });

  useEffect(() => {
    call.current = { onComplete, onChange, onResend };
  });

  useEffect(
    () => () => {
      run.current?.abort();
      clearTimeout(fall.current);
    },
    [],
  );

  const put = useCallback((value: string, at?: [number, number]) => {
    setCode((old) => {
      if (old !== value) queueMicrotask(() => call.current.onChange?.(value));
      return value;
    });

    if (at) next.current = at;
  }, []);

  const check = async (value: string) => {
    const mine = new AbortController();
    run.current = mine;
    let back: unknown;

    const wrong = (reason: unknown) => {
      if (mine.signal.aborted) return;
      run.current = null;
      setError(reason instanceof Error && reason.message ? reason.message : labels.wrong);
      setState('wrong');
      clearTimeout(fall.current);
      fall.current = window.setTimeout(() => put('', [0, 0]), calm ? 0 : 620);
    };

    try {
      back = call.current.onComplete?.(value, mine.signal);
    } catch (reason) {
      wrong(reason);
      return;
    }

    if (!(back instanceof Promise)) {
      run.current = null;
      return;
    }

    setState('checking');

    try {
      await back;

      if (!mine.signal.aborted) {
        run.current = null;
        setState('done');
        setError('');
      }
    } catch (reason) {
      wrong(reason);
    }
  };

  const change = (value: string, at?: [number, number]) => {
    if (state === 'done' || disabled) return;
    run.current?.abort();
    run.current = null;
    clearTimeout(fall.current);
    setState('idle');
    if (value) setError('');
    if (value !== code || at) put(value, at);
    if (value.length === length && value !== code) void check(value);
  };

  /* The real field lies over it, so that paste, the code from a message, and keyboards of every kind just work. */
  const settle = () => {
    const input = field.current;

    if (!input || document.activeElement !== input) {
      setSel(null);
      return;
    }

    let a = input.selectionStart ?? 0;
    let b = input.selectionEnd ?? 0;
    const count = input.value.length;

    if (a === b && count) {
      if (a < count) b = a + 1;
      else if (count === length) a = count - 1;
      if (a !== b) input.setSelectionRange(a, b);
    }

    setSel((previous) => (previous && previous[0] === a && previous[1] === b ? previous : [a, b]));
  };

  const settled = useRef(settle);

  useEffect(() => {
    settled.current = settle;
  });

  useEffect(() => {
    const on = () => settled.current();
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, []);

  useIsoLayoutEffect(() => {
    const input = field.current!;
    const at = next.current;
    next.current = null;

    if (document.activeElement === input) {
      if (at) input.setSelectionRange(at[0], at[1]);
      settled.current();
    }
  }, [code]);

  const go = (i: number) => {
    const input = field.current!;
    const a = Math.max(0, Math.min(code.length === length ? length - 1 : code.length, i));
    input.setSelectionRange(a, Math.min(code.length, a + 1));
    settle();
  };

  const keys = (event: KeyboardEvent) => {
    if (state === 'done') return;
    const a = sel?.[0] ?? 0;
    const one = sel ? sel[1] - sel[0] === 1 : false;
    const key = event.key;
    const plain = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

    if (
      plain &&
      (key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'Home' ||
        key === 'End')
    ) {
      event.preventDefault();

      go(
        key === 'Home' ? 0 : key === 'End' ? length : a + (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1),
      );
    } else if (plain && key === 'Backspace' && one && a < code.length - 1) {
      event.preventDefault();
      const previous = Math.max(0, a - 1);
      change(code.slice(0, a) + code.slice(a + 1), [previous, previous]);
    } else if (
      key === 'Enter' &&
      code.length === length &&
      state === 'idle' &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void check(code);
    }
  };

  const typed = (raw: string) => {
    const value = clean(raw, letters).slice(0, length);

    if (value === code && raw !== code) {
      setBump((previous) => previous + 1);
      const at = sel;
      if (at) requestAnimationFrame(() => go(at[0]));
    }

    const inside = field.current!.selectionStart ?? value.length;
    change(value, [Math.min(inside, value.length), Math.min(inside, value.length)]);
  };

  const paste = (event: ClipboardEvent) => {
    event.preventDefault();
    const text = event.clipboardData.getData('text');
    const all = clean(text, letters);

    if (!all) {
      setBump((previous) => previous + 1);
      return;
    }

    const value =
      all.length >= length
        ? codeIn(text, length, letters)
        : (code.slice(0, sel?.[0] ?? code.length) + all + code.slice(sel?.[1] ?? code.length)).slice(
            0,
            length,
          );

    const at = Math.min(value.length, all.length >= length ? length : (sel?.[0] ?? 0) + all.length);
    change(value, [at, at]);
  };

  /* Another code. */
  const [send, setSend] = useState<'none' | 'busy' | 'sent' | 'bad'>('none');

  const ticking = !!onResend && state !== 'done';
  const [since, setSince] = useState<number | null>(null);
  const now = useNow(ticking, 250, since);
  if (since === null && now !== null) setSince(now);

  const left = Math.min(
    wait,
    Math.max(0, Math.ceil(wait - (now !== null && since !== null ? now - since : 0) / 1000)),
  );

  const again = async () => {
    if (left > 0 || send === 'busy') return;
    setSend('busy');
    setError('');

    try {
      await call.current.onResend!();
      setSend('sent');
      setSince(Date.now());
      run.current?.abort();
      run.current = null;
      setState('idle');
      put('', [0, 0]);
    } catch (reason) {
      setSend('bad');
      setError(reason instanceof Error && reason.message ? reason.message : labels.notSent);
    }

    field.current?.focus({ preventScroll: true });
  };

  const [size, setSize] = useState({ w: 0, foot: 44, word: 80, rtl: false });

  useIsoLayoutEffect(() => {
    const read = () =>
      setSize((previous) => {
        const item = {
          w: root.current!.offsetWidth,
          foot: foot.current?.offsetHeight ?? 0,
          word: word.current!.offsetWidth,
          rtl: getComputedStyle(root.current!).direction === 'rtl',
        };

        return item.w === previous.w &&
          item.rtl === previous.rtl &&
          item.foot === previous.foot &&
          item.word === previous.word
          ? previous
          : item;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(root.current!);
    resizeObserver.observe(word.current!);
    if (foot.current) resizeObserver.observe(foot.current);
    return () => resizeObserver.disconnect();
  }, []);

  const gaps = group ? Math.ceil(length / group) - 1 : 0;
  const need = length * CELL + gaps * GAP + SIDE * 2;
  const wide = size.w ? Math.min(need, size.w) : need;
  const cell = (wide - gaps * GAP - SIDE * 2) / length;
  const place = (i: number) => SIDE + i * cell + (group ? Math.floor(i / group) : 0) * GAP;
  const done = state === 'done';
  const pill = 16 + 21 + 8 + size.word + 20;
  const tall = 74 + size.foot;
  const at = sel ? Math.min(length - 1, sel[0]) : 0;

  const active =
    !!sel &&
    !done &&
    !disabled &&
    state !== 'checking' &&
    !(state === 'wrong' && code.length === length) &&
    sel[1] - sel[0] < 2;

  const says =
    error ||
    (state === 'checking'
      ? labels.checking
      : send === 'busy'
        ? labels.sending
        : send === 'sent'
          ? labels.sent
          : hint);

  const flow = calm || !size.w ? { duration: 0 } : glide;
  const bad = !!error;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-otc' + (className ? ' ' + className : '')}
        data-state={state}
        data-off={disabled || undefined}
        style={{ maxWidth: need, minHeight: tall }}
        role="group"
        aria-label={label}
      >
        <span ref={word} className="pkm-otc-size" aria-hidden="true">
          {labels.done}
        </span>
        <motion.div
          className="pkm-otc-card"
          initial={false}
          animate={{
            width: size.w ? (done ? pill : wide) : '100%',
            height: done ? 48 : tall,
            '--_c': done ? 24 : 22,
          }}
          transition={done && !calm ? { ...glide, delay: 0.1 } : flow}
        >
          <div className="pkm-otc-in" style={{ width: wide, marginInlineStart: -wide / 2 }}>
            <div className="pkm-otc-code" dir="ltr" aria-hidden="true">
              {Array.from({ length }, (_, i) => {
                const letter = shown[i];
                const on = sel && sel[1] - sel[0] > 1 && i >= sel[0] && i < sel[1];

                return (
                  <motion.span
                    key={i}
                    className="pkm-otc-place"
                    data-full={letter !== undefined || undefined}
                    data-on={on || undefined}
                    style={{ width: cell }}
                    initial={false}
                    animate={
                      done
                        ? { x: wide / 2 + (pill / 2 - 26.5) * (size.rtl ? 1 : -1) - cell / 2, y: -10 }
                        : { x: place(i), y: 0 }
                    }
                    transition={
                      done && !calm ? { ...glide, delay: Math.abs(i - (length - 1) / 2) * 0.018 } : flow
                    }
                  >
                    <span style={{ animationDelay: `${i * 0.09}s` }}>
                      <Thread
                        d={done ? TICK : drawn(letter)}
                        viewBox="0 0 14 24"
                        width={(TALL * 14) / 24}
                        height={TALL}
                        stroke={done ? 1.25 : letter === undefined ? 1 : 1.45}
                        live
                      />
                    </span>
                  </motion.span>
                );
              })}
              <motion.i
                className="pkm-otc-here"
                initial={false}
                animate={{ x: place(at) + cell / 2 - 11, opacity: active ? 1 : 0, scaleX: active ? 1 : 0.2 }}
                transition={calm ? { duration: 0 } : { ...snap, opacity: { duration: 0.1 } }}
              >
                <b key={bump} data-no={bump > 0 || undefined}>
                  <i key={at + code} />
                </b>
              </motion.i>
            </div>
            <AnimatePresence initial={false}>
              {done && (
                <motion.span
                  key="done"
                  className="pkm-otc-done"
                  aria-hidden="true"
                  style={{ insetInlineStart: wide / 2 - pill / 2 + 45 }}
                  initial={{ opacity: 0, x: size.rtl ? 18 : -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={calm ? { duration: 0 } : { ...glide, delay: 0.24 }}
                >
                  {labels.done}
                </motion.span>
              )}
            </AnimatePresence>
            <input
              ref={field}
              type="text"
              name={name}
              dir="ltr"
              inputMode={letters ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              autoCapitalize={letters ? 'characters' : 'off'}
              autoCorrect="off"
              spellCheck={false}
              aria-label={label}
              aria-describedby={id + 'f'}
              aria-invalid={bad || undefined}
              autoFocus={autoFocus}
              disabled={disabled}
              readOnly={done}
              value={code}
              onChange={(event) => typed(event.target.value)}
              onPaste={paste}
              onKeyDown={keys}
              onFocus={() => {
                const count = code.length;

                requestAnimationFrame(() => {
                  if (
                    field.current?.selectionStart === 0 &&
                    field.current.selectionEnd === count &&
                    count > 1
                  )
                    go(count);
                  else settled.current();
                });
              }}
              onBlur={() => setSel(null)}
              onClick={(event) => {
                if (done) return;
                const rect = event.currentTarget.getBoundingClientRect();
                const x = event.clientX - rect.left;
                let i = 0;
                while (i < length - 1 && x > place(i) + cell + (place(i + 1) - place(i) - cell) / 2) i++;
                go(i);
              }}
            />
            <motion.div
              ref={foot}
              className="pkm-otc-foot"
              initial={false}
              animate={{ opacity: done ? 0 : 1, y: done ? -30 : 0 }}
              transition={calm ? { duration: 0 } : { duration: 0.15 }}
              inert={done}
            >
              <span className="pkm-otc-note" data-bad={bad || undefined} aria-hidden="true">
                <Fit text={says} />
              </span>
              {onResend &&
                (left > 0 ? (
                  <span className="pkm-otc-soon">
                    {labels.soon} <Figures value={left} size={14.5} weight={1.3} /> {labels.seconds}
                  </span>
                ) : (
                  <button type="button" disabled={send === 'busy'} onClick={again}>
                    {labels.resend}
                  </button>
                ))}
            </motion.div>
          </div>
        </motion.div>
        <span className="pkm-sr" id={id + 'f'} role="status">
          {done ? labels.done : says}
        </span>
      </div>
    </MotionConfig>
  );
}
