import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent } from 'motion/react';
import { cx, useCalm, useSize } from '../../foundation/base';
import { Figures } from '../../foundation/numeral';
import { settle } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { PaperBike, type PaperBikeProps } from '../paper-bike/paper-bike';
import { PaperPile } from '../paper-pile/paper-pile';
import { PaperSky } from '../paper-sky/paper-sky';
import './work-day.css';

const WORDS = { when: 'When', left: 'Left over', home: 'Home at' };

export type WorkDayProps = {
  /** When it was: "January". */
  when: string;
  /** How much work was left at the end of the day. One sheet for each. */
  left: number;
  /** When they went home: 17.5 is half past five. */
  home: number;
  /** How far the bike is built. */
  built: PaperBikeProps['built'];
  /** They got on it. */
  riding?: boolean;
  /** Whose day it is. */
  friend: ReactNode;
  /** The colour of that person’s arm. */
  arm?: string;
  /** The most work that there can be, for the room above the pile. */
  most?: number;
  locale?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const sayHour = (hour: number, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: hour % 1 ? '2-digit' : undefined,
    timeZone: 'UTC',
  })
    .format(hour * 3600000)
    .replace(/[\u202f\u00a0]/g, ' ');

/** The end of a day at work: what is left, when they go home, and what there was time for besides. */
export function WorkDay({
  when,
  left,
  home,
  built,
  riding = false,
  friend,
  arm,
  most = left,
  locale = 'en-US',
  words,
  className,
}: WorkDayProps) {
  const labels = { ...WORDS, ...words };
  const calm = useCalm();
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  /* Everything is as large as the picture allows. */
  const unit = Math.max(120, Math.min(w * 0.8, h * 0.98));

  /* The sheets leave one after the other. */
  const count = useMotionValue(left);
  const [sheets, setSheets] = useState(left);
  useMotionValueEvent(count, 'change', (now) => setSheets(Math.max(0, Math.round(now))));
  useEffect(() => {
    const move = animate(count, left, calm ? { duration: 0 } : settle);
    return () => move.stop();
  }, [count, left, calm]);

  const time = sayHour(home, locale);

  return (
    <div ref={box} className={cx('pkm-base pkm-workday', className)}>
      <PaperSky hour={home} mood={riding ? 'happy' : 'waits'} horizon={0.6}>
        <div className="pkm-workday-room" aria-hidden="true" style={{ width: unit, height: unit }}>
          <motion.div
            className="pkm-workday-who"
            initial={false}
            animate={{
              x: riding ? unit * 0.311 : 0,
              y: riding ? unit * -0.276 : 0,
              scale: riding ? 0.84 : 1,
            }}
            transition={calm ? { duration: 0 } : settle}
          >
            {friend}
          </motion.div>
          <div className="pkm-workday-bike">
            <PaperBike built={built} size="100%" arm={riding ? arm : undefined} />
          </div>
          <div className="pkm-workday-pile">
            <PaperPile count={sheets} room={most} size="100%" />
            <svg viewBox="-4 -27 108 90">
              <path d="M0 0L50 27V63L0 36Z" fill="#c1693c" />
              <path d="M100 0L50 27V63L100 36Z" fill="#9c4f2a" />
              <path d="M0 0L50 -27L100 0L50 27Z" fill="#e08a55" />
            </svg>
          </div>
        </div>
      </PaperSky>
      <dl>
        <div>
          <dt className="pkm-sr">{labels.when}</dt>
          <dd>
            <span className="pkm-sr">{when}</span>
            <Written text={when} />
          </dd>
        </div>
        <div>
          <dt>{labels.left}</dt>
          <dd>
            <span className="pkm-sr">{left}</span>
            <Figures value={left} size={20} weight={2.2} />
          </dd>
        </div>
        <div>
          <dt>{labels.home}</dt>
          <dd>
            <span className="pkm-sr">{time}</span>
            <Written text={time} />
          </dd>
        </div>
      </dl>
    </div>
  );
}
