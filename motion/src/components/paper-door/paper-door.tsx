import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './paper-door.css';

export type PaperDoorProps = {
  /** Who lives here. It is written on the plate. */
  name?: string;
  open?: boolean;
  /** The blind of the window is down: nobody looks. */
  blind?: boolean;
  /** A letter hangs out of the slot. */
  letter?: boolean;
  /** Count up, and the door rattles, and stays shut. */
  rattle?: number;
  color?: string;
  /** Who is at home. Their eyes belong a little over the middle of the door. */
  children?: ReactNode;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** A front door with a round window. A picture, so nothing is read out: say what happens beside it. */
export function PaperDoor({
  name = '',
  open = false,
  blind = false,
  letter = false,
  rattle = 0,
  color = '#3f6cf6',
  children,
  size = 280,
  className,
}: PaperDoorProps) {
  const calm = useCalm();
  const move = calm ? { duration: 0 } : settle;

  return (
    <div
      className={cx('pkm-base pkm-pdoor', className)}
      aria-hidden="true"
      data-open={open || undefined}
      style={{ '--_door': color, width: size } as CSSProperties}
    >
      <div className="pkm-pdoor-light" />
      <div className="pkm-pdoor-room">{children}</div>
      <motion.div
        className="pkm-pdoor-leaf"
        initial={false}
        animate={{ rotateY: open ? -112 : 0 }}
        transition={move}
      >
        <div data-rattle={rattle ? (rattle % 2 ? 'odd' : 'even') : undefined}>
          <div className="pkm-pdoor-blind">
            <motion.i initial={false} animate={{ y: blind ? '0%' : '-102%' }} transition={move} />
          </div>
          <svg viewBox="0 0 230 330">
            <path
              d="M12 0H218Q230 0 230 12V330H0V12Q0 0 12 0ZM115 116A58 58 0 1 0 115 232A58 58 0 1 0 115 116Z"
              fill="var(--_door)"
              fillRule="evenodd"
            />
            <path d="M150 0H218Q230 0 230 12V330H88L118 233A58 58 0 0 0 147 126Z" fill="rgb(10 10 60 / .1)" />
            <circle cx="115" cy="174" r="58" fill="none" stroke="#fffdf6" strokeWidth="7" />
            <rect x="65" y="266" width="100" height="13" rx="6.5" fill="#14122b" />
          </svg>
          <div className="pkm-pdoor-mail">
            <motion.svg
              viewBox="0 0 96 60"
              initial={false}
              animate={{ y: letter ? '-14%' : '-104%', rotate: letter ? -2.5 : 0 }}
              transition={move}
            >
              <rect width="96" height="60" rx="3" fill="#fffdf6" />
              <path d="M10 34H46M10 42H38" stroke="#c9bfa8" strokeWidth="3" strokeLinecap="round" />
              <rect x="72" y="26" width="16" height="20" rx="2" fill="#ff6a4d" />
              <circle cx="80" cy="35" r="4" fill="#ffc83a" />
            </motion.svg>
          </div>
          <svg className="pkm-pdoor-handle" viewBox="0 0 230 330">
            <circle cx="205" cy="250" r="7" fill="#ffc83a" />
            <path d="M205 250H176" stroke="#ffc83a" strokeWidth="9" strokeLinecap="round" />
          </svg>
          <p>
            <Fit text={name} />
          </p>
        </div>
        <i className="pkm-pdoor-back" />
      </motion.div>
      <div className="pkm-pdoor-mat" />
    </div>
  );
}
