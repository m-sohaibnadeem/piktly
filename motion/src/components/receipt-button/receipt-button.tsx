import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useChange, useSize } from '../../foundation/base';
import { Ink, type InkShape } from '../../foundation/ink';
import { snap } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './receipt-button.css';

export type ReceiptButtonProps = {
  /** What it does, and later what it did. */
  label: string;
  /** What is drawn in front of the words. `loop` while it works. */
  shape?: InkShape | null;
  strong?: boolean;
  /** It was pressed, and is no button any more: words, or good news. */
  over?: 'said' | 'good';
  /** It can’t be pressed. It stays where the keyboard is. */
  off?: boolean;
  type?: 'button' | 'submit';
  onPress?: () => void;
  className?: string;
};

/** A button that becomes what it did. It never leaves its place, so the keyboard does not lose it. */
export function ReceiptButton({
  label,
  shape = null,
  strong,
  over,
  off = !!over,
  type = 'button',
  onPress,
  className,
}: ReceiptButtonProps) {
  const calm = useCalm();
  const words = useRef<HTMLSpanElement>(null);
  const { w: wide } = useSize(words);
  /* It has its width from the beginning, and only another word makes it wider. */
  const [changed, setChanged] = useState(false);
  useChange(label, () => setChanged(true));

  return (
    <button
      type={type}
      className={cx('pkm-pill pkm-receipt', className)}
      data-strong={(strong && !over) || undefined}
      data-over={over}
      aria-disabled={off || undefined}
      onClick={(event) => {
        if (off) event.preventDefault();
        else onPress?.();
      }}
    >
      <motion.span
        className="pkm-receipt-tick"
        aria-hidden="true"
        initial={false}
        animate={{ width: shape ? 26 : 0, opacity: shape ? 1 : 0 }}
        transition={calm ? { duration: 0 } : snap}
      >
        <Ink shape={shape} size={18} weight={1.7} />
      </motion.span>
      <motion.span
        initial={false}
        animate={{ width: wide || 'auto' }}
        transition={calm || !changed ? { duration: 0 } : snap}
      >
        <span ref={words}>
          <span className="pkm-sr">{label}</span>
          <span aria-hidden="true">
            <Fit text={label} />
          </span>
        </span>
      </motion.span>
    </button>
  );
}
