import { useCallback, useRef, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { Marbled } from '../../foundation/marbled';
import { Marker, type Mark } from '../../components/marker/marker';
import { Ribbon } from '../../components/ribbon/ribbon';
import './article.css';

export type ArticlePart = {
  /** Its heading gets this id, so that people can send a link to it. */
  id: string;
  title: string;
  text: ReactNode;
};

export type ArticleProps = {
  title: string;
  /** One or two sentences under the title. */
  text?: ReactNode;
  /** Small words above the title, such as the name of the magazine. */
  above?: ReactNode;
  /** Who wrote it, and when. */
  by?: ReactNode;
  /** How many minutes it takes. */
  minutes?: number;
  /** How it begins, before the first heading. Its first letter is cut out of marbled paper. */
  children?: ReactNode;
  parts?: ArticlePart[];
  /** What to read after it. */
  next?: { title: string; text?: ReactNode; href: string };
  marks?: Mark[];
  defaultMarks?: Mark[];
  onMarks?: (marks: Mark[]) => void;
  onRead?: (part: number) => void;
  heading?: 1 | 2;
  /** How far the ribbon is from the top of the window, such as the height of your navigation. */
  top?: number;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = { next: 'Read next', minutes: '{n} minutes' };

/**
 * A text to sit down with. A ribbon hangs beside it, as long as you have read, and there is a pen for what you want to keep.
 */
export function Article({
  title,
  text,
  above,
  by,
  minutes,
  children,
  parts = [],
  next,
  marks,
  defaultMarks,
  onMarks,
  onRead,
  heading = 1,
  top,
  labels,
  className,
}: ArticleProps) {
  const Heading = `h${heading}` as 'h1';
  const Under = `h${heading + 1}` as 'h2';
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);

  /** The paper that the first letter is cut out of. */
  const cut = useCallback((sheet: HTMLCanvasElement) => {
    root.current!.style.setProperty('--_sheet', `url(${sheet.toDataURL('image/png')})`);
    root.current!.dataset.cut = '';
  }, []);

  return (
    <article ref={root} className={cx('pkm-base pkm-article', className)}>
      <header>
        {above && <div className="pkm-article-above">{above}</div>}
        <Heading>{title}</Heading>
        {text && <p>{text}</p>}
        {(by || minutes) && (
          <div className="pkm-article-by">
            {by && <span>{by}</span>}
            {minutes && <span>{words.minutes.replace('{n}', String(minutes))}</span>}
          </div>
        )}
      </header>
      <div className="pkm-article-room">
        <div ref={body} className="pkm-article-body">
          <Marker value={marks} defaultValue={defaultMarks} onChange={onMarks}>
            {children && <div className="pkm-article-first">{children}</div>}
            {parts.map((part) => (
              <section key={part.id} aria-labelledby={part.id}>
                <Under id={part.id}>{part.title}</Under>
                {part.text}
              </section>
            ))}
          </Marker>
        </div>
        <div className="pkm-article-side">
          <Ribbon
            of={body}
            top={top}
            minutes={minutes}
            onRead={onRead}
            stops={parts.map((part) => ({ id: part.id, label: part.title }))}
          />
        </div>
      </div>
      {next && (
        <a className="pkm-article-next" href={safeLink(next.href)}>
          <span>{words.next}</span>
          <b>{next.title}</b>
          {next.text && <small>{next.text}</small>}
          <svg viewBox="0 0 96 24" aria-hidden="true">
            <path d="M2 12H94" />
            <path d="M84 3q3 7 10 9q-7 2-10 9" />
          </svg>
        </a>
      )}
      <span className="pkm-article-sheet" aria-hidden="true">
        <Marbled seed={title} size={7} pattern="curls" onPaint={cut} />
      </span>
    </article>
  );
}
