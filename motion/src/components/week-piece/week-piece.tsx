import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useSeen } from '../../foundation/base';
import { glide } from '../../foundation/springs';
import './week-piece.css';

export type WeekTime = {
  /** Which day, from 0. */
  day: number;
  /** As on a clock: “13:00”. */
  from: string;
  to: string;
  note?: string;
};

export type WeekEvent = WeekTime & {
  id: string;
  title: string;
  /** Where it is now, and how long it takes there. It moves, and everything else stays. */
  now?: WeekTime;
};

export type WeekPieceProps = {
  /** Whose week it is. */
  title: string;
  days: string[];
  events: WeekEvent[];
  /** The first and the last hour that are shown. */
  hours?: [number, number];
  /** What the two weeks are called. */
  before: string;
  after: string;
  className?: string;
};

const clock = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h + m / 60;
};

/** A week in a calendar, and what became of one thing in it. All times are to scale. It moves once, and then it is yours to move. */
export function WeekPiece({
  title,
  days,
  events,
  hours = [9, 17],
  before,
  after,
  className,
}: WeekPieceProps) {
  const root = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const seen = useSeen(root, 0.6);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [played, setPlayed] = useState(false);
  const now = picked ?? (played || calm);

  useEffect(() => {
    if (!seen) return;
    /* Long enough to see how full the day was. */
    const timer = setTimeout(() => setPlayed(true), 1100);
    return () => clearTimeout(timer);
  }, [seen]);

  const [first, last] = hours;
  const all = last - first;
  const place = ({ from, to }: WeekTime) => ({
    top: `${((clock(from) - first) / all) * 100}%`,
    height: `${((clock(to) - clock(from)) / all) * 100}%`,
  });

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-weekp', className)}
      style={{ '--_days': days.length, '--_hours': all } as CSSProperties}
    >
      <header>
        <b>{title}</b>
        <div role="group" aria-label={title}>
          {[before, after].map((name, i) => (
            <button key={name} type="button" aria-pressed={now === !!i} onClick={() => setPicked(!!i)}>
              {name}
            </button>
          ))}
        </div>
      </header>
      <div className="pkm-weekp-plan">
        <ol className="pkm-weekp-hours" aria-hidden="true">
          {Array.from({ length: all }, (_, i) => (
            <li key={i}>{first + i}:00</li>
          ))}
        </ol>
        {days.map((day, d) => (
          <section key={day} aria-label={day}>
            <h3>{day}</h3>
            <ul role="list">
              {events
                .filter((event) => event.day === d)
                .map((event) => {
                  const at = now && event.now ? event.now : event;
                  return (
                    <motion.li
                      key={event.id}
                      data-moves={event.now ? '' : undefined}
                      data-now={(event.now && now) || undefined}
                      initial={false}
                      animate={place(at)}
                      transition={calm ? { duration: 0 } : glide}
                    >
                      <div>
                        <b>{event.title}</b>
                        <span>{at.note ?? `${at.from} – ${at.to}`}</span>
                      </div>
                    </motion.li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
