import type { ReactNode, Ref } from 'react';
import { cx } from '../../foundation/base';
import './opening.css';

export type OpeningWords = {
  /** One line, or two with a line break. Its full stop is drawn. */
  title: string;
  text?: ReactNode;
  /** Buttons. */
  children?: ReactNode;
};

export type OpeningProps = OpeningWords & {
  heading?: 1 | 2;
  /** Where the words are. */
  lay?: 'middle' | 'side' | 'foot' | 'corners';
  /** The full stop. Hand it to a scene, and it goes there: with `data-gone` a pen-blue dot is left. */
  stop?: Ref<HTMLElement>;
  /** The words and what is under them, so that a scene can leave room around them. */
  words?: Ref<HTMLHeadingElement>;
  more?: Ref<HTMLDivElement>;
  className?: string;
};

/** The large words at the top of a page. The full stop is a point, and what comes next can begin with it. */
export function Opening({
  title,
  text,
  children,
  heading = 1,
  lay = 'middle',
  stop,
  words,
  more,
  className,
}: OpeningProps) {
  const Heading = `h${heading}` as 'h1';
  const cut = title.replace(/\.\s*$/, '');
  const at = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n')) + 1;

  return (
    <div className={cx('pkm-base pkm-opening', className)} data-lay={lay}>
      <div>
        <Heading ref={words}>
          {cut.slice(0, at)}
          <span>
            {cut.slice(at)}
            <span className="pkm-sr">.</span>
            <i ref={stop} aria-hidden="true" />
          </span>
        </Heading>
        <div ref={more}>
          {text && <p>{text}</p>}
          {children && <div className="pkm-opening-do">{children}</div>}
        </div>
      </div>
    </div>
  );
}
