import { useState, type KeyboardEvent } from 'react';
import { cx } from '../../foundation/base';
import './answer-source.css';

export type SourcePage = { title: string; lines: string[] };
export type AnswerPart = {
  text: string;
  /** Which page it is from, and which line of it, counted from 0. */
  page: number;
  line: number;
};
export type AnswerSourceProps = {
  question: string;
  parts: AnswerPart[];
  pages: SourcePage[];
  /** What to do with it, said once under the answer. */
  hint?: string;
  className?: string;
};

/** An answer, and the page it is from beside it. Point at a sentence, and you see the line that it was made of. */
export function AnswerSource({ question, parts, pages, hint, className }: AnswerSourceProps) {
  const [now, setNow] = useState(0);
  const { page, line } = parts[now];

  return (
    <div className={cx('pkm-base pkm-proof', className)}>
      <div className="pkm-proof-grid">
        <div className="pkm-proof-talk">
          <p>{question}</p>
          <p>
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
          {hint && <small>{hint}</small>}
        </div>
        <div className="pkm-proof-page" aria-live="polite">
          {pages.map((one, index) => (
            <article key={one.title} data-on={index === page || undefined} inert={index !== page}>
              <h4>{one.title}</h4>
              {one.lines.map((text, at) => (
                <p key={at}>
                  <span data-meant={(index === page && at === line) || undefined}>{text}</span>
                </p>
              ))}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
