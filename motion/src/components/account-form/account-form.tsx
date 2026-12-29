import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ActionButton } from '../action-button/action-button';
import { cx, messageOf, say, useChange } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { safeLink } from '../../foundation/link';
import { Fit } from '../../foundation/written';
import { OneTimeCode } from '../one-time-code/one-time-code';
import { SecretField } from '../secret-field/secret-field';
import { TextField } from '../text-field/text-field';
import './account-form.css';

const WORDS = {
  in: 'Sign in',
  up: 'Create your account',
  forgot: 'A new password',
  code: 'Check your mail',
  fresh: 'Choose a new password',
  done: 'You’re in',
  inText: 'Good to have you back.',
  upText: 'It takes a minute.',
  forgotText: 'Write your address, and we send you a code.',
  codeText: 'There is a code on its way to {email}.',
  freshText: 'The old one stops working now.',
  doneText: 'It’s good to see you.',
  doneName: 'Hello, {name}.',
  name: 'Your name',
  email: 'Email',
  password: 'Password',
  hint: 'At least {n} characters',
  noName: 'What should we call you?',
  noEmail: 'That doesn’t look like an address',
  noPassword: 'Write your password',
  short: 'A little longer: {n} characters or more',
  failed: 'That didn’t work. Try again.',
  goIn: 'Sign in',
  goUp: 'Create account',
  goForgot: 'Send me a code',
  goFresh: 'Save the password',
  busy: 'One moment',
  lost: 'Forgot your password?',
  toUp: 'New here?',
  toUpLink: 'Create an account',
  toIn: 'Have an account?',
  toInLink: 'Sign in',
  backLink: 'Back to signing in',
  or: 'or',
};

/** Which page it is: people sign in, sign up, or have lost their password. */
export type AccountPage = 'in' | 'up' | 'forgot';

/** What is going on in the form, for a picture beside it. */
export type AccountNow = {
  page: AccountPage;
  done: boolean;
  /** There is a code on its way. */
  sent: boolean;
  problem: boolean;
  /** The password is being written. */
  secret: boolean;
  /** The words that somebody is writing, unless they are the password. */
  reads: string | null;
  name: string;
  /** How often something was wrong. */
  rattle: number;
};

export type AccountFormProps = {
  page: AccountPage;
  /** The addresses of the three pages. */
  links: Record<AccountPage, string>;
  /** All of these may return a promise. Throw an Error if it is wrong: its message is shown, and nobody comes in. */
  onSignIn: (who: { email: string; password: string }) => unknown;
  onSignUp: (who: { name: string; email: string; password: string }) => unknown;
  /** Sends a code to somebody who lost their password. Say the same whether you know the address or not. */
  onForgot: (email: string) => unknown;
  onCode: (code: string, email: string, signal: AbortSignal) => unknown;
  onPassword: (password: string, email: string) => unknown;
  /** Other ways in, such as the sign-in of a company. */
  others?: { label: string; onPress: () => unknown }[];
  /** It was right, and they are in. */
  onDone?: () => void;
  /** What people can do then. */
  after?: ReactNode;
  /** The address is known, such as from an invitation. It is not asked for. */
  email?: string;
  /** Between the title and the fields. */
  before?: ReactNode;
  /** How long a new password has to be. */
  least?: number;
  /** 1 when it is the page, and 2 when it stands in one. */
  heading?: 1 | 2;
  words?: Partial<typeof WORDS>;
  className?: string;
  /** Puts the form where you want it, and gives you what is going on in it. */
  children?: (form: ReactNode, now: AccountNow) => ReactNode;
};

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Step = 'form' | 'code' | 'fresh' | 'done';
type Wrong = { name?: string; email?: string; password?: string };

/** Signing in, signing up, and a new password: three pages in one form. What two of them share stays where it is. */
export function AccountForm({
  page,
  links,
  onSignIn,
  onSignUp,
  onForgot,
  onCode,
  onPassword,
  others,
  onDone,
  after,
  email: known,
  before,
  least = 8,
  heading = 1,
  words,
  className,
  children,
}: AccountFormProps) {
  const Title = `h${heading}` as 'h1';
  const labels = { ...WORDS, ...words };
  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(known ?? '');
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState<Wrong>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [rattle, setRattle] = useState(0);
  const [round, setRound] = useState(0);
  const [at, setAt] = useState<'name' | 'email' | 'password' | null>(null);
  const run = useRef(0);
  const title = useRef<HTMLHeadingElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);

  /* Another page begins again. Only the name and the address stay, so nobody writes them twice. */
  useChange(page, () => {
    setStep('form');
    setPassword('');
    setWrong({});
    setProblem('');
    setBusy(false);
  });

  /* What is still on its way belongs to the page before. */
  useEffect(
    () => () => {
      run.current++;
    },
    [page],
  );

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (step === 'fresh') passwordField.current?.focus();
    if (step === 'done') title.current?.focus({ preventScroll: true });
  }, [step]);

  const form = step === 'form';
  const fresh = step === 'fresh' || (form && page === 'up');
  const has = {
    name: form && page === 'up',
    email: form && known === undefined,
    password: (form && page !== 'forgot') || step === 'fresh',
  };

  const go = async (work: () => unknown, then: Step) => {
    if (busy) return;
    const mine = ++run.current;
    setProblem('');
    setBusy(true);

    try {
      await work();
      if (run.current !== mine) return;
      setStep(then);
      setAt(null);
      if (then === 'code') setRound((old) => old + 1);
      else setPassword('');
      if (then === 'done') onDone?.();
    } catch (reason) {
      if (run.current !== mine) return;
      setProblem(messageOf(reason, labels.failed));
      setRattle((old) => old + 1);
    } finally {
      if (run.current === mine) setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || step === 'code' || step === 'done') return;
    const to = email.trim();
    const who = name.trim();
    const found: Wrong = {};
    if (has.name && !who) found.name = labels.noName;
    if (has.email && !MAIL.test(to)) found.email = labels.noEmail;
    if (has.password && !password) found.password = labels.noPassword;
    else if (has.password && fresh && password.length < least)
      found.password = say(labels.short, { n: least });
    setWrong(found);
    const bad = (['name', 'email', 'password'] as const).find((one) => found[one]);

    if (bad) {
      setRattle((old) => old + 1);
      ({ name: nameField, email: emailField, password: passwordField })[bad].current?.focus();
      return;
    }

    if (step === 'fresh') go(() => onPassword(password, to), 'done');
    else if (page === 'in') go(() => onSignIn({ email: to, password }), 'done');
    else if (page === 'up') go(() => onSignUp({ name: who, email: to, password }), 'done');
    else go(() => onForgot(to), 'code');
  };

  const head = labels[form ? page : step];
  const texts = {
    in: labels.inText,
    up: labels.upText,
    forgot: labels.forgotText,
    code: labels.codeText,
    fresh: labels.freshText,
    done: page === 'up' && name.trim() ? labels.doneName : labels.doneText,
  };
  const text = say(texts[form ? page : step], { email, name: name.trim() });
  const button =
    labels[step === 'fresh' ? 'goFresh' : ({ in: 'goIn', up: 'goUp', forgot: 'goForgot' } as const)[page]];
  const change = (key: keyof Wrong, set: (value: string) => void) => (value: string) => {
    set(value);
    setProblem('');
    if (wrong[key]) setWrong({ ...wrong, [key]: undefined });
  };
  const watch = (key: 'name' | 'email' | 'password') => ({
    onFocus: () => setAt(key),
    onBlur: () => setAt((old) => (old === key ? null : old)),
    readOnly: busy,
  });

  const shown = (
    <div className={cx('pkm-base pkm-acc', className)}>
      <Title ref={title} tabIndex={-1} aria-label={head}>
        {head.length > 24 ? head : <Fit text={head} />}
      </Title>
      <p className="pkm-acc-text">{text}</p>
      <span className="pkm-sr" role="status">
        {!form && `${head}. ${text}`}
      </span>
      {before && <Fold open={step !== 'done'}>{before}</Fold>}
      <form onSubmit={submit} noValidate aria-label={head}>
        <Fold open={has.name}>
          <TextField
            ref={nameField}
            label={labels.name}
            value={name}
            onChange={change('name', setName)}
            wrong={wrong.name}
            autoComplete="name"
            maxLength={60}
            {...watch('name')}
          />
        </Fold>
        <Fold open={has.email}>
          <TextField
            ref={emailField}
            label={labels.email}
            value={email}
            onChange={change('email', setEmail)}
            wrong={wrong.email}
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            {...watch('email')}
          />
        </Fold>
        <Fold open={has.password}>
          <SecretField
            ref={passwordField}
            label={labels.password}
            value={password}
            onChange={change('password', setPassword)}
            wrong={wrong.password}
            hint={fresh ? say(labels.hint, { n: least }) : undefined}
            autoComplete={fresh ? 'new-password' : 'current-password'}
            {...watch('password')}
          />
        </Fold>
        <Fold open={form && page === 'in'}>
          <a className="pkm-acc-link" href={safeLink(links.forgot)}>
            {labels.lost}
          </a>
        </Fold>
        <Fold open={!!problem}>
          <p className="pkm-acc-problem" role="alert">
            {problem}
          </p>
        </Fold>
        <Fold open={form || step === 'fresh'}>
          <div className="pkm-acc-go">
            <ActionButton type="submit" full size="large" state={busy ? 'busy' : 'idle'} busy={labels.busy}>
              {button}
            </ActionButton>
          </div>
        </Fold>
      </form>
      <Fold open={step === 'code'}>
        <div className="pkm-acc-code">
          {round > 0 && (
            <OneTimeCode
              key={round}
              autoFocus={step === 'code'}
              onResend={() => onForgot(email.trim())}
              onComplete={async (code, signal) => {
                const mine = run.current;
                try {
                  await onCode(code, email.trim(), signal);
                } catch (reason) {
                  if (!signal.aborted) setRattle((old) => old + 1);
                  throw reason;
                }
                /* The tick is seen first. */
                setTimeout(() => run.current === mine && setStep('fresh'), 900);
              }}
            />
          )}
        </div>
      </Fold>
      <Fold open={form && page !== 'forgot'}>
        {others && (
          <div className="pkm-acc-more">
            <span>{labels.or}</span>
            {others.map((one) => (
              <button
                key={one.label}
                type="button"
                className="pkm-pill"
                onClick={() => go(one.onPress, 'done')}
              >
                {one.label}
              </button>
            ))}
          </div>
        )}
      </Fold>
      {after && (
        <Fold open={step === 'done'}>
          <div className="pkm-acc-go">{after}</div>
        </Fold>
      )}
      <Fold open={step !== 'done'}>
        <p className="pkm-acc-other">
          {page === 'forgot' ? null : <span>{page === 'in' ? labels.toUp : labels.toIn} </span>}
          <a className="pkm-acc-link" href={safeLink(page === 'in' ? links.up : links.in)}>
            {page === 'in' ? labels.toUpLink : page === 'up' ? labels.toInLink : labels.backLink}
          </a>
        </p>
      </Fold>
    </div>
  );

  if (!children) return shown;

  return children(shown, {
    page,
    done: step === 'done',
    sent: step === 'code',
    problem: !!problem,
    secret: at === 'password' && has.password && step !== 'done',
    reads: at === 'email' ? email : at === 'name' ? name : null,
    name: name.trim(),
    rattle,
  });
}
