import { useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { FullStop } from '../../foundation/full-stop';
import { match, plain } from '../../foundation/match';
import { Maze, type MazeExit, type MazeHandle } from '../../components/maze/maze';
import './not-found.css';

const never = () => () => {};

export type NotFoundPage = {
  label: string;
  href: string;
  note?: string;
  /** Other words that people may have in the address. */
  words?: string;
};

export type NotFoundProps = {
  title?: string;
  text?: ReactNode;
  /** The pages that there are. The first is where people go who don’t know, such as the front page. */
  pages: NotFoundPage[];
  /** What somebody has asked for. Without it, it is read from the address bar. */
  path?: string;
  /** The number that is the maze. */
  code?: string;
  /** Opens a page without leaving the app. Without it, the link is opened. */
  onOut?: (exit: MazeExit) => void;
  heading?: 1 | 2;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = {
  asked: 'You asked for',
  show: 'Show me the way',
};

/** The three pages that are nearest to what somebody has asked for. */
export function nearest(path: string, pages: NotFoundPage[], count = 3) {
  let asked = path;

  try {
    asked = decodeURIComponent(path);
  } catch {
    /* It is not a proper address. Then it is read as it is. */
  }

  const words = plain(asked)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1)
    .slice(0, 8);

  const list = pages
    .map((page, i) => ({
      page,
      i,
      score: words.reduce(
        (sum, word) =>
          sum +
          (match(word, page.label, `${page.words ?? ''} ${page.href.replace(/\W+/g, ' ')}`)?.score ?? 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, count);

  /* The way home is always there. */
  if (pages.length && !list.some((one) => !one.i)) list[list.length - 1] = { page: pages[0], i: 0, score: 0 };
  return list.map((one) => one.page);
}

/**
 * The page for an address that leads nowhere. The number is a maze, its ways out are the pages that you may have meant, and
 * whoever is in a hurry takes the link.
 */
export function NotFound({
  title = 'There is no such page',
  text,
  pages,
  path,
  code = '404',
  onOut,
  heading = 1,
  words,
  className,
}: NotFoundProps) {
  const t = { ...WORDS, ...words };
  const Heading = `h${heading}` as 'h1';
  const maze = useRef<MazeHandle>(null);
  /* The server doesn’t know the address of a page that is not there. */
  const read = useSyncExternalStore(
    never,
    () => window.location.pathname,
    () => '',
  );
  const asked = path ?? read;
  const exits = useMemo(() => nearest(asked, pages), [asked, pages]);

  return (
    <div className={cx('pkm-base pkm-lost', className)}>
      <div className="pkm-lost-say">
        <div>
          <Heading>
            <FullStop>{title}</FullStop>
          </Heading>
          <p>
            {text ?? (
              <>
                {t.asked} <code dir="ltr">{asked.slice(0, 80) || '/'}</code>
              </>
            )}
          </p>
        </div>
        <button type="button" className="pkm-pill" onClick={() => maze.current?.show(0)}>
          {t.show}
        </button>
      </div>
      <Maze ref={maze} text={code} seed={asked} exits={exits} onOut={onOut} />
    </div>
  );
}
