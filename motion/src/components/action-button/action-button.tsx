import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { Written } from '../../foundation/written';
import { glide, useCorner } from '../../foundation/springs';
import './action-button.css';

type State = 'idle' | 'busy' | 'done' | 'failed';

export type ActionButtonProps = {
  /** What it does, in a word or two. */
  children: string;
  /**
   * Return a promise. The tick only comes when it has resolved. Throw an Error to say what went wrong: its
   * message is shown as it is.
   */
  onPress?: (e: MouseEvent<HTMLButtonElement>) => unknown;
  /** While it works. Without words the button draws itself together into a small loop. */
  busy?: string;
  done?: string;
  /** Said when it failed without a message of its own. */
  failed?: string;
  icon?: InkShape;
  tone?: 'ink' | 'soft' | 'danger';
  size?: 'small' | 'medium' | 'large';
  /** As wide as the space it is in. */
  full?: boolean;
  /** Milliseconds until it can be used again. 0 keeps it done. */
  rest?: number;
  /** Steer it yourself, for example from a form library. */
  state?: State;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
};

const SIZES = {
  small: { h: 36, icon: 16, pad: 15 },
  medium: { h: 44, icon: 18, pad: 20 },
  large: { h: 52, icon: 20, pad: 24 },
};

/** One button that tells the whole story: what it does, that it is working, and how it went. */
export function ActionButton({
  children,
  onPress,
  busy,
  done = 'Done',
  failed = 'Didn’t work. Try again',
  icon,
  tone = 'ink',
  size = 'medium',
  full,
  rest = 2400,
  state: given,
  disabled,
  type = 'button',
  className,
}: ActionButtonProps) {
  const corner = useCorner();
  const [own, setOwn] = useState<State>('idle');
  const [problem, setProblem] = useState('');
  const state = given ?? own;
  const now = useRef<State>('idle');
  const alive = useRef(true);
  const timer = useRef(0);
  const box = useRef<HTMLSpanElement>(null);
  const [wide, setWide] = useState<number>();
  const { h, icon: px, pad } = SIZES[size];

  const go = (text: State) => {
    now.current = text;
    if (alive.current) setOwn(text);
  };

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const words =
    state === 'busy'
      ? (busy ?? '')
      : state === 'done'
        ? done
        : state === 'failed'
          ? problem || failed
          : children;

  const mark =
    state === 'busy' ? 'loop' : state === 'done' ? 'check' : state === 'failed' ? 'again' : (icon ?? null);

  useIsoLayoutEffect(() => {
    const element = box.current!;
    const read = () => setWide(element.offsetWidth);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, []);

  const press = async (event: MouseEvent<HTMLButtonElement>) => {
    if (
      state === 'busy' ||
      state === 'done' ||
      (given === undefined && now.current !== 'idle' && now.current !== 'failed')
    ) {
      event.preventDefault();
      return;
    }

    if (!onPress) return;
    let end: State = 'done';

    const say = (reason: unknown) => {
      end = 'failed';
      if (alive.current) setProblem(reason instanceof Error ? reason.message : '');
    };

    try {
      const result = onPress(event);

      if (
        result instanceof Promise ||
        typeof (result as PromiseLike<unknown> | undefined)?.then === 'function'
      ) {
        clearTimeout(timer.current);
        go('busy');
        await result;
      }
    } catch (reason) {
      say(reason);
    }

    clearTimeout(timer.current);
    go(end);
    if (end === 'done' && rest) timer.current = window.setTimeout(() => go('idle'), rest);
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.button
        type={type}
        className={'pkm-press' + (className ? ' ' + className : '')}
        data-tone={tone}
        data-size={size}
        data-state={state}
        data-full={full || undefined}
        disabled={disabled}
        aria-disabled={state === 'busy' || undefined}
        aria-busy={state === 'busy' || undefined}
        style={{ height: h, borderRadius: corner(h / 2) }}
        initial={false}
        animate={full ? { width: words ? '100%' : h } : wide ? { width: wide } : undefined}
        whileTap={disabled || state === 'busy' || state === 'done' ? undefined : { scale: 0.965 }}
        transition={glide}
        onClick={press}
      >
        <span ref={box} className="pkm-press-size" style={{ paddingInline: words ? pad : (h - px) / 2 }}>
          {mark && <i style={{ width: px }} />}
          {words && <span>{words}</span>}
        </span>
        <span
          className="pkm-press-face"
          aria-hidden="true"
          style={{ paddingInline: words ? pad : (h - px) / 2 }}
        >
          <AnimatePresence initial={false}>
            {mark && (
              <motion.span
                key="mark"
                className="pkm-press-mark"
                initial={{ opacity: 0, width: 0, marginInlineEnd: 0 }}
                animate={{ opacity: 1, width: px, marginInlineEnd: words ? 9 : 0 }}
                exit={{ opacity: 0, width: 0, marginInlineEnd: 0 }}
                transition={glide}
              >
                <Ink shape={mark} size={px} weight={size === 'small' ? 1.5 : 1.7} />
              </motion.span>
            )}
          </AnimatePresence>
          <motion.span
            className="pkm-press-words"
            initial={false}
            animate={wide ? { width: words ? wide - 2 * pad - (mark ? px + 9 : 0) : 0 } : undefined}
            transition={glide}
          >
            <span>{words}</span>
            <Written text={words} />
          </motion.span>
        </span>
        <span className="pkm-press-say" aria-live="polite">
          {words || 'Working'}
        </span>
      </motion.button>
    </MotionConfig>
  );
}
