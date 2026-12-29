import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useChange } from './base';
import { Thread, points } from './thread';
import { spring } from './springs';

/** Digits drawn for Piktly, each in one stroke on a 14 × 24 grid, so a price can redraw itself. */
export const DIGITS = [
  'M7 3C10.6 3 12.2 7 12.2 12S10.6 21 7 21S1.8 17 1.8 12S3.4 3 7 3Z',
  'M3.4 6.6L8.2 3V21',
  'M2.4 7.6C2.4 4.8 4.3 3 7 3S11.6 4.8 11.6 7.5C11.6 11.8 2.4 15.4 2.4 21H12',
  'M2.8 3H11.2L6.2 10.2C9.6 9.8 12 12.1 12 15.4C12 18.8 9.8 21 6.8 21C4.4 21 2.6 19.7 2 17.4',
  'M9.6 21V3L1.6 16.2H12.8',
  'M11.2 3H4L3 11.2C4 10.1 5.4 9.5 7 9.5C10.1 9.5 12.1 11.9 12.1 15.1C12.1 18.6 9.9 21 6.8 21C4.5 21 2.7 19.8 2 17.7',
  'M10.4 3C5.6 5.4 1.9 10 1.9 15.2C1.9 18.7 4 21 7 21S12.1 18.7 12.1 15.3S10 9.8 7 9.8S1.9 12 1.9 15.2',
  'M2 3H12L5.4 21',
  'M7 11.4C4.5 11.4 2.8 9.7 2.8 7.2S4.6 3 7 3S11.2 4.7 11.2 7.2S9.5 11.4 7 11.4C4 11.4 1.9 13.4 1.9 16.2S4 21 7 21S12.1 19 12.1 16.2S10 11.4 7 11.4',
  'M3.6 21C8.4 18.6 12.1 14 12.1 8.8C12.1 5.3 10 3 7 3S1.9 5.3 1.9 8.7S4 14.2 7 14.2S12.1 12 12.1 8.8',
];

const DOLLAR =
  'M11.6 6.8C10.9 4.8 9.3 3.7 7 3.7C4.3 3.7 2.5 5.2 2.5 7.5C2.5 12.9 11.7 11 11.7 16.4C11.7 18.8 9.8 20.3 7 20.3C4.4 20.3 2.6 19.1 2 16.9';

const EURO = 'M12.4 5.4C11.4 3.8 10 3 8.3 3C5.2 3 3.4 6.6 3.4 12S5.2 21 8.3 21C10 21 11.4 20.2 12.4 18.6';
const POUND = 'M11.8 6.4C11.4 4.2 10.2 3 8.4 3C6.2 3 4.8 4.6 4.8 7.2V15.4C4.8 18.2 3.8 20 2.2 21H12.2';

const SIGNS = {
  $: [DOLLAR, 'M7 1.4V3.7M7 20.3V22.6'],
  '€': [EURO, 'M1.2 9.8H9.6M1.2 14.2H8.8'],
  '£': [POUND, 'M1.8 12.2H9'],
} as const;

/** What stands between the digits: a comma, a dot, an apostrophe, or only room. */
const POINTS: Record<string, string> = {
  ':': 'M3 9.6h.01M3 17.4h.01',
  ',': 'M3.4 20.4L2.4 23.6',
  '.': 'M3 20.9V21',
  '’': 'M3.5 2.6L2.7 5.6',
};

const quick = spring(1500, 68); // the same pull as the digits
const CELL = 15.6;
const COMMA = 6;

export type FiguresProps = {
  value: number;
  /** Height of the digits' box in pixels. The digits fill three quarters of it. */
  size?: number;
  /** In pixels on screen. */
  weight?: number;
  dollar?: boolean;
  /** Drawn before the number, like the digits. */
  sign?: keyof typeof SIGNS;
  /** Digits after the point. */
  decimals?: number;
  /** Between thousands and before the decimals. `''` for nothing. */
  group?: string;
  point?: string;
  /** The value is under a finger right now: the digits flow after it instead of being redrawn. */
  live?: boolean;
  /** Draw it when it first appears. */
  enter?: boolean;
  className?: string;
};

/**
 * Numbers made of one line per digit. All digits that change set off together, so on the way it is a number
 * being bent, never a wrong number. A new digit splits off from the one beside it.
 */
export function Figures({
  value,
  size = 48,
  weight = 3.8,
  dollar,
  sign = dollar ? '$' : undefined,
  decimals = 0,
  group = ',',
  point = '.',
  live = false,
  enter = false,
  className,
}: FiguresProps) {
  useEffect(() => {
    const timer = setTimeout(() => DIGITS.forEach(points), 90);
    return () => clearTimeout(timer);
  }, []);

  const digits = [
    ...String(Math.round(Math.abs(value) * 10 ** decimals)).padStart(decimals + 1, '0'),
  ].reverse();

  const minus = value < 0 && digits.some((d) => d !== '0');
  const [before, setBefore] = useState<string | null>(null);
  useChange(digits.join(''), setBefore);

  const unit = size / 24;

  const gaps = (i: number) =>
    (decimals && i >= decimals ? 1 : 0) + (group ? Math.floor(Math.max(0, i - decimals) / 3) : 0);

  const at = (i: number) => (i * CELL + gaps(i) * COMMA) * unit;
  const end = at(digits.length - 1) + CELL * unit;
  const lead = (sign ? CELL * unit : 0) + (minus ? CELL * 0.86 * unit : 0);
  const one = { viewBox: '0 0 14 24', width: 14 * unit, height: size, stroke: weight / unit };
  const spot = { position: 'absolute', top: 0 } as const;
  const more = before !== null && digits.length !== before.length;

  return (
    <motion.span
      className={className}
      style={{ position: 'relative', display: 'inline-block', height: size, flex: 'none' }}
      initial={false}
      animate={{ width: end + lead - 1.6 * unit }}
      transition={quick}
      aria-hidden
    >
      <AnimatePresence initial={false}>
        {digits.map((digit, i) => (
          <motion.span
            key={i}
            style={{ ...spot, right: at(i) }}
            exit={{ x: CELL * unit * 0.7, opacity: [0.4, 0], transition: { duration: 0.09 } }}
          >
            <Thread
              {...one}
              style={{ display: 'block', overflow: 'visible' }}
              d={DIGITS[+digit]}
              time={0.5}
              delay={before !== null ? 0 : (digits.length - 1 - i) * 0.06}
              enter={enter && before === null}
              live={live || more}
              born={
                before && i >= before.length
                  ? { d: DIGITS[+before[before.length - 1]], dx: (at(i) - at(before.length - 1)) / unit }
                  : undefined
              }
            />
          </motion.span>
        ))}
        {digits.map((_, i) => {
          const mark =
            i > 0 && i === decimals ? point : group && i > decimals && (i - decimals) % 3 === 0 ? group : '';

          return (
            !!mark && (
              <motion.span
                key={'c' + i}
                style={{ ...spot, right: at(i) - COMMA * unit }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.06 } }}
                transition={{ duration: 0.12, delay: 0.06 }}
              >
                <svg
                  {...one}
                  width={COMMA * unit}
                  viewBox="0 0 6 24"
                  style={{ display: 'block', overflow: 'visible' }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={one.stroke}
                  strokeLinecap="round"
                >
                  <path d={POINTS[mark] ?? ''} />
                </svg>
              </motion.span>
            )
          );
        })}
        {minus && (
          <motion.span
            key="minus"
            style={{ ...spot, right: 0 }}
            initial={{ opacity: 0, x: -end - (sign ? CELL * unit : 0) + 6 * unit }}
            animate={{ opacity: 1, x: -end - (sign ? CELL * unit : 0) }}
            exit={{ opacity: 0, transition: { duration: 0.09 } }}
            transition={quick}
          >
            <svg
              {...one}
              style={{ display: 'block' }}
              fill="none"
              stroke="currentColor"
              strokeWidth={one.stroke}
              strokeLinecap="round"
            >
              <path d="M3 12.6H11.4" />
            </svg>
          </motion.span>
        )}
      </AnimatePresence>
      {sign && (
        <motion.span style={{ ...spot, right: 0 }} initial={false} animate={{ x: -end }} transition={quick}>
          <svg
            viewBox={one.viewBox}
            width={one.width}
            height={size}
            style={{ display: 'block' }}
            fill="none"
            stroke="currentColor"
            strokeWidth={one.stroke}
            strokeLinecap="round"
          >
            <path d={SIGNS[sign][0]} />
            <path d={SIGNS[sign][1]} />
          </svg>
        </motion.span>
      )}
    </motion.span>
  );
}
