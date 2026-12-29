import { useId } from 'react';
import { cx } from '../../foundation/base';

/** Where the chocolate goes, from the middle of a biscuit that is 100 wide. The seventh has to share. */
export const SPOTS = [
  { x: -20, y: -14, turn: 20 },
  { x: 8, y: 22, turn: -35 },
  { x: -26, y: 18, turn: 70 },
  { x: 6, y: -4, turn: 10 },
  { x: 26, y: 8, turn: -15 },
  { x: -4, y: -31, turn: 50 },
];

/** One piece of chocolate, about its middle. */
export const CHIP = 'M-7 1.5C-7.5-4-3-7.2 1.5-6.6C6-6 8-2 6.8 2.4C5.8 6.4 1 7.4-2.4 6C-5 5-6.8 3.6-7 1.5Z';

const DOUGH =
  'M50 5C62 3.6 73 8.2 81.5 16C90 24.4 95.4 36 95 49C95.2 62 90.6 73.6 82 82.4C73.4 91 62 95.6 49.4 95C37 95.2 25.4 90.4 17.2 81.6C8.8 73 4.4 62 5 50C4.6 37.4 9.4 26 18 17.2C26.6 8.8 38 4.8 50 5Z';

const BITES = [
  { x: 88, y: 13, r: 15 },
  { x: 71, y: 6, r: 12 },
  { x: 97, y: 31, r: 12 },
];

/** A biscuit. What has been chosen is in it as chocolate, and when somebody has made up their mind, a piece is missing. */
export function Biscuit({
  chips,
  bitten,
  className,
}: {
  /** Which spots have chocolate. */
  chips: number[];
  bitten: boolean;
  className?: string;
}) {
  const id = useId();

  return (
    <svg
      className={cx('pkm-biscuit', className)}
      viewBox="0 0 100 100"
      data-bitten={bitten || undefined}
      aria-hidden="true"
    >
      <mask id={id}>
        <rect width="100" height="100" fill="#fff" />
        {BITES.map(({ x, y, r }, i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            style={{ transformOrigin: `${x}px ${y}px`, transitionDelay: `${i * 45}ms` }}
          />
        ))}
      </mask>
      <g mask={`url(#${id})`}>
        <path className="pkm-biscuit-dough" d={DOUGH} />
        <path
          className="pkm-biscuit-crumb"
          d="M30 60h.1M44 40h.1M62 34h.1M70 68h.1M54 84h.1M22 44h.1M38 74h.1M80 44h.1M36 22h.1"
        />
        {SPOTS.map(({ x, y, turn }, i) => (
          <g key={i} transform={`translate(${50 + x} ${50 + y}) rotate(${turn})`}>
            <path className="pkm-biscuit-chip" d={CHIP} data-on={chips.includes(i) || undefined} />
          </g>
        ))}
      </g>
      {/* The edge goes around the bite as well. */}
      <g className="pkm-biscuit-crumbs">
        <circle cx="80" cy="20" r="2" />
        <circle cx="87" cy="28" r="1.5" />
        <circle cx="73" cy="17" r="1.3" />
      </g>
    </svg>
  );
}
