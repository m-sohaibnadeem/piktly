import { useEffect, useRef, useState, type InputHTMLAttributes, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { TextField } from '../text-field/text-field';
import './secret-field.css';

const WORDS = { show: 'Show the password', hide: 'Hide the password', caps: 'Caps Lock is on' };

export type SecretFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'size' | 'type'
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** What is wrong with it. */
  wrong?: string | null;
  /** What it should be like. */
  hint?: string;
  words?: Partial<typeof WORDS>;
  ref?: Ref<HTMLInputElement>;
};

/** A field for a password. The eye shows it, and it is hidden again before it is sent. */
export function SecretField({ hint, words, className, onKeyDown, onBlur, ...rest }: SecretFieldProps) {
  const labels = { ...WORDS, ...words };
  const [seen, setSeen] = useState(false);
  const [caps, setCaps] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  /* So the browser does not keep it as ordinary text. */
  useEffect(() => {
    const form = box.current?.closest('form');
    const hide = () => setSeen(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);

  return (
    <div ref={box} className={cx('pkm-base pkm-secret', className)}>
      <TextField
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        {...rest}
        type={seen ? 'text' : 'password'}
        hint={caps ? labels.caps : hint}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          setCaps(event.getModifierState('CapsLock'));
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setCaps(false);
        }}
      />
      <button
        type="button"
        className="pkm-tap"
        aria-label={seen ? labels.hide : labels.show}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => setSeen(!seen)}
      >
        <Ink shape={seen ? 'eye' : 'shut'} size={20} weight={1.6} time={0.34} />
      </button>
    </div>
  );
}
