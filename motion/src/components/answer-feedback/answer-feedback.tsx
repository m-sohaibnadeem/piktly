import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cx, isPromise, messageOf, useSize } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './answer-feedback.css';

const WORDS = {
  good: 'Good answer',
  bad: 'Bad answer',
  what: ['What did you like?', 'What went wrong?'],
  more: 'Anything else?',
  send: 'Send',
  thanks: 'Thank you',
  back: 'Take it back',
  close: 'Not now',
  failed: 'That didn’t work. Try again.',
};

export type Feedback = { good: boolean; reasons: string[]; text: string };

export type AnswerFeedbackProps = {
  /** Called at once when a thumb is pressed, and with `null` when it is taken back. */
  onVote?: (good: boolean | null) => void;
  /** With the reasons. Return a promise and it waits. Without this, only the thumbs are there. */
  onSend?: (feedback: Feedback) => unknown;
  reasons?: { good: string[]; bad: string[] };
  words?: Partial<typeof WORDS>;
  className?: string;
};

const REASONS = {
  good: ['Correct', 'Easy to follow', 'The right length'],
  bad: ['Not correct', 'Not what I asked', 'Too long', 'Too short'],
};

/** Two thumbs. Press one and it takes the other one in, and the question why grows out of it. */
export function AnswerFeedback({ onVote, onSend, reasons = REASONS, words, className }: AnswerFeedbackProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const { w } = useSize(wrap);
  const [vote, setVote] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [state, setState] = useState<'rest' | 'busy' | 'thanks'>('rest');
  const [problem, setProblem] = useState('');
  const run = useRef(0);
  const thumb = useRef<HTMLButtonElement>(null);
  const flow = calm ? { duration: 0 } : { ...glide, opacity: { duration: 0.14 } };

  useEffect(() => {
    if (run.current < 0) run.current = 0;

    return () => {
      run.current = -1;
    };
  }, []);

  useEffect(() => {
    if (state !== 'thanks') return;
    const timer = setTimeout(() => setState('rest'), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  const press = (good: boolean) => {
    if (vote === good) {
      run.current++;
      setVote(null);
      setOpen(false);
      setPicked([]);
      setText('');
      setState('rest');
      setProblem('');
      onVote?.(null);
      return;
    }

    setVote(good);
    setPicked([]);
    onVote?.(good);

    if (onSend) setOpen(true);
    else setState('thanks');
  };

  const send = () => {
    if (state === 'busy' || (!picked.length && !text.trim())) return;
    const mine = ++run.current;

    const good = () => {
      if (run.current !== mine) return;
      setOpen(false);
      setState('thanks');
      thumb.current?.focus({ preventScroll: true });
    };

    const wrong = (reason: unknown) => {
      if (run.current !== mine) return;
      setState('rest');
      setProblem(messageOf(reason, labels.failed));
    };

    setProblem('');
    let result: unknown;

    try {
      result = onSend!({ good: vote!, reasons: picked, text: text.trim() });
    } catch (reason) {
      wrong(reason);
      return;
    }

    if (isPromise(result)) {
      setState('busy');
      result.then(good, wrong);
    } else good();
  };

  const head = open ? labels.what[vote ? 0 : 1] : state === 'thanks' ? labels.thanks : '';
  const list = vote === false ? reasons.bad : reasons.good;
  const wide = open ? Math.min(380, w || 380) : undefined;

  return (
    <div className={cx('pkm-base pkm-fb', className)} ref={wrap}>
      <motion.div
        className="pkm-fb-card"
        data-open={open || undefined}
        role="group"
        aria-label={head || `${labels.good}, ${labels.bad}`}
        initial={false}
        animate={{ width: wide ?? (vote === null ? 76 : state === 'thanks' ? 148 : 40) }}
        transition={flow}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            event.stopPropagation();
            setOpen(false);
            thumb.current?.focus();
          }
        }}
      >
        <div className="pkm-fb-top">
          {([true, false] as const).map((next) => {
            const gone = vote !== null && vote !== next;

            return (
              <motion.span
                key={String(next)}
                className="pkm-fb-thumb"
                initial={false}
                animate={{ width: gone ? 0 : 36, opacity: gone ? 0 : 1, scale: gone ? 0.4 : 1 }}
                transition={flow}
                inert={gone}
              >
                <button
                  ref={vote === next ? thumb : undefined}
                  type="button"
                  className="pkm-tap"
                  aria-label={
                    vote === next
                      ? `${next ? labels.good : labels.bad}. ${labels.back}`
                      : next
                        ? labels.good
                        : labels.bad
                  }
                  aria-pressed={vote === next}
                  onClick={() => press(next)}
                >
                  <Ink
                    shape={state === 'thanks' && vote === next ? 'check' : next ? 'good' : 'bad'}
                    size={18}
                    weight={1.5}
                    time={0.4}
                  />
                </button>
              </motion.span>
            );
          })}
          <span className="pkm-fb-say">{head && <Fit text={head} />}</span>
          <button
            type="button"
            className="pkm-tap pkm-fb-shut"
            tabIndex={open ? 0 : -1}
            aria-hidden={!open || undefined}
            aria-label={labels.close}
            onClick={() => {
              setOpen(false);
              thumb.current?.focus({ preventScroll: true });
            }}
          >
            <Ink shape="cross" size={18} weight={1.5} />
          </button>
        </div>
        <Fold open={open}>
          <div className="pkm-fb-body" style={{ width: Math.min(380, w || 380) }}>
            <div className="pkm-fb-why" role="group" aria-label={labels.what[vote === false ? 1 : 0]}>
              {list.map((value) => {
                const on = picked.includes(value);

                return (
                  <button
                    key={value}
                    type="button"
                    className="pkm-pill"
                    data-small
                    aria-pressed={on}
                    onClick={() =>
                      setPicked(on ? picked.filter((candidate) => candidate !== value) : [...picked, value])
                    }
                  >
                    {value}
                  </button>
                );
              })}
            </div>
            <textarea
              id={id}
              rows={2}
              aria-label={labels.more}
              placeholder={labels.more}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) send();
              }}
            />
            <div className="pkm-fb-foot">
              <span role="alert">{problem}</span>
              <button
                type="button"
                className="pkm-pill"
                data-small
                data-strong
                disabled={!picked.length && !text.trim()}
                aria-busy={state === 'busy' || undefined}
                onClick={send}
              >
                {state === 'busy' && <Ink shape="loop" size={16} />}
                {labels.send}
              </button>
            </div>
          </div>
        </Fold>
      </motion.div>
      <span className="pkm-sr" role="status">
        {state === 'thanks' ? labels.thanks : ''}
      </span>
    </div>
  );
}
