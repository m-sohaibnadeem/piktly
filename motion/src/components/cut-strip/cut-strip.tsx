import { useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useSeen } from '../../foundation/base';
import { glide, settle } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import './cut-strip.css';

export type CutStripValue = {
  /** How much it is. Only used for how long the paper is. */
  value: number;
  /** The same in words: "9 hours". */
  text: string;
};

export type CutStripProps = {
  /** What was counted. */
  label: string;
  before: CutStripValue;
  now: CutStripValue;
  /** Written on the piece that was cut off, or put on: "4 hours for bikes". */
  piece: string;
  /** Into how many parts the longer one is ruled, such as one for each hour. */
  rule?: number;
  color?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = { before: 'Before', now: 'Now' };

/**
 * One number before and now, as a strip of paper. It is as long as it was, and then the rest is cut off. Hold on to it, and the pieces
 * go together again.
 */
export function CutStrip({
  label,
  before,
  now,
  piece,
  rule = 1,
  color = '#ffc83a',
  words,
  className,
}: CutStripProps) {
  const labels = { ...WORDS, ...words };
  const calm = useCalm();
  const box = useRef<HTMLButtonElement>(null);
  const seen = useSeen(box, 0.9);
  const [held, setHeld] = useState(false);
  const [over, setOver] = useState(false);
  const old = !seen || held || over;
  const grown = now.value > before.value;
  const most = Math.max(before.value, now.value) || 1;
  const kept = Math.min(before.value, now.value) / most;
  const how = calm ? { duration: 0 } : old ? glide : settle;

  return (
    <button
      ref={box}
      type="button"
      className={cx('pkm-base pkm-cutstrip', className)}
      style={
        {
          '--_paper': color,
          '--_part': kept,
          '--_least': kept ? '14px' : '9px',
          '--_rule': rule,
        } as CSSProperties
      }
      aria-pressed={held}
      aria-label={`${label}. ${labels.before}: ${before.text}. ${labels.now}: ${now.text}. ${piece}`}
      onClick={() => {
        setHeld(!held);
        setOver(false);
      }}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(true)}
      onPointerLeave={() => setOver(false)}
    >
      <span className="pkm-cutstrip-say" aria-hidden="true">
        <span>{label}</span>
        <span className="pkm-cutstrip-when">
          <Written text={old ? labels.before : labels.now} />
        </span>
        <b>
          <Written text={old ? before.text : now.text} />
        </b>
      </span>
      <span className="pkm-cutstrip-strip" data-grown={grown || undefined} aria-hidden="true">
        <i />
        <motion.span
          initial={false}
          animate={
            grown
              ? { x: old ? 26 : 0, y: old ? 14 : 0, rotate: old ? 3 : 0, opacity: old ? 0 : 1 }
              : { x: old ? 0 : 9, y: old ? 0 : 15, rotate: old ? 0 : 1.6, opacity: 1 }
          }
          transition={how}
        >
          <motion.span
            initial={false}
            animate={{ opacity: old ? 0 : 1 }}
            transition={calm ? how : { duration: 0.2 }}
          >
            {piece}
          </motion.span>
        </motion.span>
      </span>
    </button>
  );
}
