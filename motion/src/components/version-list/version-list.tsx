import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Face } from '../../foundation/face';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import './version-list.css';

export type Version = {
  id: string;
  /** What was changed, in a few words. */
  title: string;
  who: string;
  when: string;
  /** What it was like. It opens in its place. */
  children?: ReactNode;
};

const WORDS = { now: 'In use', back: 'Go back to this one' };

export type VersionListProps = {
  /** The newest first. That one is in use. */
  versions: Version[];
  /** Put it on top as a new version. The ones between stay in the list, so going back can be undone as well. */
  onBack?: (id: string) => void;
  label: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Everything that something has been, on one line. Going back adds a version, and takes none away. */
export function VersionList({ versions, onBack, label, words, className }: VersionListProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const [open, setOpen] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);

  return (
    <ol ref={list} role="list" aria-label={label} className={cx('pkm-base pkm-vers', className)}>
      <AnimatePresence initial={false}>
        {versions.map((version, index) => {
          const isOpen = open === version.id;
          return (
            <motion.li
              key={version.id}
              data-now={index === 0 || undefined}
              initial={calm ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              transition={calm ? { duration: 0 } : glide}
            >
              <button
                type="button"
                className="pkm-vers-row"
                aria-expanded={version.children ? isOpen : undefined}
                onClick={() => setOpen(isOpen ? null : version.id)}
              >
                <i aria-hidden="true" />
                <span>
                  <b>{version.title}</b>
                  <small>
                    <Face name={version.who} size={18} />
                    {version.who}, {version.when}
                  </small>
                </span>
                {index === 0 && <em>{text.now}</em>}
              </button>
              <Fold open={isOpen}>
                <div className="pkm-vers-more">
                  {version.children}
                  {index > 0 && onBack && (
                    <button
                      type="button"
                      className="pkm-pill"
                      data-small
                      onClick={() => {
                        setOpen(null);
                        onBack(version.id);
                        list.current?.querySelector('button')?.focus({ preventScroll: true });
                      }}
                    >
                      <Ink shape="back" size={16} still />
                      {text.back}
                    </button>
                  )}
                </div>
              </Fold>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
