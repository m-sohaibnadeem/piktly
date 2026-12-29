import { Figures } from '../../foundation/numeral';
import './flowing-number.css';

export type FlowingNumberProps = {
  value: number;
  /**
   * Height of the box in pixels. The digits fill three quarters of it, so they match text of about this
   * size.
   */
  size?: number;
  /** Thickness of the line in pixels. Follows the size if you leave it out. */
  weight?: number;
  /** Drawn before the number, in the same line as the digits. */
  sign?: '$' | '€' | '£';
  decimals?: number;
  /** Written after it, like "%" or " kg". */
  unit?: string;
  /** Decides between 1,234.5 and 1.234,5 and 1 234,5. Set it, so that server and browser agree. */
  locale?: string;
  /** The value is under a finger right now: the digits flow after it instead of being redrawn. */
  live?: boolean;
  /** Draw it when it first appears. */
  enter?: boolean;
  className?: string;
};

const marks = new Map<string, { group: string; point: string }>();

const marksOf = (locale: string) => {
  let item = marks.get(locale);

  if (!item) {
    const parts = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).formatToParts(1234567.8);

    const part = (text: string) =>
      parts.find((numberFormatPart) => numberFormatPart.type === text)?.value ?? '';

    const value = part('group');

    item = {
      group: value === "'" || value === '’' ? '’' : /\s/.test(value) ? ' ' : value,
      point: part('decimal') || '.',
    };

    marks.set(locale, item);
  }

  return item;
};

/** A number made of one line per digit. When it changes, every digit is pulled into the next one. */
export function FlowingNumber({
  value,
  size = 48,
  weight = Math.max(1.2, size * 0.062 + 0.6),
  sign,
  decimals = 0,
  unit,
  locale = 'en-US',
  live,
  enter,
  className,
}: FlowingNumberProps) {
  const { group, point } = marksOf(locale);
  const good = Number.isFinite(value) ? value : 0;

  return (
    <span
      className={'pkm-number' + (className ? ' ' + className : '')}
      style={{ '--_n': `${size}px` } as object}
    >
      <span className="pkm-number-read">
        {good < 0 ? '−' : ''}
        {sign}
        {new Intl.NumberFormat(locale, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(Math.abs(good))}
        {unit}
      </span>
      <Figures {...{ size, weight, sign, decimals, group, point, live, enter }} value={good} />
      {unit && (
        <span className="pkm-number-unit" aria-hidden="true">
          {unit}
        </span>
      )}
    </span>
  );
}
