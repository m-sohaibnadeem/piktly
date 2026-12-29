import { useRef, useState } from 'react';
import { StringSlider as Slide } from '../../foundation/string-slider';
import { FlowingNumber } from '../flowing-number/flowing-number';
import './string-slider.css';

export type StringSliderProps = {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  /** On every step while it is dragged. */
  onChange?: (value: number) => void;
  /** Once, when it is let go. Save here. */
  onCommit?: (value: number) => void;
  sign?: '$' | '€' | '£';
  /** Written after the number, like "%" or " people". */
  unit?: string;
  locale?: string;
  /** Say the value in words for people who can't see it, or when a number is not enough. */
  describe?: (value: number) => string;
  /** Mark every step. For ten steps or fewer. */
  stops?: boolean;
  /** Leave out the label and the number above it. */
  bare?: boolean;
  name?: string;
  disabled?: boolean;
  className?: string;
};

/** A bead on a string. The string bends when you pull, and rings when you let go. */
export function StringSlider({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onChange,
  onCommit,
  sign,
  unit = '',
  locale = 'en-US',
  describe,
  stops,
  bare,
  name,
  disabled,
  className,
}: StringSliderProps) {
  const [own, setOwn] = useState(defaultValue ?? min);
  const now = Math.max(min, Math.min(max, value ?? own));
  const [live, setLive] = useState(false);
  const last = useRef(now);
  const dirty = useRef(false);
  const decimals = Math.min(6, (String(step).split('.')[1] ?? '').length);

  const text =
    describe?.(now) ??
    `${sign ?? ''}${new Intl.NumberFormat(locale, { minimumFractionDigits: decimals }).format(now)}${unit}`;

  const set = (amount: number, held: boolean) => {
    last.current = amount;
    setOwn(amount);
    setLive(held);
    onChange?.(amount);

    if (held) dirty.current = true;
    else onCommit?.(amount);
  };

  const drop = () => {
    setLive(false);

    if (dirty.current) {
      dirty.current = false;
      onCommit?.(last.current);
    }
  };

  return (
    <div
      className={'pkm-slider' + (className ? ' ' + className : '')}
      data-off={disabled || undefined}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {!bare && (
        <div className="pkm-slider-head" aria-hidden="true">
          <span>{label}</span>
          <FlowingNumber value={now} size={17} weight={1.65} {...{ sign, unit, locale, decimals, live }} />
        </div>
      )}
      <Slide {...{ min, max, step, label, text, stops, disabled }} value={now} onChange={set} />
      {name && <input type="hidden" name={name} value={now} disabled={disabled} />}
    </div>
  );
}
