import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './two-texts.css';

export type TwoTextsPart = {
  /** For links to it. */
  id: string;
  title: string;
  /** What it means, in words that everybody uses. */
  short: string;
  /** What counts, one paragraph after the other. */
  text: ReactNode[];
};

export type TwoTextsProps = {
  title: string;
  /** One or two sentences under the title. */
  text?: ReactNode;
  /** When it was changed the last time. */
  date?: string;
  parts: TwoTextsPart[];
  heading?: 1 | 2;
  className?: string;
};

/** A text that has to be exact, such as terms. Beside every part stands what it means, and that alone is enough to read. */
export function TwoTexts({ title, text, date, parts, heading = 1, className }: TwoTextsProps) {
  const Title = `h${heading}` as 'h1';
  const Part = `h${heading + 1}` as 'h2';

  return (
    <article className={cx('pkm-base pkm-twot', className)}>
      <header>
        <Title>{title}</Title>
        {text && <p>{text}</p>}
        {date && <small>{date}</small>}
      </header>
      {parts.map((part) => (
        <section key={part.id} id={part.id} aria-labelledby={`${part.id}-name`}>
          <div>
            <Part id={`${part.id}-name`}>{part.title}</Part>
            <p>{part.short}</p>
          </div>
          <div>
            {part.text.map((one, i) => (
              <p key={i}>{one}</p>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
