import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import './story-opening.css';

export type StoryOpeningProps = {
  /** The way back to all of them. */
  back?: { label: string; href: string };
  /** Whose story it is: their logo, or a sign and their name. */
  whose?: ReactNode;
  title: string;
  text?: ReactNode;
  /** What stands beside it: the facts. */
  children?: ReactNode;
  /** The picture along the bottom. */
  under?: ReactNode;
  /** Puts it on a background: `(part) => <Folds>{part}</Folds>`. The words are marked, so it makes room for them. */
  on?: (part: ReactNode) => ReactNode;
  id?: string;
  className?: string;
};

/** How a story begins: whose it is, what happened in one line, the facts beside it, and a picture they can walk into. */
export function StoryOpening({
  back,
  whose,
  title,
  text,
  children,
  under,
  on,
  id,
  className,
}: StoryOpeningProps) {
  const part = (
    <header className={cx('pkm-base pkm-tale', className)}>
      <div className="pkm-tale-in">
        <div data-stone>
          {back && (
            <a className="pkm-pill" data-small href={safeLink(back.href)}>
              <Ink shape="left" size={16} weight={1.7} />
              {back.label}
            </a>
          )}
          {whose && <div className="pkm-tale-whose">{whose}</div>}
          <h1 id={id} tabIndex={-1}>
            {title}
          </h1>
          {text && <p>{text}</p>}
        </div>
        {children && <div className="pkm-tale-facts">{children}</div>}
      </div>
      {under && <div className="pkm-tale-under">{under}</div>}
    </header>
  );
  return on ? on(part) : part;
}
