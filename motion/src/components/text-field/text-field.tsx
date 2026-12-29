import { useId, type InputHTMLAttributes, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Written } from '../../foundation/written';
import './text-field.css';

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'size'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** What is wrong with it. It is said under the field. */
  wrong?: string | null;
  /** What helps to write it. It stands where the mistake would be. */
  hint?: string;
  ref?: Ref<HTMLInputElement>;
};

/** One line to write in. What it is for stands in it, and steps up when you begin to write. */
export function TextField({
  label,
  value,
  onChange,
  wrong,
  hint,
  className,
  id: given,
  ...rest
}: TextFieldProps) {
  const own = useId();
  const id = given ?? own;
  const says = wrong || hint;

  return (
    <div
      className={cx('pkm-base pkm-field', className)}
      data-full={value ? '' : undefined}
      data-wrong={wrong ? '' : undefined}
    >
      <div>
        <input
          {...rest}
          id={id}
          value={value}
          placeholder=" "
          aria-invalid={!!wrong}
          aria-describedby={says ? id + 'w' : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      <Fold open={!!says}>
        <p id={id + 'w'} role={wrong ? 'alert' : undefined}>
          <span className="pkm-sr">{says}</span>
          <Written text={says ?? ''} />
        </p>
      </Fold>
    </div>
  );
}
