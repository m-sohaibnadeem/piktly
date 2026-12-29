import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { glide } from '../../foundation/springs';

/**
 * A calendar with one leaf for every day. The number on it is the day that is chosen. A later day is under
 * the leaf, which is turned over the top; for an earlier one a leaf comes back down.
 */
export function Leaf({ day, text, calm }: { day: number | null; text: string; calm: boolean }) {
  const [was, setWas] = useState({ day, later: true });
  if (was.day !== day) setWas({ day, later: day === null || was.day === null || day > was.day });

  return (
    <span className="pkm-leaf" data-day={day ?? undefined} aria-hidden="true">
      <svg viewBox="0 0 18 18">
        <path d="M5 2.4H13A2.7 2.7 0 0 1 15.7 5.1V12.9A2.7 2.7 0 0 1 13 15.6H5A2.7 2.7 0 0 1 2.3 12.9V5.1A2.7 2.7 0 0 1 5 2.4ZM2.6 5.6H15.4" />
        <path data-dot="" d="M9 10.6h.01" />
      </svg>
      <AnimatePresence initial={false} custom={was.later}>
        {day !== null && (
          <motion.b
            key={day}
            custom={was.later}
            variants={{
              over: (next: boolean) => (next ? { rotateX: 0, zIndex: 0 } : { rotateX: 105, zIndex: 1 }),
              here: { rotateX: 0, zIndex: 0 },
              off: (next: boolean) => (next ? { rotateX: 105, zIndex: 1 } : { rotateX: 0, zIndex: 0 }),
            }}
            initial="over"
            animate="here"
            exit="off"
            transition={calm ? { duration: 0 } : { ...glide, zIndex: { duration: 0 } }}
          >
            {text}
          </motion.b>
        )}
      </AnimatePresence>
    </span>
  );
}
