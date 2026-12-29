import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ActionButton } from '../../components/action-button/action-button';
import { cx, isPromise, messageOf, say } from '../../foundation/base';
import { Flock, type FlockHandle, type FlockProps } from '../../backgrounds/flock/flock';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { OneTimeCode } from '../../components/one-time-code/one-time-code';
import './sign-in.css';

const WORDS = {
  title: 'Sign in',
  check: 'Check your mail',
  in: 'You’re in',
  text: 'We send you a code. There is no password to remember.',
  sent: 'There is a code on its way to',
  as: 'Signed in as',
  email: 'Email',
  send: 'Send me a code',
  sending: 'Sending',
  change: 'Use another address',
  or: 'or',
  wrong: 'That doesn’t look like an address',
  failed: 'That didn’t work. Try again.',
  code: 'Code from the mail to {email}',
};

export type SignInProps = {
  /** Sends the code. */
  onEmail: (email: string) => unknown;
  /** Checks it. Throw an Error if it is wrong: its message is shown. */
  onCode: (code: string, email: string, signal: AbortSignal) => unknown;
  /** The tick has been drawn. Go on from here. */
  onDone?: () => void;
  logo?: ReactNode;
  /** Buttons for other ways, such as Google. */
  others?: ReactNode;
  /** At the bottom: the terms, or a link to sign up. */
  note?: ReactNode;
  defaultEmail?: string;
  length?: number;
  /** Seconds before another code can be sent. */
  wait?: number;
  words?: Partial<typeof WORDS>;
  /** Words beside the card: a heading and a sentence, for a page that also has to say what this is. */
  children?: ReactNode;
  /** The birds behind it, and how they are. False for the card alone. */
  flock?: false | Pick<FlockProps, 'level' | 'wires' | 'birds' | 'size' | 'rest'>;
  /** 1 when the card is the page, 2 when there is a heading beside it. */
  heading?: 1 | 2;
  className?: string;
};

/** One surface for all of it, with birds behind it that like to sit on its edge. */
export function SignIn({
  onEmail,
  onCode,
  onDone,
  logo,
  others,
  note,
  defaultEmail = '',
  length = 6,
  wait = 30,
  words,
  children,
  flock,
  heading = children ? 2 : 1,
  className,
}: SignInProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [email, setEmail] = useState(defaultEmail);
  const [step, setStep] = useState<'email' | 'code' | 'in'>('email');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  const code = step !== 'email';
  const Heading = `h${heading}` as 'h1';
  const sky = useRef<FlockHandle>(null);
  const card = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const stop = useRef<HTMLSpanElement>(null);
  const [here, setHere] = useState(true);

  const spot = () => {
    const rect = stop.current!.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 };
  };

  const off = () => {
    sky.current?.send(spot());
    setHere(false);
  };

  const home = (then?: () => void) => {
    const end = () => {
      if (run.current < 0) return;
      setHere(true);
      then?.();
    };

    if (!sky.current?.call(() => (stop.current ? spot() : { x: 0, y: 0, r: 2 }), end)) end();
  };

  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (run.current < 0) run.current = 0;

    return () => {
      run.current = -1;
    };
  }, []);

  useEffect(() => {
    if (step !== 'in') return;
    let timer = 0;
    let told = false;

    const go = () => {
      if (!told) {
        told = true;
        done.current?.();
      }
    };

    const late = setTimeout(go, 4200);

    const first = setTimeout(() => {
      sky.current?.startle();

      home(() => {
        timer = window.setTimeout(go, 650);
      });
    }, 450);

    return () => {
      clearTimeout(first);
      clearTimeout(late);
      clearTimeout(timer);
    };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || code) return;
    const to = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      setProblem(labels.wrong);
      field.current?.focus();
      return;
    }

    const mine = ++run.current;
    setProblem('');
    setEmail(to);
    setBusy(true);

    try {
      await onEmail(to);
      if (run.current !== mine) return;
      off();
      setStep('code');
      setRound((previous) => previous + 1);
    } catch (reason) {
      if (run.current === mine) {
        setProblem(messageOf(reason, labels.failed));
        field.current?.focus();
      }
    } finally {
      if (run.current === mine) setBusy(false);
    }
  };

  const back = () => {
    run.current++;
    setStep('email');
    home();
    setProblem('');

    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.select();
    });
  };

  const verify = (letter: string, signal: AbortSignal) => {
    const result = onCode(letter, email, signal);

    const good = () => {
      if (!signal.aborted && run.current >= 0) setStep('in');
    };

    if (!isPromise(result)) {
      good();
      return result;
    }

    return result.then(
      (reason) => {
        good();
        return reason;
      },
      (reason) => {
        if (!signal.aborted) {
          const rect = card.current?.getBoundingClientRect();

          if (rect) {
            sky.current?.pluck(rect.left + rect.width / 2, 130);
            sky.current?.startle({ x: rect.left + rect.width / 2, y: rect.top }, rect.width * 0.75);
          }
        }

        throw reason;
      },
    );
  };

  const title = step === 'in' ? labels.in : code ? labels.check : labels.title;
  const flow = calm ? { duration: 0 } : glide;

  const inner = (
    <div ref={card} className={cx('pkm-base pkm-plane pkm-enter', flock === false && className)}>
      {logo && <div className="pkm-enter-logo">{logo}</div>}
      <Heading aria-label={title}>
        <Fit text={title} />
        <span ref={stop} className="pkm-enter-stop" data-here={here || undefined} aria-hidden="true" />
      </Heading>
      <form onSubmit={submit} noValidate>
        <p className="pkm-enter-text">
          <Fit text={step === 'in' ? labels.as : code ? labels.sent : labels.text} />
          <span className="pkm-sr" role="status">
            {step === 'email' ? '' : title}
          </span>
        </p>
        <motion.div
          className="pkm-enter-mail"
          data-sent={code || undefined}
          data-bad={!!problem || undefined}
          initial={false}
          animate={{ height: code ? 32 : 52 }}
          transition={flow}
        >
          <label htmlFor={id} className="pkm-sr">
            {labels.email}
          </label>
          <input
            ref={field}
            id={id}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={labels.email}
            value={email}
            readOnly={code || busy}
            tabIndex={code ? -1 : undefined}
            aria-invalid={!!problem || undefined}
            aria-describedby={id + 'p'}
            onChange={(event) => {
              setEmail(event.target.value);
              setProblem('');
              const rect = event.target.getBoundingClientRect();
              sky.current?.pluck(rect.left + Math.min(rect.width, 16 + event.target.value.length * 8), 15);
            }}
          />
          <button
            type="button"
            className="pkm-tap"
            aria-label={labels.change}
            inert={step !== 'code'}
            data-on={step === 'code' || undefined}
            onClick={back}
          >
            <Ink shape="pencil" size={18} weight={1.5} still />
          </button>
        </motion.div>
        <p className="pkm-enter-problem" id={id + 'p'} role="alert">
          {problem}
        </p>
        <Fold open={!code}>
          <div className="pkm-enter-send">
            <ActionButton
              type="submit"
              full
              size="large"
              state={busy ? 'busy' : 'idle'}
              busy={labels.sending}
            >
              {labels.send}
            </ActionButton>
          </div>
        </Fold>
      </form>
      <Fold open={code}>
        <div className="pkm-enter-code">
          {round > 0 && (
            <OneTimeCode
              key={round}
              label={say(labels.code, { email })}
              length={length}
              autoFocus={step === 'code'}
              wait={wait}
              onResend={() => onEmail(email)}
              onComplete={verify}
            />
          )}
        </div>
      </Fold>
      {others && (
        <Fold open={!code}>
          <div className="pkm-enter-more">
            <span>{labels.or}</span>
            {others}
          </div>
        </Fold>
      )}
      {note && <div className="pkm-enter-note">{note}</div>}
    </div>
  );

  if (flock === false) return inner;

  return (
    <Flock
      ref={sky}
      level={0.8}
      birds={0.55}
      {...flock}
      one={false}
      perch={card}
      around={[side]}
      className={cx('pkm-enter-page', className)}
    >
      <div className="pkm-enter-lay" data-two={children ? '' : undefined}>
        {children && (
          <div ref={side} className="pkm-enter-side">
            {children}
          </div>
        )}
        {inner}
      </div>
    </Flock>
  );
}
