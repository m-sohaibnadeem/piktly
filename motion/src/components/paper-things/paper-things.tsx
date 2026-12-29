import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './paper-things.css';

/* All of them are drawn around 0 0 and about 60 wide, for the hand of a PaperFriend, or for a drawing of your own. */

/** A slip of paper with a torn edge, and a few letters on it: a price, a number, a name. */
export function PaperSlip({ text, tone = '#fffdf8' }: { text: string; tone?: string }) {
  return (
    <g className="pkm-thing">
      <path d="M-19 -29H19V27L12.7 22L6.3 27L0 22L-6.3 27L-12.7 22L-19 27Z" fill={tone} />
      <path
        d="M-12 -19H2M-12 -12H8"
        stroke="#1b1712"
        strokeOpacity=".28"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <text y="10" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** A page of a calendar. */
export function PaperCalendar({ color = '#ff6a4d', dots = '#3f6cf6' }: { color?: string; dots?: string }) {
  return (
    <g className="pkm-thing">
      <rect x="-26" y="-27" width="52" height="52" rx="7" fill="#fffdf8" />
      <path d="M-26 -13V-20A7 7 0 0 1 -19 -27H19A7 7 0 0 1 26 -20V-13Z" fill={color} />
      <path d="M-13 -32V-23M13 -32V-23" stroke="#1b1712" strokeWidth="4" strokeLinecap="round" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x={-19 + (i % 4) * 10}
          y={-7 + Math.floor(i / 4) * 10}
          width="7"
          height="7"
          rx="2"
          fill={dots}
        />
      ))}
    </g>
  );
}

/** A pencil with an eraser. */
export function PaperPencil({ color = '#3f6cf6', end = '#ff6a4d' }: { color?: string; end?: string }) {
  return (
    <g className="pkm-thing" transform="rotate(16)">
      <path d="M-9 -24H9V24L0 42L-9 24Z" fill="#ffe3bd" />
      <path d="M-9 -24H9V24L4.500 20L0 24L-4.500 20L-9 24Z" fill={color} />
      <path d="M-3 -24H3V22L0 24L-3 22Z" fill="#fff" opacity=".28" />
      <path d="M-9 -32A5 5 0 0 1 -4 -37H4A5 5 0 0 1 9 -32V-26H-9Z" fill={end} />
      <path d="M-9 -28H9V-22H-9Z" fill="#dfe3e6" />
      <path d="M-3 36L0 42L3 36Z" fill="#1b1712" />
    </g>
  );
}

export type PaperThingProps = {
  /** One of the things above, or one of your own. */
  children: ReactNode;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** Any of them by itself, not in a hand. A picture, so nothing is read out. */
export function PaperThing({ children, size = 64, className }: PaperThingProps) {
  return (
    <svg
      viewBox="-34 -44 68 90"
      aria-hidden="true"
      className={cx('pkm-thing-own', className)}
      style={{ width: size }}
    >
      {children}
    </svg>
  );
}
