import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { ReceiptButton } from '../../components/receipt-button/receipt-button';
import { Switch } from '../../components/switch/switch';
import './agent-start.css';

export type Trial = {
  question: string;
  /** Without one, the agent says that it doesn’t know. */
  answer?: string;
  /** The page it is from. */
  from?: string;
};
export type Place = { id: string; label: string; text: string; on?: boolean };

const WORDS = {
  read: 'Read these pages',
  reading: 'Reading',
  done: '{n} pages read',
  ask: 'Ask it something',
  looking: 'Looking in your pages',
  unknown: 'I don’t know this one. I would ask you, and remember what you say.',
  from: 'From',
};

export type AgentStartProps = {
  /** What the three steps are called: read, try, switch on. */
  steps: [Step, Step, Step];
  /** Where the help pages are, and what they are called. */
  address: string;
  pages: string[];
  trials: Trial[];
  places: Place[];
  /** It writes, and a person sends. */
  careful: { label: string; text: string; on?: boolean };
  /** What is true with these places switched on. */
  result: (places: Place[], careful: boolean) => string;
  words?: Partial<typeof WORDS>;
  /** Somebody who looks over the panel. It is told at which step you are. */
  friend?: (step: number) => ReactNode;
  className?: string;
};
type Step = { title: string; text: string };

/**
 * How to begin with an agent, and each step can be done right here: let it read your pages, ask it what your customers ask,
 * and decide where it answers.
 */
export function AgentStart({
  steps,
  address,
  pages,
  trials,
  places,
  careful,
  result,
  words,
  friend,
  className,
}: AgentStartProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const [step, setStep] = useState(0);
  const [read, setRead] = useState(-1);
  const [asked, setAsked] = useState(0);
  const [looking, setLooking] = useState(false);
  const [on, setOn] = useState(() => new Set(places.filter((one) => one.on).map((one) => one.id)));
  const [slow, setSlow] = useState(careful.on ?? true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const all = read >= pages.length;

  useEffect(() => {
    if (read < 0 || read >= pages.length) return;
    const wait = setTimeout(() => setRead(read + 1), 420);
    return () => clearTimeout(wait);
  }, [read, pages.length]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (index: number) => {
    setAsked(index);
    setLooking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLooking(false), 700);
  };

  const now = trials[asked];

  const panels: ReactNode[] = [
    <>
      <p className="pkm-start-address">
        <Ink shape="search" size={18} weight={1.6} still />
        <span>{address}</span>
      </p>
      <ul role="list" className="pkm-start-pages">
        {pages.map((page, index) => (
          <li key={page} data-read={read > index || undefined}>
            <Ink
              shape={read > index ? 'check' : read === index ? 'loop' : 'page'}
              size={18}
              weight={1.6}
              still
            />
            {page}
          </li>
        ))}
      </ul>
      <ReceiptButton
        strong
        label={all ? text.done.replace('{n}', String(pages.length)) : read < 0 ? text.read : text.reading}
        shape={all ? 'check' : read < 0 ? null : 'loop'}
        over={all ? 'good' : undefined}
        off={read >= 0}
        onPress={() => setRead(0)}
      />
    </>,
    <LayoutGroup key="ask" id={id + 'ask'}>
      <div className="pkm-start-talk">
        <motion.p layout="position" layoutId={'q' + asked} transition={calm ? { duration: 0 } : glide}>
          {now.question}
        </motion.p>
        <div aria-live="polite" data-looking={looking || undefined} data-unknown={!now.answer || undefined}>
          <span className="pkm-start-from">
            <Ink shape={looking ? 'loop' : now.answer ? 'check' : 'ask'} size={18} weight={1.6} still />
            {looking ? text.looking : now.answer ? `${text.from} “${now.from}”` : 'Not in your pages'}
          </span>
          <span className="pkm-start-answer">{!looking && (now.answer ?? text.unknown)}</span>
        </div>
      </div>
      <p className="pkm-start-small">{text.ask}</p>
      <ul role="list" className="pkm-start-trials">
        {trials.map(
          (one, index) =>
            index !== asked && (
              <li key={one.question}>
                <motion.button
                  type="button"
                  layout="position"
                  layoutId={'q' + index}
                  transition={calm ? { duration: 0 } : glide}
                  className="pkm-pill"
                  onClick={() => ask(index)}
                >
                  {one.question}
                </motion.button>
              </li>
            ),
        )}
      </ul>
    </LayoutGroup>,
    <>
      <div className="pkm-start-places">
        {places.map((one) => (
          <Switch
            key={one.id}
            label={one.label}
            text={one.text}
            size={26}
            checked={on.has(one.id)}
            onChange={(yes) =>
              setOn((old) => {
                const next = new Set(old);
                if (yes) next.add(one.id);
                else next.delete(one.id);
                return next;
              })
            }
          />
        ))}
        <Switch
          label={careful.label}
          text={careful.text}
          size={26}
          checked={slow}
          onChange={(yes) => setSlow(yes)}
        />
      </div>
      <p className="pkm-start-result" aria-live="polite">
        {result(
          places.filter((one) => on.has(one.id)),
          slow,
        )}
      </p>
    </>,
  ];

  return (
    <div className={cx('pkm-base pkm-start', className)}>
      <div className="pkm-start-grid">
        <ol role="list">
          {steps.map((one, index) => (
            <li key={one.title} data-open={index === step || undefined}>
              <h3>
                <button
                  type="button"
                  aria-expanded={index === step}
                  aria-controls={id + index}
                  onClick={() => setStep(index)}
                >
                  <span aria-hidden="true">{index + 1}</span>
                  {one.title}
                </button>
              </h3>
              <Fold open={index === step}>
                <p>{one.text}</p>
              </Fold>
            </li>
          ))}
        </ol>
        <div className="pkm-start-stage" data-friend={!!friend || undefined}>
          {friend && (
            <span className="pkm-start-friend" aria-hidden="true">
              {friend(step)}
            </span>
          )}
          <div>
            {panels.map((panel, index) => (
              <div
                key={index}
                id={id + index}
                role="group"
                aria-label={steps[index].title}
                className="pkm-start-panel"
                data-on={index === step || undefined}
                inert={index !== step}
              >
                {panel}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
