import { useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cx, useSize } from './base';
import { glide } from './springs';

/**
 * A box that is always as tall as what is in it, or folded up. What is folded can't be reached, but stays in
 * the page for search.
 */
export function Fold({
  open = true,
  children,
  className,
  id,
}: {
  open?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const { h } = useSize(inner);
  const calm = !!useReducedMotion();
  const [measured, setMeasured] = useState(false);
  if (h && !measured) setMeasured(true);
  const first = !measured && h === 0;

  return (
    <motion.div
      id={id}
      className={cx('pkm-fold', className)}
      initial={false}
      animate={{ height: open ? h || 'auto' : 0, opacity: open ? 1 : 0 }}
      transition={calm || first ? { duration: 0 } : { ...glide, opacity: { duration: open ? 0.22 : 0.12 } }}
      inert={!open}
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}
