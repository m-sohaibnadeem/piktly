import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cx, messageOf, say } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { FullStop } from '../../foundation/full-stop';
import { Ink } from '../../foundation/ink';
import { travel } from '../../foundation/point';
import { OneLine, PICTURES, type Picture, type PictureName } from '../../components/one-line/one-line';
import { NOTHING, together, written } from './story';
import './onboarding.css';

export type OnboardingOption = {
  value: string;
  label: string;
  note?: string;
  /** What is drawn when it is chosen. */
  picture: Picture;
};

export type OnboardingQuestion = {
  id: string;
  /** The question itself. */
  title: string;
  text?: ReactNode;
  /** It can be left out. */
  optional?: boolean;
} & (
  | {
      /** Something to type. It is written into the line while you type. */
      kind: 'text';
      placeholder?: string;
      autoComplete?: string;
      type?: 'text' | 'email' | 'url';
      /** What is wrong with it, or nothing. */
      check?: (value: string) => string | undefined;
    }
  | { kind: 'one' | 'many'; options: OnboardingOption[] }
);

/** By the id of the question: what was typed, what was chosen, or a list of it. */
export type OnboardingAnswers = Record<string, string | string[]>;

export type OnboardingProps = {
  /** One after the other. Each has something to write, one thing to choose, or as many as people like. */
  questions: OnboardingQuestion[];
  /** Everything has been answered. The pen waits for this, and what goes wrong is said under the button. */
  onDone?: (answers: OnboardingAnswers) => unknown;
  /** After each answer, to keep it. */
  onAnswer?: (answers: OnboardingAnswers) => void;
  /** Answers from another day. It goes on where they end. */
  defaultAnswers?: OnboardingAnswers;
  /** What is said at the end, under the picture. */
  done: { title: string; text?: ReactNode; children?: ReactNode };
  heading?: 1 | 2;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = {
  next: 'Go on',
  last: 'That is all',
  back: 'Back',
  skip: 'Skip',
  count: 'Question {n} of {all}',
  change: 'Change: {question}',
  failed: 'That didn’t work. Try again.',
};

const pathOf = (picture: Picture) =>
  Object.hasOwn(PICTURES, picture) ? PICTURES[picture as PictureName] : picture;

/** What is drawn for an answer, and how far the pen goes into it. */
const drawn = (question: OnboardingQuestion, answer: string | string[] | undefined) => {
  if (!answer?.length) return { picture: NOTHING, share: 0 };
  if (question.kind === 'text') return written(String(answer));

  return {
    picture: together(
      question.options
        .filter((option) => [answer].flat().includes(option.value))
        .map((option) => option.picture),
    ),
    share: 1,
  };
};

/**
 * The first questions of an app, and your answers are drawn into one line: your name in handwriting, what
 * you do, who you are with.
 */
export function Onboarding({
  questions,
  onDone,
  onAnswer,
  defaultAnswers = {},
  done,
  heading = 1,
  words,
  className,
}: OnboardingProps) {
  const t = { ...WORDS, ...words };
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGSVGElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const first = questions.findIndex((question) => !defaultAnswers[question.id]?.length);
  const [answers, setAnswers] = useState(defaultAnswers);
  const [at, setAt] = useState(first < 0 ? questions.length : first);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const moving = useRef(false);
  const n = questions.length;
  const question = questions[at] as OnboardingQuestion | undefined;
  const answer = question && answers[question.id];
  const pictures = questions.map((one) => drawn(one, answers[one.id]));
  const Heading = `h${heading}` as 'h1';

  /** Where the pen is, seen from the question. */
  const pen = () => {
    const spot = line.current!.querySelector('.pkm-oneline-pen')!.getBoundingClientRect();
    const own = box.current!.getBoundingClientRect();
    return { x: spot.left + spot.width / 2 - own.left, y: spot.top + spot.height / 2 - own.top };
  };

  const parts = () => box.current!.querySelectorAll<HTMLElement>('[data-part]');

  /** The question goes into the pen, and the next one comes out of it. */
  const go = (next: number) => {
    if (moving.current || next === at) return;
    moving.current = true;
    setProblem('');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    travel(parts(), box.current!, pen(), false);

    setTimeout(
      () => {
        setAt(next);
        moving.current = false;
      },
      calm ? 0 : 190,
    );
  };

  const begun = useRef(false);

  useIsoLayoutEffect(() => {
    if (!begun.current) {
      begun.current = true;
      return;
    }

    travel(parts(), box.current!, pen(), true, { gap: 0.035 });
    const field = box.current!.querySelector<HTMLElement>('input');
    (field ?? title.current)?.focus({ preventScroll: true });
  }, [at]);

  const keep = (value: string | string[]) => {
    const next = { ...answers, [question!.id]: value };
    setAnswers(next);
    setProblem('');
    return next;
  };

  const finish = async (all: OnboardingAnswers) => {
    onAnswer?.(all);

    if (at < n - 1) {
      go(at + 1);
      return;
    }

    setBusy(true);

    try {
      await onDone?.(all);
      setBusy(false);
      go(n);
    } catch (reason) {
      setBusy(false);
      setProblem(messageOf(reason, t.failed));
    }
  };

  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (value: string) => {
    if (busy || moving.current) return;

    if (question!.kind === 'many') {
      const list = Array.isArray(answer) ? answer : [];
      /* In the order of the page, so that the picture is always the same. */
      const next = list.includes(value) ? list.filter((one) => one !== value) : [...list, value];
      keep(
        'options' in question!
          ? question.options.map((one) => one.value).filter((one) => next.includes(one))
          : next,
      );
      return;
    }

    const all = keep(value);
    clearTimeout(timer.current);
    /* The last one is sent with the button, so that nothing is over by accident. */
    if (at < n - 1) timer.current = window.setTimeout(() => void finish(all), 950);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    clearTimeout(timer.current);
    if (busy || moving.current || !question) return;
    const value = typeof answer === 'string' ? answer.trim() : answer;
    const wrong = question.kind === 'text' && value ? question.check?.(String(value)) : undefined;

    if (wrong) setProblem(wrong);
    else if (value?.length || question.optional) void finish(value?.length ? keep(value) : answers);
  };

  const share = pictures[at]?.share ?? 0;

  return (
    <div className={cx('pkm-base pkm-story', className)} style={{ '--n': n } as React.CSSProperties}>
      <div className="pkm-story-line" data-done={at === n || undefined}>
        <OneLine
          svg={line}
          pictures={pictures.map((one) => one.picture)}
          at={at === n ? n : at + share}
          pull={false}
          gap={6}
        />
        <ol>
          {questions.map((one, i) => (
            <li key={one.id}>
              {i < at && !busy && (
                <button
                  type="button"
                  aria-label={say(t.change, { question: one.title })}
                  onClick={() => go(i)}
                >
                  <Ink shape="pencil" size={18} still />
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div ref={box} className="pkm-story-ask">
        {question ? (
          <form key={question.id} onSubmit={submit} noValidate style={{ display: 'contents' }}>
            <div className="pkm-story-one">
              <div data-part>
                <span className="pkm-sr">{say(t.count, { n: at + 1, all: n })}</span>
                <Heading ref={title} tabIndex={-1}>
                  <FullStop>{question.title}</FullStop>
                </Heading>
              </div>
              {question.text && <p data-part>{question.text}</p>}
              {question.kind === 'text' ? (
                <label className="pkm-story-write" data-part>
                  <span className="pkm-sr">{question.title}</span>
                  <input
                    type={question.type ?? 'text'}
                    value={String(answer ?? '')}
                    placeholder={question.placeholder}
                    autoComplete={question.autoComplete}
                    aria-invalid={!!problem || undefined}
                    readOnly={busy}
                    onChange={(event) => keep(event.target.value)}
                  />
                  <i aria-hidden="true" />
                </label>
              ) : (
                <div className="pkm-story-ways" role="group" aria-label={question.title}>
                  {question.options.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      data-part
                      aria-pressed={[answer ?? []].flat().includes(option.value)}
                      onClick={() => choose(option.value)}
                    >
                      <svg viewBox="0 6 120 88" aria-hidden="true">
                        <path d={pathOf(option.picture)} />
                        <path d={pathOf(option.picture)} pathLength={1} />
                      </svg>
                      <strong>{option.label}</strong>
                      {option.note && <small>{option.note}</small>}
                    </button>
                  ))}
                </div>
              )}
              <div className="pkm-story-go" data-part>
                {at > 0 && (
                  <button
                    type="button"
                    className="pkm-pill"
                    data-quiet
                    disabled={busy}
                    onClick={() => go(at - 1)}
                  >
                    {t.back}
                  </button>
                )}
                {question.optional && !answer?.length ? (
                  <button type="submit" className="pkm-pill">
                    {t.skip}
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="pkm-pill"
                    data-strong
                    data-busy={busy || undefined}
                    disabled={!answer?.length}
                  >
                    {busy && <Ink shape="loop" size={18} weight={1.7} />}
                    {at < n - 1 ? t.next : t.last}
                  </button>
                )}
              </div>
              {problem && <p role="alert">{problem}</p>}
            </div>
          </form>
        ) : (
          <div className="pkm-story-one">
            <div data-part>
              <Heading ref={title} tabIndex={-1}>
                <FullStop>{done.title}</FullStop>
              </Heading>
            </div>
            {done.text && <p data-part>{done.text}</p>}
            {done.children && (
              <div className="pkm-story-go" data-part>
                {done.children}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
