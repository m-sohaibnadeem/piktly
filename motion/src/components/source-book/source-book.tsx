import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { AnswerPart } from '../answer-source/answer-source';
import { cx, useCalm, useSize } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { OpenBook, type BookPage } from '../open-book/open-book';
import './source-book.css';

export type SourceBookProps = {
  question: string;
  parts: AnswerPart[];
  /** Two pages: an open book. */
  pages: [BookPage, BookPage];
  /** Somebody who reads along, over the edge of the book. */
  reader?: ReactNode | ((line: number, page: number) => ReactNode);
  className?: string;
};

type Cord = { back: string; front: string };

/**
 * An answer, and the open book that it is from. A string goes from each sentence to its line. When the line is on the right,
 * the string goes under the page and comes up in the fold.
 */
export function SourceBook({ question, parts, pages, reader, className }: SourceBookProps) {
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const { w, h, rtl } = useSize(root);
  const [now, setNow] = useState(0);
  const [cord, setCord] = useState<Cord>();
  const { page, line } = parts[now];

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let live = true;

    const measure = () => {
      if (!live) return;
      const box = element.getBoundingClientRect();
      const at = (one: Element) => {
        const { left, top, width, height } = one.getBoundingClientRect();
        return { l: left - box.left, t: top - box.top, w: width, h: height };
      };
      const bubble = at(element.querySelector('.pkm-sbook-said')!);
      const said = at(element.querySelector('[aria-pressed=true]')!);
      const to = at(element.querySelector('[data-meant]')!);
      const side = at(element.querySelector('[data-meant]')!.closest('article')!);
      /* Read from right to left, the book is on the other side. */
      const way = rtl ? -1 : 1;
      const out = (one: typeof bubble) => (rtl ? one.l : one.l + one.w);
      const into = (one: typeof bubble) => (rtl ? one.l + one.w : one.l);
      const beside = (into(to) - out(bubble)) * way > 0;
      const from = beside
        ? [out(bubble) - 4 * way, said.t + said.h / 2]
        : [into(bubble) + 34 * way, bubble.t + bubble.h - 4];
      const end = [into(to) - 7 * way, to.t + Math.min(to.h / 2, 13)];
      const edge = [into(side) + (page ? -way : way), end[1]];
      const go = (a: number[], b: number[]) =>
        beside
          ? `M${a} C${a[0] + 60 * way} ${a[1]} ${b[0] - 70 * way} ${b[1] + 26} ${b}`
          : `M${a} C${a[0]} ${a[1] + 46} ${b[0] - 34 * way} ${b[1] - 30} ${b}`;
      setCord({ back: go(from, edge), front: `M${edge} L${end}` });
    };

    measure();
    /* Letters that come later are of another width. */
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [now, page, w, h, rtl]);

  const pull = calm ? { duration: 0 } : settle;

  return (
    <div className={cx('pkm-base pkm-sbook', className)} ref={root}>
      <div className="pkm-sbook-talk">
        <p>{question}</p>
        <p className="pkm-sbook-said">
          {parts.map((part, index) => (
            <span key={index}>
              <span
                role="button"
                tabIndex={0}
                aria-pressed={index === now}
                onClick={() => setNow(index)}
                onFocus={() => setNow(index)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setNow(index)}
                onKeyDown={(event: KeyboardEvent) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  setNow(index);
                }}
              >
                {part.text}
              </span>{' '}
            </span>
          ))}
        </p>
      </div>
      <OpenBook
        pages={pages}
        page={page}
        line={line}
        reader={typeof reader === 'function' ? reader(line, page) : reader}
      />
      {cord && (
        <>
          <svg className="pkm-sbook-string" data-under aria-hidden="true">
            <motion.path initial={false} animate={{ d: cord.back }} transition={pull} />
          </svg>
          <svg className="pkm-sbook-string" aria-hidden="true">
            <motion.path key={page} initial={false} animate={{ d: cord.front }} transition={pull} />
          </svg>
        </>
      )}
    </div>
  );
}
