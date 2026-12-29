import { useRef, type InputHTMLAttributes } from 'react';
import { cx } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import './search-field.css';

export type SearchFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'size' | 'type'
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** What the cross says to those who can’t see it. */
  clear?: string;
  /** For a bar with other things in it. */
  small?: boolean;
};

/** A large field to look for something. Its glass becomes the cross that empties it. */
export function SearchField({
  label,
  value,
  onChange,
  clear = 'Empty the field',
  small,
  className,
  ...rest
}: SearchFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  const empty = () => {
    onChange('');
    field.current?.focus();
  };

  return (
    <div className={cx('pkm-base pkm-sfield', className)} data-small={small || undefined} role="search">
      <input
        placeholder={label}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        {...rest}
        ref={field}
        type="text"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          rest.onKeyDown?.(event);
          if (event.key === 'Escape' && value) empty();
        }}
      />
      <button
        type="button"
        className="pkm-tap"
        aria-label={value ? clear : label}
        tabIndex={value ? undefined : -1}
        onClick={empty}
      >
        <Ink shape={value ? 'cross' : 'search'} size={small ? 18 : 22} weight={small ? 1.6 : 1.8} />
      </button>
    </div>
  );
}
