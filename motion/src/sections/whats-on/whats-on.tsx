import { useId, type ReactNode } from 'react';
import { cx, useValue } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { SectionTitle } from '../../components/section-title/section-title';
import { TearOff } from '../../components/tear-off/tear-off';
import './whats-on.css';

export type Happening = {
  /** Like `2026-03-14`. */
  date: string;
  title: string;
  /** When it begins. */
  time?: string;
  place?: string;
  text?: ReactNode;
  /** What to do about it, such as a link to the tickets. */
  action?: ReactNode;
};

export type WhatsOnProps = {
  title: string;
  text?: ReactNode;
  events: Happening[];
  /** Which one is open. */
  at?: number;
  defaultAt?: number;
  onAt?: (at: number) => void;
  /** For the names of the days and months, like `en` or `pt-PT`. */
  locale?: string;
  heading?: 2 | 3;
  className?: string;
};

/** What happens, and when. Press an evening in the list, and the calendar tears its leaves off until it is there. */
export function WhatsOn({
  title,
  text,
  events,
  at: given,
  defaultAt = 0,
  onAt,
  locale = 'en',
  heading = 2,
  className,
}: WhatsOnProps) {
  const id = useId();
  const Under = `h${heading + 1}` as 'h3';
  const [at, setAt] = useValue(given, defaultAt, onAt);

  const short = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  return (
    <section className={cx('pkm-base pkm-on', className)}>
      <SectionTitle title={title} text={text} heading={heading} />
      <div className="pkm-on-room">
        <TearOff
          label={title}
          days={events.map((event) => ({
            date: event.date,
            title: event.title,
            text: [event.time, event.place].filter(Boolean).join(', '),
          }))}
          at={at}
          onAt={setAt}
          locale={locale}
          row={events.length > 1}
        />
        <ol>
          {events.map((event, i) => (
            <li
              key={event.date + event.title}
              data-on={i === at || undefined}
              data-gone={i < at || undefined}
            >
              <Under>
                <button
                  type="button"
                  aria-expanded={i === at}
                  aria-controls={id + i}
                  onClick={() => setAt(i)}
                >
                  <time dateTime={event.date}>{short.format(new Date(event.date + 'T12:00:00Z'))}</time>
                  <b>{event.title}</b>
                  {event.time && <span>{event.time}</span>}
                </button>
              </Under>
              <Fold open={i === at} id={id + i}>
                <div className="pkm-on-more">
                  {event.text && <p>{event.text}</p>}
                  {event.action && <div>{event.action}</div>}
                </div>
              </Fold>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
