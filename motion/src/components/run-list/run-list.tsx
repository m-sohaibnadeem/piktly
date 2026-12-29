import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, say, useCalm } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { Ink, type InkShape } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { SearchField } from '../search-field/search-field';
import { Tabs } from '../tabs/tabs';
import './run-list.css';

export type RunListState = 'run' | 'ask' | 'done' | 'fail';

export type RunListItem = {
  id: string;
  /** The workflow. */
  title: string;
  /** What this run is about. */
  about: string;
  state: RunListState;
  /** What it does now, or how it ended. */
  said?: string;
  when: string;
  took?: string;
  cost?: string;
  mark?: ReactNode;
  href?: string;
};

const SHAPE: Record<RunListState, InkShape> = { run: 'loop', ask: 'ask', done: 'check', fail: 'cross' };

const WORDS = {
  all: 'All',
  ask: 'Your turn',
  run: 'At work',
  fail: 'Went wrong',
  done: 'Done',
  filter: 'Which runs',
  search: 'Find a run',
  none: 'No run matches “{text}”.',
  empty: 'None at the moment.',
  again: 'Run again',
  againOf: 'Run “{about}” again',
};

export type RunListProps = {
  runs: RunListItem[];
  label: string;
  onOpen?: (id: string) => void;
  /** For runs that went wrong. */
  onAgain?: (id: string) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

/** All runs, with the ones that wait for you never far away. A run changes its state where it stands. */
export function RunList({ runs, label, onOpen, onAgain, words, className }: RunListProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const [state, setState] = useState<'all' | RunListState>('all');
  const [search, setSearch] = useState('');

  const wanted = plain(search).split(/\s+/).filter(Boolean);
  const shown = runs.filter((run) => {
    if (state !== 'all' && run.state !== state) return false;
    const all = plain(`${run.title} ${run.about} ${run.said ?? ''}`);
    return wanted.every((word) => all.includes(word));
  });
  const many = (one: RunListState) => runs.filter((run) => run.state === one).length;

  return (
    <div className={cx('pkm-base pkm-runs', className)}>
      <div className="pkm-runs-bar">
        <Tabs
          label={text.filter}
          value={state}
          onChange={(id) => setState(id as typeof state)}
          items={[
            { id: 'all', label: text.all },
            ...(['ask', 'run', 'fail', 'done'] as const).map((id) => ({
              id,
              label: many(id) ? `${text[id]} ${many(id)}` : text[id],
            })),
          ]}
        />
        <SearchField small label={text.search} value={search} onChange={setSearch} />
      </div>
      <ul role="list" aria-label={label}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((run) => {
            const inside = (
              <>
                <span className="pkm-runs-state">
                  <Ink shape={SHAPE[run.state]} size={18} weight={1.6} />
                  <span className="pkm-sr">{text[run.state]}</span>
                </span>
                <span className="pkm-runs-text">
                  <b>{run.about}</b>
                  <small>{run.title}</small>
                </span>
                <span className="pkm-runs-said">{run.said}</span>
                <span className="pkm-runs-no">{run.took}</span>
                <span className="pkm-runs-no" data-cost>
                  {run.cost}
                </span>
                <time>{run.when}</time>
              </>
            );
            return (
              <motion.li
                key={run.id}
                layout={calm ? false : 'position'}
                data-state={run.state}
                initial={calm ? false : { opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={calm ? { duration: 0 } : glide}
              >
                {run.href ? (
                  <a className="pkm-runs-row" href={safeLink(run.href)}>
                    {inside}
                  </a>
                ) : (
                  <button type="button" className="pkm-runs-row" onClick={() => onOpen?.(run.id)}>
                    {inside}
                  </button>
                )}
                {run.state === 'fail' && onAgain && (
                  <button
                    type="button"
                    className="pkm-pill"
                    data-small
                    aria-label={say(text.againOf, { about: run.about })}
                    onClick={() => onAgain(run.id)}
                  >
                    <Ink shape="again" size={16} still />
                    <span>{text.again}</span>
                  </button>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {!shown.length && (
        <p className="pkm-runs-none" role="status">
          {search ? say(text.none, { text: search }) : text.empty}
        </p>
      )}
    </div>
  );
}
