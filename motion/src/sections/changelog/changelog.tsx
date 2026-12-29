import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { cx, say } from '../../foundation/base';
import { FullStop } from '../../foundation/full-stop';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Ink, type InkShape } from '../../foundation/ink';
import { Fit } from '../../foundation/written';
import { TreeRings, type TreeRingsHandle } from '../../components/tree-rings/tree-rings';
import './changelog.css';

export type Kind = 'new' | 'better' | 'fixed';

export type Release = {
  /** For the address of it, such as "v2-4". */
  id: string;
  version: string;
  /** As in "2026-05-14". */
  date: string;
  title?: string;
  text?: ReactNode;
  new?: ReactNode[];
  better?: ReactNode[];
  fixed?: ReactNode[];
  /** A branch grew here: it gets a knot in the wood. */
  big?: boolean;
  /** Anything else, such as a picture. */
  children?: ReactNode;
};

export type ChangelogProps = {
  /** The newest first. */
  releases: Release[];
  title?: ReactNode;
  text?: ReactNode;
  /** The `id` of the last one that this person has read. */
  read?: string;
  /** How many are open at first. The tree always has all its rings. */
  first?: number;
  heading?: 1 | 2 | 3;
  locale?: string;
  words?: Partial<Words>;
  className?: string;
};

const WORDS = {
  all: 'All',
  new: 'New',
  better: 'Better',
  fixed: 'Fixed',
  show: 'Show',
  read: 'You’ve read up to here',
  older: '{n} older ones',
  none: 'Nothing of that here',
};

type Words = typeof WORDS;
const KINDS: Kind[] = ['new', 'better', 'fixed'];
const ICONS: Record<Kind, InkShape> = { new: 'plus', better: 'up', fixed: 'check' };

/**
 * What has changed, as the rings of a tree. Every release is a ring as wide as there is in it, and the tree
 * is as old as the one you are reading.
 */
export function Changelog({
  releases,
  title,
  text,
  read,
  first = 6,
  heading = 2,
  locale = 'en-US',
  words,
  className,
}: ChangelogProps) {
  const labels = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const wood = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const tree = useRef<TreeRingsHandle>(null);
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [at, setAt] = useState(0);
  const [whole, setWhole] = useState(releases.length <= first + 1);
  const [wide, setWide] = useState(false);
  const amount = releases.length;

  const count = (release: Release, key: Kind | 'all') =>
    key === 'all'
      ? KINDS.reduce((sum, query) => sum + (release[query]?.length ?? 0), 0)
      : (release[key]?.length ?? 0);

  const sums = useMemo(
    () =>
      Object.fromEntries(
        (['all', ...KINDS] as const).map((key) => [
          key,
          releases.reduce((sum, release) => sum + count(release, key), 0),
        ]),
      ) as Record<Kind | 'all', number>,
    [releases],
  );

  const day = (d: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(d.slice(0, 10) + 'T00:00:00Z'));

  const Heading = `h${heading}` as 'h2';
  const Sub = `h${heading + 1}` as 'h3';
  const now = useRef({ at });
  const want = useRef<string | null>(null);

  useIsoLayoutEffect(() => {
    now.current = { at };
  });

  useIsoLayoutEffect(() => {
    const element = root.current!;
    const heads = () => list.current!.querySelectorAll<HTMLElement>('[data-release]');

    const size = () => {
      const wide = element.clientWidth >= 760;
      element.toggleAttribute('data-wide', wide);
      setWide(wide);
      follow();
    };

    /* The one that is read is the last one whose name has passed a line. */
    const follow = () => {
      tree.current?.moved();
      const all = heads();
      if (!all.length) return;
      const box = list.current!.getBoundingClientRect();

      const top =
        element.dataset.wide === undefined
          ? wood.current!.getBoundingClientRect().bottom + 24
          : innerHeight * 0.3;

      const reading = Math.max(0, Math.min(1, 1 - (box.bottom - innerHeight * 0.92) / (innerHeight * 0.7)));
      const line = top + reading * Math.max(0, innerHeight * 0.82 - top);
      let i = 0;

      all.forEach((target, j) => {
        if (!target.closest('[inert]') && target.getBoundingClientRect().top <= line) i = j;
      });

      setAt(i);
    };

    size();
    const resizeObserver = new ResizeObserver(size);
    resizeObserver.observe(element);
    resizeObserver.observe(list.current!);
    addEventListener('scroll', follow, { passive: true, capture: true });

    return () => {
      resizeObserver.disconnect();
      removeEventListener('scroll', follow, { capture: true });
    };
  }, []);

  const old = useMemo(() => [...releases].reverse(), [releases]);

  const rings = useMemo(
    () => old.map((release) => ({ id: release.id, size: count(release, kind), big: !!release.big })),
    [old, kind],
  );

  const go = (i: number) => {
    const release = releases[i];
    if (!release) return;
    if (i >= first && !whole) {
      want.current = release.id;
      setWhole(true);
      return;
    }

    const elementById = document.getElementById(release.id);
    if (!elementById) return;

    elementById.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    if (!whole || !want.current) return;
    const id = want.current;
    want.current = null;
    const timer = setTimeout(() => go(releases.findIndex((release) => release.id === id)), 60);
    return () => clearTimeout(timer);
  }, [whole]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const look = () => {
      const i = releases.findIndex((release) => '#' + release.id === location.hash);
      if (i >= first) go(i);
    };

    look();
    addEventListener('hashchange', look);
    return () => removeEventListener('hashchange', look);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = releases[Math.min(at, amount - 1)];

  const one = (release: Release, i: number) => {
    const some = count(release, kind) > 0;

    return (
      <article
        key={release.id}
        id={release.id}
        data-release=""
        data-now={i === at || undefined}
        data-none={!some || undefined}
      >
        <header>
          <Sub>
            <a href={'#' + release.id}>
              <span data-version="">{release.version}</span>
            </a>
          </Sub>
          <time dateTime={release.date.slice(0, 10)}>{day(release.date)}</time>
        </header>
        <Fold open={some}>
          <div className="pkm-log-body">
            {release.title && <p className="pkm-log-title">{release.title}</p>}
            {release.text && <div className="pkm-log-text">{release.text}</div>}
            {KINDS.map(
              (key) =>
                (release[key]?.length ?? 0) > 0 && (
                  <Fold key={key} open={kind === 'all' || kind === key}>
                    <section className="pkm-log-kind" aria-label={labels[key]}>
                      <span aria-hidden="true">
                        <Ink shape={ICONS[key]} size={16} />
                        {labels[key]}
                      </span>
                      <ul>
                        {release[key]!.map((x, j) => (
                          <li key={j}>{x}</li>
                        ))}
                      </ul>
                    </section>
                  </Fold>
                ),
            )}
            {release.children}
          </div>
        </Fold>
        {!some && <p className="pkm-log-none">{labels.none}</p>}
        {read !== undefined && releases[i + 1]?.id === read && (
          <div className="pkm-log-read">
            <span>{labels.read}</span>
          </div>
        )}
      </article>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} className={cx('pkm-base pkm-log', className)}>
        {title && (
          <div className="pkm-log-head">
            <Heading>{typeof title === 'string' ? <FullStop>{title}</FullStop> : title}</Heading>
            {text && <p>{text}</p>}
          </div>
        )}
        <div className="pkm-log-pick" role="group" aria-label={labels.show}>
          {(['all', ...KINDS] as const)
            .filter((key) => sums[key] > 0)
            .map((key) => (
              <button
                key={key}
                type="button"
                className="pkm-pill"
                data-small
                aria-pressed={kind === key}
                data-strong={kind === key || undefined}
                onClick={() => setKind(key)}
              >
                {labels[key]}
                <small>{sums[key]}</small>
              </button>
            ))}
        </div>
        <div className="pkm-log-wood">
          <div ref={wood}>
            <TreeRings
              ref={tree}
              rings={rings}
              value={amount - 1 - at}
              onChange={(i) => go(amount - 1 - i)}
              strip={!wide}
              name={(i) => (old[i] ? `${old[i].version}, ${day(old[i].date)}` : '')}
              words={() =>
                list.current
                  ?.querySelectorAll('[data-release]')
                  [now.current.at]?.querySelector('[data-version]') ?? null
              }
            >
              <div className="pkm-log-here" aria-hidden="true">
                {shown && (
                  <>
                    <Fit text={shown.version} />
                    <Fit text={day(shown.date)} />
                  </>
                )}
              </div>
            </TreeRings>
          </div>
        </div>
        <div ref={list} className="pkm-log-list">
          {releases.slice(0, whole ? amount : first).map(one)}
          {!whole && (
            <>
              <button
                type="button"
                className="pkm-pill"
                onClick={() => {
                  want.current = null;
                  setWhole(true);
                }}
              >
                <Ink shape="more" size={18} />
                {say(labels.older, { n: amount - first })}
              </button>
            </>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
