import {
  useEffect,
  useId,
  useInsertionEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { Fit, Written } from '../../foundation/written';
import { glide, snap, useCorner } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import { checkEmail, inboxOf, meantDomain } from './check-email';
import { Postmark, Rule, Stamp } from './post';
import './email-sign-up.css';

export type EmailSignUpProps = {
  /**
   * Called once with the address. The postmark only comes down when the promise has resolved. Throw an
   * Error to say what went wrong: its message is shown as it is.
   */
  onJoin: (email: string, more: { bot: boolean }) => unknown;
  /** Where a letter says who it is from: what people sign up for. */
  title?: ReactNode;
  text?: ReactNode;
  /** Your own picture on the stamp, 4 wide and 5 high. */
  stamp?: ReactNode;
  /** Send the mail once more. Without it there is no "Send again". */
  onAgain?: (email: string) => unknown;
  /** Seconds before it can be sent again. */
  wait?: number;
  /** The words in the button, at rest, at work and after. */
  button?: string;
  busy?: string;
  joined?: string;
  label?: string;
  placeholder?: string;
  /** Above the address, before and after. */
  to?: string;
  done?: string;
  /** A quiet line at the bottom: what you will send, how to leave. */
  note?: ReactNode;
  /** The same place, once it worked and there is no "Send again". */
  after?: string;
  /** Offer to open Gmail, Outlook and others. Turn it off if you don't send a mail right away. */
  inbox?: boolean;
  /** Said when it failed without a message of its own. */
  failed?: string;
  defaultEmail?: string;
  /** Where the form goes before your JavaScript has loaded. */
  action?: string;
};

type Trouble = { text: string; from?: number; to?: number };

/**
 * An envelope. You write your address on it, the stamp lands when it could arrive, and the postmark when it
 * has been sent.
 */
export function EmailSignUp({
  onJoin,
  title,
  text,
  stamp,
  onAgain,
  wait = 30,
  button = 'Join',
  busy = 'Joining',
  joined = 'Joined',
  label = 'Email address',
  placeholder = 'you@example.com',
  to = 'To',
  done = 'On its way to',
  note,
  after = 'Check your inbox.',
  inbox = true,
  failed = 'That didn’t work. Your address is still here.',
  defaultEmail = '',
  action,
}: EmailSignUpProps) {
  const corner = useCorner();
  const [phase, setPhase] = useState<'edit' | 'sending' | 'sent'>('edit');
  const [email, setEmail] = useState(defaultEmail);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [tries, setTries] = useState(0);
  const [meant, setMeant] = useState<string | null>(null);
  const [fixing, setFixing] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [wrong, setWrong] = useState<{ x: number; w: number } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const sizer = useRef<HTMLSpanElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const id = useId();
  const now = useRef(phase);
  const alive = useRef(true);
  const timer = useRef(0);
  const call = useRef({ onJoin, onAgain });

  useInsertionEffect(() => {
    call.current = { onJoin, onAgain };
  });

  const go = (part: typeof phase) => {
    now.current = part;
    setPhase(part);
  };

  const clean = email.trim();
  const good = !checkEmail(clean);
  const box = phase === 'sent' && inbox ? inboxOf(clean) : null;
  const atSign = email.lastIndexOf('@') + 1;

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  /* A long address is written smaller, so you can always see all of it. */
  const measure = () => {
    if (!form.current || !input.current || !sizer.current) return;
    const element = input.current!;
    const target = sizer.current!;
    const big = parseFloat(getComputedStyle(form.current!).getPropertyValue('--_big'));
    const w = target.offsetWidth / 100;
    const size = Math.max(16, Math.min(big, (element.clientWidth - 3) / (w || 1)));
    place.current!.style.setProperty('--_size', size.toFixed(2) + 'px');
  };

  const read = useRef(() => {});

  useInsertionEffect(() => {
    read.current = () => {
      if (!input.current) return;
      measure();

      if (!trouble || trouble.from === undefined || phase !== 'edit') {
        setWrong(null);
        return;
      }

      const element = input.current!;
      const childNode = sizer.current!.firstChild;
      const size = parseFloat(place.current!.style.getPropertyValue('--_size')) / 100;
      const range = document.createRange();

      const x = (count: number) => {
        if (!childNode) return 0;
        range.setStart(childNode, 0);
        range.setEnd(childNode, Math.min(count, email.length));
        return range.getBoundingClientRect().width * size;
      };

      const all = x(email.length);

      const start =
        getComputedStyle(element).textAlign === 'right' || getComputedStyle(form.current!).direction === 'rtl'
          ? element.clientWidth - all
          : 0;

      const a = x(trouble.from);
      const b = x(trouble.to!);
      const w = Math.max(22, b - a + 6);

      setWrong({
        x: Math.max(
          0,
          Math.min(start + (b > a ? (a + b - w) / 2 : a), element.clientWidth + element.scrollLeft - w) -
            element.scrollLeft,
        ),
        w,
      });
    };
  });

  useIsoLayoutEffect(() => {
    read.current();
  }, [email, trouble, phase]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => read.current());
    resizeObserver.observe(input.current!);
    document.fonts?.ready.then(() => alive.current && read.current());
    return () => resizeObserver.disconnect();
  }, []);

  /* The envelope gives way under the stamp and the postmark. */
  const rx = useMotionValue(0);

  const ry = useMotionValue(0);

  const thud = (count: number) => {
    if (!form.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const side = getComputedStyle(form.current!).direction === 'rtl' ? -1 : 1;
    const item = { ...glide, damping: 17 } as const;
    animate(rx, 0, { ...item, velocity: count * 1.1 });
    animate(ry, 0, { ...item, velocity: count * side });
  };

  useEffect(() => {
    const t = setTimeout(() => setStuck(good), good ? 140 : 380);
    return () => clearTimeout(t);
  }, [good]);

  /* A slip in the address is only mentioned when you pause. */
  useChange(`${phase} ${clean}`, () => setMeant(null));

  useEffect(() => {
    if (phase !== 'edit') return;
    const t = setTimeout(() => setMeant(meantDomain(clean)), 550);
    return () => clearTimeout(t);
  }, [clean, phase]);

  const write = (value: string) => {
    const next = /^\s*mailto:/i.test(value) ? value.replace(/^\s*mailto:/i, '').split('?')[0] : value;
    setEmail(next.replace(/^\s+/, ''));

    if (trouble) {
      const still = trouble.from === undefined ? null : checkEmail(next.trim());
      setTrouble(still && still.text === trouble.text ? { ...still } : null);
    }
  };

  const fix = (home: string) => {
    const at = clean.lastIndexOf('@');
    setFixing(clean.slice(at + 1));
    setEmail(clean.slice(0, at + 1) + home);
    setMeant(null);
    requestAnimationFrame(() => requestAnimationFrame(() => setFixing(home)));

    timer.current = window.setTimeout(() => {
      setFixing(null);
      input.current?.focus();
    }, 620);
  };

  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (now.current !== 'edit' || fixing !== null) return;
    const bad = checkEmail(clean);
    setTries((previous) => previous + 1);
    setEmail(clean);
    const element = input.current!;

    if (bad) {
      setTrouble({ ...bad });
      element.focus();
      requestAnimationFrame(() => element.setSelectionRange(bad.to, bad.to));
      return;
    }

    setTrouble(null);
    setStuck(true);
    go('sending');
    const t0 = performance.now();
    let wentWrong: Trouble | null = null;

    try {
      await call.current.onJoin(clean, { bot: !!trap.current?.value });
    } catch (reason) {
      wentWrong = { text: reason instanceof Error && reason.message ? reason.message : failed };
    }

    await new Promise((resolve) => {
      timer.current = window.setTimeout(resolve, Math.max(0, 620 - (performance.now() - t0)));
    });

    if (!alive.current) return; /* long enough to see that something was sent */
    const mine = form.current?.contains(document.activeElement);

    if (wentWrong) {
      setTrouble(wentWrong);
      go('edit');
      if (mine) element.focus({ preventScroll: true });
    } else {
      go('sent');
      if (mine) place.current!.focus({ preventScroll: true });
    }
  };

  const change = () => {
    if (now.current !== 'sent') return;
    go('edit');

    requestAnimationFrame(() => {
      const element = input.current!;
      element.focus({ preventScroll: true });
      element.setSelectionRange(element.value.length, element.value.length);
    });
  };

  const words = phase === 'sending' ? busy : phase === 'sent' ? (box ? `Open ${box.name}` : joined) : button;
  const icon = phase === 'sending' ? 'loop' : phase === 'sent' && !box ? 'check' : null;

  return (
    <MotionConfig reducedMotion="user">
      <form
        ref={form}
        className="pkm-join"
        data-phase={phase}
        noValidate
        method={action ? 'post' : undefined}
        action={action}
        aria-labelledby={title ? id + 't' : undefined}
        aria-busy={phase === 'sending' || undefined}
        onSubmit={join}
      >
        <motion.div className="pkm-join-env" style={{ rotateX: rx, rotateY: ry }}>
          <span className="pkm-join-edge" aria-hidden="true">
            <i />
          </span>
          <div className="pkm-join-front">
            <div className="pkm-join-top">
              <div className="pkm-join-from">
                {title && <h2 id={id + 't'}>{title}</h2>}
                {text && <p>{text}</p>}
              </div>
              <div className="pkm-join-post">
                <Stamp on={stuck} art={stamp} onLand={() => thud(46)} />
                <Postmark
                  state={phase === 'sending' ? 'running' : phase === 'sent' ? 'hit' : 'none'}
                  onHit={() => thud(95)}
                />
              </div>
            </div>
            <div ref={place} className="pkm-join-to" tabIndex={-1}>
              <div className="pkm-join-label">
                <Written text={phase === 'sent' ? done : to} />
                {phase === 'sent' && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    onClick={change}
                  >
                    Change
                  </motion.button>
                )}
              </div>
              <div className="pkm-join-field" data-fixing={fixing !== null || undefined}>
                <input
                  ref={input}
                  type="text"
                  inputMode="email"
                  name="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  aria-label={label}
                  placeholder={placeholder}
                  value={email}
                  readOnly={phase !== 'edit'}
                  aria-invalid={!!trouble || undefined}
                  aria-describedby={id}
                  onFocus={() => setFocus(true)}
                  onBlur={() => setFocus(false)}
                  onScroll={() => trouble && read.current()}
                  onChange={(event) => write(event.target.value)}
                />
                {fixing !== null && (
                  <span className="pkm-join-mirror" aria-hidden="true">
                    <span>{email.slice(0, atSign)}</span>
                    <Fit text={fixing} />
                  </span>
                )}
                <span className="pkm-join-sizer" aria-hidden="true">
                  <span ref={sizer}>{email || placeholder}</span>
                </span>
                <Rule on={focus || !!email} wrong={wrong} tick={tries} />
              </div>
            </div>
            <div className="pkm-join-foot">
              <div className="pkm-join-below" id={id}>
                <AnimatePresence initial={false} mode="popLayout">
                  {phase === 'sent' ? (
                    <motion.div key="sent" {...rise}>
                      <Again
                        {...{ wait, email: clean }}
                        sent={after}
                        send={onAgain && ((value: string) => call.current.onAgain!(value))}
                      />
                    </motion.div>
                  ) : trouble && phase === 'edit' ? (
                    <motion.p key={'t' + trouble.text} {...rise} data-trouble="">
                      {trouble.text}
                    </motion.p>
                  ) : meant ? (
                    <motion.p key="meant" {...rise}>
                      Did you mean{' '}
                      <button type="button" onClick={() => fix(meant)}>
                        {meant}
                      </button>
                      ?
                    </motion.p>
                  ) : note ? (
                    <motion.p key="note" {...rise}>
                      {note}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </div>
              <motion.div
                layout
                className="pkm-join-go"
                data-ready={(good && phase !== 'sent') || undefined}
                data-link={box ? '' : undefined}
                data-done={(phase === 'sent' && !box) || undefined}
                style={{ borderRadius: corner(24) }}
                transition={snap}
                whileTap={phase === 'edit' || box ? { scale: 0.96 } : undefined}
              >
                <motion.span layout="position" className="pkm-join-face" transition={snap} aria-hidden="true">
                  {icon && <Ink shape={icon} size={18} weight={1.7} />}
                  <Fit text={words} />
                </motion.span>
                {box ? (
                  <a href={box.url} target="_blank" rel="noopener noreferrer">
                    Open {box.name}
                  </a>
                ) : phase !== 'sent' ? (
                  <button type="submit" aria-disabled={phase !== 'edit' || undefined}>
                    {words}
                  </button>
                ) : null}
              </motion.div>
            </div>
          </div>
        </motion.div>
        <label className="pkm-join-trap" aria-hidden="true">
          Leave this empty
          <input ref={trap} name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <span className="pkm-sr" role="status">
          {phase === 'sent'
            ? `${done} ${clean}. ${after}`
            : phase === 'sending'
              ? busy
              : trouble
                ? trouble.text
                : meant
                  ? `Did you mean ${clean.slice(0, atSign)}${meant}?`
                  : ''}
        </span>
      </form>
    </MotionConfig>
  );
}

const rise = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6, transition: { duration: 0.12 } },
  transition: glide,
};

/** Nothing in the inbox? Send it again, or correct the address. */
function Again({
  wait,
  email,
  send,
  sent,
}: {
  wait: number;
  email: string;
  send?: (email: string) => unknown;
  sent: string;
}) {
  const [until, setUntil] = useState(() => Date.now() + wait * 1000);
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'bad'>('idle');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
    };
  }, []);

  const [left, setLeft] = useState(wait);

  useEffect(() => {
    const look = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) clearInterval(timer);
    };

    const timer = setInterval(look, 250);
    return () => clearInterval(timer);
  }, [until]);

  const press = async () => {
    if (left || state === 'busy') return;
    setState('busy');

    try {
      await send!(email);
      if (!alive.current) return;
      setState('sent');
      setUntil(Date.now() + wait * 1000);
    } catch {
      if (alive.current) setState('bad');
    }
  };

  return (
    <p>
      {send && (
        <>
          <span role="status">
            {state === 'sent' ? 'Sent again.' : state === 'bad' ? 'That didn’t work.' : 'Nothing there yet?'}
          </span>{' '}
          {left ? (
            <span className="pkm-join-wait">
              Send again in <Figures value={left} size={13} weight={1.3} live />
            </span>
          ) : (
            <button type="button" onClick={press}>
              {state === 'busy' ? 'Sending…' : 'Send again'}
            </button>
          )}
        </>
      )}
      {!send && sent}
    </p>
  );
}
