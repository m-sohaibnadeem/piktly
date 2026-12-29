import { useId } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useValue } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { Eyes } from '../paper-eyes/paper-eyes';
import './day-switch.css';

export type DaySwitchProps = {
  /** Whether it is night. Without it, the switch keeps that by itself. */
  night?: boolean;
  defaultNight?: boolean;
  onChange?: (night: boolean) => void;
  /** What it does, for everybody who can’t see it. */
  label?: string;
  /** How wide it is, in pixels. */
  size?: number;
  className?: string;
};

/** Day and night. The sun goes across and is the moon when it gets there, and falls asleep. */
export function DaySwitch({
  night,
  defaultNight = false,
  onChange,
  label = 'Dark mode',
  size = 88,
  className,
}: DaySwitchProps) {
  const id = useId();
  const calm = useCalm();
  const [dark, set] = useValue(night, defaultNight, onChange);
  const move = calm ? { duration: 0 } : settle;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      className={cx('pkm-base pkm-day', className)}
      onClick={() => set(!dark)}
    >
      <svg viewBox="0 0 88 46" width={size} aria-hidden="true">
        <clipPath id={id}>
          <circle cx="23" cy="23" r="17.5" />
        </clipPath>
        <motion.path
          className="pkm-day-stars"
          d="M20 14V14.010M33 30V30.010M45 15V15.010"
          initial={false}
          animate={{ x: dark ? 0 : 30, opacity: dark ? 1 : 0 }}
          transition={move}
        />
        <motion.g
          initial={false}
          animate={{ x: dark ? 42 : 0 }}
          transition={move}
          style={{ '--_x': 0, '--_y': 0.2 } as object}
        >
          <g clipPath={`url(#${id})`}>
            <circle cx="23" cy="23" r="17.5" className="pkm-day-sun" />
            <path d="M27 0L35 46H46V0Z" className="pkm-day-shade" />
            <Eyes
              mood={dark ? 'rests' : 'waits'}
              size={0.46}
              at={[
                [15, 24],
                [28, 24],
              ]}
            />
            <motion.circle
              className="pkm-day-bite"
              r="13.500"
              initial={false}
              animate={{ cx: dark ? 34 : 54, cy: dark ? 11 : -8 }}
              transition={move}
            />
          </g>
        </motion.g>
      </svg>
    </button>
  );
}
