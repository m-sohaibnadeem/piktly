import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, say, useCalm } from '../../foundation/base';
import { Face } from '../../foundation/face';
import { glide } from '../../foundation/springs';
import { ReceiptButton } from '../receipt-button/receipt-button';
import { SearchField } from '../search-field/search-field';
import { Tabs } from '../tabs/tabs';
import './record-log.css';

export type LogEntry = {
  id: string;
  day: string;
  time: string;
  /** A name, or nothing for the agent. */
  person?: string;
  did: string;
  /** In which workflow. */
  where?: string;
};

const WORDS = {
  everyone: 'Everyone',
  people: 'People',
  agents: 'Agents',
  who: 'Whose',
  search: 'Find in the record',
  copy: 'Copy as CSV',
  copied: 'Copied',
  none: 'Nothing here says “{text}”.',
  empty: 'Nothing yet.',
  agent: 'Agent',
};

export type RecordLogProps = {
  /** The newest first. */
  entries: LogEntry[];
  label: string;
  /** What stands for the agent. */
  mark?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

/** A cell of a table for other programs. A sign in front keeps a spreadsheet from running it as a formula. */
const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;

/** Who did what, and when: agents and people in one list. It can be searched, and taken along. */
export function RecordLog({ entries, label, mark, words, className }: RecordLogProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const [who, setWho] = useState('everyone');
  const [search, setSearch] = useState('');

  const wanted = plain(search).split(/\s+/).filter(Boolean);
  const shown = entries.filter((entry) => {
    if (who !== 'everyone' && (who === 'people') !== !!entry.person) return false;
    const all = plain(`${entry.person ?? text.agent} ${entry.did} ${entry.where ?? ''} ${entry.day}`);
    return wanted.every((word) => all.includes(word));
  });
  const days = [...new Set(shown.map((entry) => entry.day))];

  const copy = () => {
    const rows = shown.map((one) => [one.day, one.time, one.person ?? text.agent, one.did, one.where ?? '']);
    void navigator.clipboard?.writeText(rows.map((row) => row.map(cell).join(',')).join('\n'));
  };

  return (
    <div className={cx('pkm-base pkm-rec', className)}>
      <div className="pkm-rec-bar">
        <Tabs
          label={text.who}
          value={who}
          onChange={setWho}
          items={(['everyone', 'people', 'agents'] as const).map((id) => ({ id, label: text[id] }))}
        />
        <SearchField small label={text.search} value={search} onChange={setSearch} />
        <ReceiptButton label={text.copy} over="said" shape="copy" onPress={copy} />
      </div>
      <div role="group" aria-label={label}>
        {days.map((day) => (
          <section key={day} aria-label={day}>
            <h4>{day}</h4>
            <ol role="list">
              <AnimatePresence initial={false}>
                {shown
                  .filter((entry) => entry.day === day)
                  .map((entry) => (
                    <motion.li
                      key={entry.id}
                      initial={calm ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={calm ? undefined : { height: 0, opacity: 0 }}
                      transition={calm ? { duration: 0 } : glide}
                    >
                      <div data-person={entry.person ? '' : undefined}>
                        <time>{entry.time}</time>
                        <span aria-hidden="true">
                          {entry.person ? <Face name={entry.person} size={24} /> : mark}
                        </span>
                        <p>
                          <b>{entry.person ?? text.agent}</b> {entry.did}
                        </p>
                        {entry.where && <small>{entry.where}</small>}
                      </div>
                    </motion.li>
                  ))}
              </AnimatePresence>
            </ol>
          </section>
        ))}
        {!shown.length && (
          <p className="pkm-rec-none" role="status">
            {search ? say(text.none, { text: search }) : text.empty}
          </p>
        )}
      </div>
    </div>
  );
}
