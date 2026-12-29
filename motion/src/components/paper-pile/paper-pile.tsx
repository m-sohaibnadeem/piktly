import { useMemo } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import './paper-pile.css';

const W = 100;
const D = 27;
const THICK = 2.6;

/** Paper is never quite straight. The same pile is always the same. */
const off = (index: number, seed: number) => {
  const n = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return (n - Math.floor(n) - 0.5) * 3.4;
};

/** One sheet for each conversation. `from` is how many are under it. */
const pile = (count: number, from: number, seed: number) => {
  let left = '';
  let right = '';
  for (let i = 0; i < count; i++) {
    const x = off(i + from, seed);
    const y = -(i + from) * THICK;
    left += `M${x} ${y}L${W / 2 + x} ${y + D}V${y + D - THICK + 0.5}L${x} ${y - THICK + 0.5}Z`;
    right += `M${W + x} ${y}L${W / 2 + x} ${y + D}V${y + D - THICK + 0.5}L${W + x} ${y - THICK + 0.5}Z`;
  }
  const x = off(count + from - 1, seed);
  /* Something solid behind the sheets, so that nothing shines through between them. */
  const top = -(count + from) * THICK;
  const solid = `M2 ${-from * THICK}L${W / 2} ${D - from * THICK - 1}L${W - 2} ${-from * THICK}V${top}H2Z`;
  return { left, right, solid, x, y: top };
};

export type PaperPileProps = {
  /** One sheet for each of them. */
  count: number;
  /** So many more on top, in the other colour. */
  marked?: number;
  /** Lifts the marked ones off. */
  lifted?: boolean;
  /** For how many sheets there is room. Give piles that stand beside each other the same. */
  room?: number;
  /** Another number, another pile: no two of them lie the same. */
  seed?: number;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** As many sheets of paper as there are of something: a number that you can see. A picture, so say the number in words too. */
export function PaperPile({
  count,
  marked = 0,
  lifted = false,
  room = count + marked,
  seed = 0,
  size = 120,
  className,
}: PaperPileProps) {
  const calm = useCalm();
  const under = useMemo(() => pile(count, 0, seed), [count, seed]);
  const above = useMemo(() => pile(marked, count, seed), [marked, count, seed]);
  const tall = room * THICK + D * 2 + 44;

  return (
    <svg
      viewBox={`-4 ${-tall + D} 108 ${tall + 6}`}
      aria-hidden="true"
      className={cx('pkm-pile', className)}
      style={{ width: size }}
    >
      <path d={`M50 ${D + 5}L106 0L112 6L56 ${D + 7}Z`} className="pkm-pile-shadow" />
      {count > 0 && <Sheets {...under} />}
      {marked > 0 && (
        <motion.g
          data-marked
          initial={false}
          animate={{ y: lifted ? -34 : 0 }}
          transition={calm ? { duration: 0 } : settle}
        >
          <Sheets {...above} written />
        </motion.g>
      )}
    </svg>
  );
}

type SheetsProps = ReturnType<typeof pile> & { written?: boolean };

function Sheets({ left, right, solid, x, y, written }: SheetsProps) {
  return (
    <>
      <path d={solid} data-side="solid" />
      <path d={left} data-side="left" />
      <path d={right} data-side="right" />
      <g transform={`translate(${x} ${y})`}>
        <path d={`M0 0L${W / 2} ${-D}L${W} 0L${W / 2} ${D}Z`} data-side="top" />
        {written && (
          <path d="M31 -6L57 -20M39 -2L73 -20.4M47 2.4L81 -16M55 6.8L75 -4" className="pkm-pile-lines" />
        )}
      </g>
    </>
  );
}
