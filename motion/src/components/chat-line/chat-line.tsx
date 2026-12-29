import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { animate } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { feel, settle } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './chat-line.css';

export type ChatLineProps = {
  /** Said by you, on your side, or by somebody else. */
  mine?: boolean;
  text: string;
  /** What is being done until the first word is there: "Looking it up". */
  wait?: string;
  /** More words may still come. */
  live?: boolean;
  /** It was there before, so it is not written again. */
  old?: boolean;
  failed?: boolean;
  /** Where it has it from. */
  from?: string;
  /** The page of that. */
  href?: string;
  onFollow?: (href: string) => void;
  /** The colour of whoever says it. */
  tone?: string;
  /** Who says it, for people who can't see the sides. */
  name?: string;
  /** Where it was written: it goes to its place from there. */
  origin?: DOMRect;
  /** Every word is there. */
  onWritten?: () => void;
  /** Under the words, once they are all there. */
  children?: ReactNode;
  className?: string;
};

/** The words come in gusts, and are written at an even pace. */
function useWords(text: string, live: boolean, still: boolean, onWritten?: () => void) {
  const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);
  const [count, setCount] = useState(still ? words.length : 0);
  const shown = still ? words.length : Math.min(count, words.length);
  const waits = words.length - shown;
  const tell = useRef(onWritten);
  useEffect(() => {
    tell.current = onWritten;
  });

  useEffect(() => {
    if (!waits) return;
    const timer = setTimeout(() => setCount(shown + Math.ceil(waits / 26)), 34 / feel().pace);
    return () => clearTimeout(timer);
  }, [shown, waits]);

  const all = !live && !waits && words.length > 0;
  useEffect(() => {
    if (all) tell.current?.();
  }, [all]);

  return { words: words.slice(0, shown), all };
}

/** One thing that was said. What you wrote comes from where you wrote it; an answer first says what is being done. */
export function ChatLine({
  mine,
  text,
  wait,
  live = false,
  old = false,
  failed,
  from,
  href,
  onFollow,
  tone,
  name,
  origin,
  onWritten,
  children,
  className,
}: ChatLineProps) {
  const calm = useCalm();
  const box = useRef<HTMLDivElement>(null);
  const [first] = useState({ origin, old });
  const { words, all } = useWords(text, live, !!mine || first.old || calm, onWritten);

  useLayoutEffect(() => {
    const element = box.current!;
    if (calm || first.old) return;
    const start = first.origin;
    if (!start) {
      if (!mine) animate(element, { scale: [0.7, 1], opacity: [0, 1] }, settle);
      return;
    }
    const at = element.getBoundingClientRect();
    /* From the same side: the ends of both boxes lie on each other. */
    const x =
      mine && getComputedStyle(element).direction !== 'rtl' ? start.right - at.right : start.left - at.left;
    animate(element, { x: [x, 0], y: [start.top - at.top, 0] }, settle);
  }, [first]); // eslint-disable-line react-hooks/exhaustive-deps

  const page = safeLink(href);
  const waiting = !words.length && !failed;

  return (
    <div
      className={cx('pkm-base pkm-said', className)}
      data-mine={mine || undefined}
      data-failed={failed || undefined}
      style={tone ? ({ '--pk-tone': tone } as CSSProperties) : undefined}
    >
      <div ref={box} className="pkm-said-box">
        {name && <span className="pkm-sr">{name}: </span>}
        {waiting ? (
          <span className="pkm-said-wait">
            <Ink shape="loop" size={18} weight={1.7} />
            <span className="pkm-sr">{wait}</span>
            <span aria-hidden="true">
              <Fit text={wait ?? '…'} />
            </span>
          </span>
        ) : mine || first.old || calm ? (
          text
        ) : (
          <>
            <span className="pkm-sr">{all || failed ? text : ''}</span>
            <span aria-hidden="true">
              {words.map((word, index) => (
                <span key={index}>{word}</span>
              ))}
            </span>
          </>
        )}
        {from && (all || first.old) && (
          <small>
            <Ink shape="page" size={14} weight={1.7} />
            {page ? (
              <a href={page} onClick={() => onFollow?.(page)}>
                {from}
              </a>
            ) : (
              from
            )}
          </small>
        )}
      </div>
      {children}
    </div>
  );
}
