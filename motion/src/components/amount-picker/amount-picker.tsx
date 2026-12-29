import { useId } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useValue } from '../../foundation/base';
import { glide } from '../../foundation/springs';
import './amount-picker.css';

export type AmountPickerProps = {
  /** The question. */
  label: string;
  amounts: number[];
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  locale?: string;
  className?: string;
};

/** A few amounts side by side. One surface goes to the one that you choose. */
export function AmountPicker({
  label,
  amounts,
  value,
  defaultValue = amounts[0],
  onChange,
  locale = 'en-US',
  className,
}: AmountPickerProps) {
  const id = useId();
  const calm = useCalm();
  const [now, set] = useValue(value, defaultValue, onChange);

  return (
    <fieldset className={cx('pkm-base pkm-apick', className)}>
      <legend>{label}</legend>
      <div>
        {amounts.map((one) => (
          <label key={one}>
            <input type="radio" name={id} checked={one === now} onChange={() => set(one)} />
            {one === now && (
              <motion.i
                layoutId={id + 'n'}
                initial={false}
                transition={calm ? { duration: 0 } : glide}
                aria-hidden="true"
              />
            )}
            <span>{one.toLocaleString(locale)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
