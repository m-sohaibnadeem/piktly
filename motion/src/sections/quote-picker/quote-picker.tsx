import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { glide } from '../../foundation/springs';
import './quote-picker.css';

export type Quote = {
  text: string;
  name: string;
  /** What they do, and where. */
  role: string;
  /** Something that can be counted, in a few words. */
  fact?: string;
  /** Where there is more of it: the whole story. */
  link?: { label: string; href: string };
  /** A photo. Without one, there are the letters of the name. */
  src?: string;
  /** Or any other picture. */
  face?: ReactNode;
};
export type QuotePickerProps = {
  items: Quote[];
  /** What this is, for people who can’t see it. */
  label: string;
  className?: string;
};

const letters = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join('');

/** What customers say, one at a time and large enough to be read, with everybody who said something beside it. */
export function QuotePicker({ items, label, className }: QuotePickerProps) {
  const id = useId();
  const calm = useCalm();
  const [now, setNow] = useState(0);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (now + step + items.length) % items.length;
    setNow(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };

  return (
    <div className={cx('pkm-base pkm-quotes', className)}>
      <div className="pkm-quotes-grid">
        <div className="pkm-quotes-said">
          {items.map((one, index) => (
            <figure
              key={one.name}
              id={`${id}p${index}`}
              role="tabpanel"
              aria-labelledby={`${id}t${index}`}
              data-on={index === now || undefined}
              inert={index !== now}
            >
              <blockquote>{one.text}</blockquote>
              {one.fact && <figcaption>{one.fact}</figcaption>}
              {one.link && (
                <a className="pkm-pill" href={safeLink(one.link.href)}>
                  {one.link.label}
                </a>
              )}
            </figure>
          ))}
        </div>
        <div role="tablist" aria-label={label} aria-orientation="vertical" onKeyDown={keys}>
          {items.map((one, index) => (
            <button
              key={one.name}
              type="button"
              role="tab"
              id={`${id}t${index}`}
              aria-controls={`${id}p${index}`}
              aria-selected={index === now}
              tabIndex={index === now ? 0 : -1}
              onClick={() => setNow(index)}
            >
              {index === now && (
                <motion.i
                  layoutId={id + 'on'}
                  initial={false}
                  transition={calm ? { duration: 0 } : glide}
                  aria-hidden="true"
                />
              )}
              {one.src ? (
                <img src={one.src} alt="" width={40} height={40} />
              ) : (
                <b aria-hidden="true" data-face={!!one.face || undefined}>
                  {one.face ?? letters(one.name)}
                </b>
              )}
              <span>
                {one.name}
                <small>{one.role}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
