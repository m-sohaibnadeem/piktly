import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import './ask-stack.css';

export type StackedAsk = {
  id: string;
  title: string;
  /** For whom, and until when. */
  about: ReactNode;
  /** The number that matters. */
  value?: string;
  mark: ReactNode;
  /** Why it asks. */
  why?: ReactNode;
};

const WORDS = {
  yes: 'Approve',
  no: 'Not now',
  more: '{n} more after this',
  last: 'The last one',
  empty: 'Nothing waits for you',
  again: 'Show them again',
};

export type AskStackProps = {
  items: StackedAsk[];
  onAnswer?: (id: string, yes: boolean) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Questions of an agent, one on top of the other. Your answer takes the first one away, and the next is there. */
export function AskStack({ items, onAnswer, words, className }: AskStackProps) {
  const text = { ...WORDS, ...words };
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState(true);
  const calm = useCalm();
  const left = items.slice(at, at + 3);
  const rest = items.length - at - 1;

  const answer = (yes: boolean) => {
    onAnswer?.(items[at].id, yes);
    setSaid(yes);
    setAt(at + 1);
  };

  return (
    <div className={cx('pkm-base pkm-stack', className)}>
      <AnimatePresence initial={false} custom={said}>
        {left.map((item, depth) => (
          <motion.div
            key={item.id}
            className="pkm-stack-card"
            inert={depth > 0}
            /* A card that was answered leaves in front of the one that comes after it. */
            style={{ zIndex: rest + 1 - depth }}
            custom={said}
            variants={{
              away: (yes: boolean) => ({ opacity: 0, y: yes ? -34 : 26, scale: 0.98 }),
            }}
            initial={{ opacity: 0, y: -26, scale: 0.9 }}
            animate={{ opacity: 1, y: depth * -9, scale: 1 - depth * 0.045 }}
            exit="away"
            transition={calm ? { duration: 0 } : { ...glide, opacity: { duration: 0.18 } }}
          >
            <motion.div animate={{ opacity: depth ? 0 : 1 }} transition={{ duration: calm ? 0 : 0.2 }}>
              <div className="pkm-stack-top">
                <span aria-hidden="true">{item.mark}</span>
                <div>
                  <b>{item.title}</b>
                  <p>{item.about}</p>
                </div>
                {item.value && <strong>{item.value}</strong>}
              </div>
              {item.why && <p className="pkm-stack-why">{item.why}</p>}
              <div className="pkm-stack-do">
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  data-strong
                  onClick={() => answer(true)}
                >
                  {text.yes}
                </button>
                <button type="button" className="pkm-pill" data-small onClick={() => answer(false)}>
                  {text.no}
                </button>
                <span>{rest ? text.more.replace('{n}', String(rest)) : text.last}</span>
              </div>
            </motion.div>
          </motion.div>
        ))}
        {!left.length && (
          <motion.div
            key="empty"
            className="pkm-stack-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={calm ? { duration: 0 } : glide}
          >
            <Ink shape="check" size={20} weight={1.7} />
            <p>{text.empty}</p>
            <button type="button" className="pkm-pill" data-small onClick={() => setAt(0)}>
              {text.again}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
