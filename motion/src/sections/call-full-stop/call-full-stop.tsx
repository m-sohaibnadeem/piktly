import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, isPromise, messageOf, useCalm, useSeen, useServed, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { safeLink } from '../../foundation/link';
import { glide, snap, spring, useCorner } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import './call-full-stop.css';

const WORDS = {
  email: 'Your email',
  example: 'you@example.com',
  send: 'Send',
  empty: 'Write your email here first.',
  wrong: 'Something is missing in that address.',
  failed: 'That did not work. Try it once more.',
  done: 'Thank you. Look in your inbox.',
};

export type CallFullStopProps = {
  /** The last sentence. Its full stop is the button. */
  title: string;
  text?: string;
  /** What is written on the button. */
  label: string;
  /** Asks for an email there, and hands it to you. Return a promise, and it waits for it. */
  onEmail?: (email: string) => void | Promise<unknown>;
  /** Or it only goes somewhere. */
  href?: string;
  heading?: 2 | 3;
  /** Something small under it, such as “No card needed.” */
  note?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

type Step = 'stop' | 'button' | 'form' | 'busy' | 'done';

const TALL = 60;

/**
 * One sentence, and its full stop is all there is to do. It falls out of the sentence and is a button;
 * press it, and it opens for an email.
 */
export function CallFullStop({
  title,
  text,
  label,
  onEmail,
  href,
  heading = 2,
  note,
  words,
  className,
}: CallFullStopProps) {
  const say = { ...WORDS, ...words };
  const Heading = `h${heading}` as 'h2';
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const stop = useRef<HTMLElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const told = useRef<HTMLDivElement>(null);
  const corner = useCorner();
  const calm = useCalm();
  const served = useServed();
  const seen = useSeen(root, 0.55);
  const { w } = useSize(place);
  const label_ = useSize(name);
  const [step, setStep] = useState<Step>(served ? 'button' : 'stop');
  const [email, setEmail] = useState('');
  const [wrong, setWrong] = useState('');
  const [spot, setSpot] = useState({ x: 0, y: -90, r: 6 });
  const cut = title.replace(/\.\s*$/, '');
  const at = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n')) + 1;

  /* Where the full stop stands, seen from the middle of the place for the button. */
  useIsoLayoutEffect(() => {
    const look = () => {
      if (!stop.current || !place.current) return;
      const a = stop.current.getBoundingClientRect();
      const b = place.current.getBoundingClientRect();
      if (!a.width) return;

      setSpot({
        x: a.left + a.width / 2 - b.left - b.width / 2,
        y: a.top + a.height / 2 - b.top - b.height / 2,
        r: a.width / 2,
      });
    };

    look();
    document.fonts?.ready.then(look);
  }, [w, title]);

  useEffect(() => {
    if (!seen || step !== 'stop') return;
    const timer = setTimeout(() => setStep('button'), calm ? 0 : 550);
    return () => clearTimeout(timer);
  }, [seen, step, calm]);

  useEffect(() => {
    if (step === 'form') field.current?.focus({ preventScroll: true });
    if (step === 'done') told.current?.focus({ preventScroll: true });
  }, [step]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const { validity } = field.current!;

    if (!validity.valid) {
      setWrong(validity.valueMissing ? say.empty : say.wrong);
      field.current!.focus();
      return;
    }

    const failed = (reason: unknown) => {
      setWrong(messageOf(reason, say.failed));
      setStep('form');
    };

    setWrong('');

    try {
      const reply = onEmail?.(email.trim());

      if (isPromise(reply)) {
        setStep('busy');
        reply.then(() => setStep('done'), failed);
      } else setStep('done');
    } catch (reason) {
      failed(reason);
    }
  };

  const wide = Math.min(420, w || 420);
  const home = step === 'stop' || step === 'done';
  const button = Math.max(TALL, label_.w + 64);

  const shape = home
    ? { x: spot.x, y: spot.y, width: spot.r * 2, height: spot.r * 2, borderRadius: 99 }
    : step === 'busy'
      ? { x: 0, y: 0, width: 26, height: 26, borderRadius: 99 }
      : {
          x: 0,
          y: 0,
          width: step === 'form' ? wide : button,
          height: TALL,
          borderRadius: corner(TALL / 2),
        };

  /* It falls first and opens then. On the way back it closes first. */
  const move = calm
    ? { duration: 0 }
    : home
      ? {
          default: { ...glide, delay: 0.08 },
          width: snap,
          height: snap,
          y: { ...spring(300, 30), delay: 0.1 },
        }
      : step === 'button'
        ? { default: { ...glide, delay: 0.2 }, x: spring(210, 26), y: spring(330, 22) }
        : glide;

  const show = (on: boolean) => ({
    initial: false as const,
    animate: { opacity: on ? 1 : 0 },
    transition: calm ? { duration: 0 } : { duration: on ? 0.2 : 0.08, delay: on ? 0.14 : 0 },
    inert: !on,
  });

  const press = {
    className: 'pkm-cstop-go',
    children: <span ref={name}>{label}</span>,
  };

  return (
    <section ref={root} aria-labelledby={id} className={cx('pkm-base pkm-cstop', className)}>
      <Heading id={id}>
        {cut.slice(0, at)}
        <span>
          {cut.slice(at)}
          <span className="pkm-sr">.</span>
          <i ref={stop} data-gone={!home || undefined} aria-hidden="true" />
        </span>
      </Heading>

      <div ref={told} tabIndex={-1} className="pkm-cstop-text" data-wrong={!!wrong || undefined}>
        <span className="pkm-sr" role="status">
          {wrong || (step === 'done' ? say.done : '')}
        </span>
        {step !== 'done' && !wrong && text && <span className="pkm-sr">{text}</span>}
        {[text, say.done, say.wrong].map((line, i) => (
          <span key={i} className="pkm-cstop-room" aria-hidden="true">
            {line}
          </span>
        ))}
        <Written text={wrong || (step === 'done' ? say.done : (text ?? ''))} />
      </div>

      <div ref={place} className="pkm-cstop-place">
        <motion.div
          className="pkm-cstop-box"
          data-step={step}
          initial={false}
          animate={shape}
          transition={move}
        >
          <motion.div className="pkm-cstop-face" {...show(step === 'button')}>
            {onEmail || !href ? (
              <button type="button" onClick={() => setStep('form')} {...press} />
            ) : (
              <a href={safeLink(href)} {...press} />
            )}
          </motion.div>
          <motion.form
            className="pkm-cstop-face"
            style={{ width: wide }}
            noValidate
            onSubmit={send}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setWrong('');
                setStep('button');
              }
            }}
            {...show(step === 'form')}
          >
            <input
              ref={field}
              type="email"
              required
              autoComplete="email"
              aria-label={say.email}
              aria-invalid={!!wrong || undefined}
              placeholder={say.example}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setWrong('');
              }}
            />
            <button type="submit" aria-label={say.send}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4.5 12h15m-6-6.25L19.5 12l-6 6.25" />
              </svg>
            </button>
          </motion.form>
        </motion.div>
      </div>
      {note && <small data-off={step === 'done' || undefined}>{note}</small>}
    </section>
  );
}
