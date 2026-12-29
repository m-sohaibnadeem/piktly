import { useEffect, useId, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { clamp, cx, useCalm, useSize } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { Eyes, type Mood } from '../paper-eyes/paper-eyes';
import './paper-sky.css';

export type PaperSkyProps = {
  /** The time of the day: 14.5 is half past two. */
  hour: number;
  /** How the sun feels. */
  mood?: Mood;
  /** How far down the sun and the moon come up and go down: 0 is the top, 1 the bottom. */
  horizon?: number;
  /** Who stands between the hills. */
  children?: ReactNode;
  className?: string;
};

const HOURS = [0, 5, 6.4, 8.5, 15.5, 17, 18.3, 19.3, 20.5, 24];
const COLORS = [
  '#1d2350',
  '#2b2f68',
  '#ffb593',
  '#a9d3ff',
  '#a9d3ff',
  '#ffe0ae',
  '#ff9d78',
  '#a263b8',
  '#2b2f68',
  '#1d2350',
];

/** From 0, where it comes up, to 1, where it goes down. Before and after, it is behind the hills. */
const sunAt = (hour: number) => clamp((hour - 6) / 13, -0.14, 1.14);
const moonAt = (hour: number) => clamp(hour >= 12 ? (hour - 19.2) / 10.6 : (hour + 4.8) / 10.6, -0.14, 1.14);

/** A sky of paper. The sun goes to the time that you give it, and everything has the light of that hour. */
export function PaperSky({ hour, mood = 'waits', horizon = 0.78, children, className }: PaperSkyProps) {
  const id = useId();
  const calm = useCalm();
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  const now = useMotionValue(hour);

  useEffect(() => {
    const move = animate(now, hour, calm ? { duration: 0 } : settle);
    return () => move.stop();
  }, [hour, calm, now]);

  const color = useTransform(now, HOURS, COLORS);
  const night = useTransform(now, [5, 7.5, 17, 20], [1, 0, 0, 1]);
  const across = (part: number) => w * (0.07 + part * 0.86);
  /* Below the horizon it is gone quickly, so that there are never two of them. */
  const high = (part: number) =>
    h * (horizon - Math.sin(Math.PI * part) * (horizon - 0.18) + Math.max(0, part - 1, -part) * 4);
  const sunX = useTransform(() => across(sunAt(now.get())));
  const sunY = useTransform(() => high(sunAt(now.get())));
  const moonX = useTransform(() => across(moonAt(now.get())));
  const moonY = useTransform(() => high(moonAt(now.get())));

  return (
    <div ref={box} className={cx('pkm-base pkm-sky', className)}>
      <div aria-hidden="true">
        <motion.i className="pkm-sky-air" style={{ backgroundColor: color }} />
        <motion.svg
          className="pkm-sky-stars"
          viewBox="0 0 400 300"
          preserveAspectRatio="xMidYMin slice"
          style={{ opacity: night }}
        >
          <path d="M38 60v.01M92 24v.01M150 82v.01M196 34v.01M262 66v.01M318 22v.01M362 92v.01M24 136v.01M232 124v.01M336 158v.01M108 150v.01" />
        </motion.svg>
        <motion.svg className="pkm-sky-orb" viewBox="0 0 80 80" style={{ x: moonX, y: moonY }}>
          <path d="M52 6A35 35 0 1 0 74 52A29 29 0 0 1 52 6Z" fill="#fff1cf" />
          <g style={{ '--_x': 0, '--_y': 0 } as object}>
            <Eyes
              mood="rests"
              size={0.62}
              at={[
                [20, 44],
                [40, 50],
              ]}
            />
          </g>
        </motion.svg>
        <motion.svg className="pkm-sky-orb" viewBox="0 0 80 80" style={{ x: sunX, y: sunY }}>
          <clipPath id={id}>
            <circle cx="40" cy="40" r="37" />
          </clipPath>
          <circle cx="40" cy="40" r="37" fill="#ffc83a" />
          <path d="M48 0L62 80H80V0Z" fill="#1b0f00" opacity=".1" clipPath={`url(#${id})`} />
          <g style={{ '--_x': 0.45, '--_y': 0.5 } as object}>
            <Eyes
              mood={mood}
              size={0.82}
              at={[
                [25, 34],
                [53, 34],
              ]}
              mouthAt={[39, 54]}
            />
          </g>
        </motion.svg>
        <svg className="pkm-sky-hill" viewBox="0 0 400 150" preserveAspectRatio="none">
          <path d="M0 64C70 14 150 10 220 46S350 66 400 28V150H0Z" fill="#0c7a54" />
        </svg>
        <motion.i className="pkm-sky-dark" style={{ opacity: night }} />
      </div>
      {children && <div className="pkm-sky-who">{children}</div>}
      <svg
        className="pkm-sky-hill"
        data-near
        viewBox="0 0 400 90"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 24C90 0 150 2 220 16S340 30 400 8V90H0Z" fill="#14a06a" />
        <path d="M248 20.500C310 30 350 30 400 8V90H286Z" fill="#1b0f00" opacity=".1" />
      </svg>
    </div>
  );
}
