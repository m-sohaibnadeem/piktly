import type { PointerEvent, ReactNode } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { clamp, cx, useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import './paper-tag.css';

export type PaperTagProps = {
  /** Whose it is. */
  title: ReactNode;
  /** What there is to know about them, in a few words each. */
  items: { label: string; text: ReactNode }[];
  className?: string;
};

/** A label on a string, with a few facts on it. Brush against it, and it swings. */
export function PaperTag({ title, items, className }: PaperTagProps) {
  const calm = useCalm();
  const rotate = useMotionValue(calm ? 0 : -1.5);

  const push = (event: PointerEvent) => {
    if (calm || event.pointerType !== 'mouse') return;
    animate(rotate, -1.5, { ...settle, damping: 6, velocity: clamp(event.movementX * -9, -110, 110) });
  };

  return (
    <motion.div
      className={cx('pkm-base pkm-ptag', className)}
      style={{ rotate }}
      onPointerEnter={push}
      onPointerLeave={push}
    >
      <div>
        <p>{title}</p>
        <dl>
          {items.map((one) => (
            <div key={one.label}>
              <dt>{one.label}</dt>
              <dd>{one.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </motion.div>
  );
}
