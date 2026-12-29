import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from 'react';
import { useReducedMotion } from 'motion/react';
import { cx, useValue } from '../../foundation/base';
import { Cord, type CordHandle } from '../../foundation/cord';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { Thread } from '../../foundation/thread';
import { Fit } from '../../foundation/written';
import { strengthOf } from './strength';
import './password.css';

const WORDS = {
  show: 'Show password',
  hide: 'Hide password',
  caps: 'Caps lock is on',
  levels: ['', 'Easy to guess', 'Could be stronger', 'Good', 'Strong'],
};

export type PasswordRule = { text: string; test: (value: string) => boolean };

export type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'size'
> & {
  value?: string;
  onChange?: (value: string) => void;
  label?: string;
  /** For a new one: shows how strong it is, and the rules. */
  fresh?: boolean;
  rules?: PasswordRule[];
  error?: string;
  words?: Partial<typeof WORDS>;
};

export { strengthOf };

/**
 * The line under it is a rope. It hangs loose while the password is weak, and is pulled tight as it gets
 * strong.
 */
export function PasswordField({
  value,
  onChange,
  label = 'Password',
  fresh,
  rules = [],
  error,
  words,
  className,
  id: given,
  disabled,
  ...rest
}: PasswordFieldProps) {
  const labels = { ...WORDS, ...words };
  const own = useId();
  const id = given ?? own;
  const calm = !!useReducedMotion();
  const [current, set] = useValue(value, '', onChange);
  const [seen, setSeen] = useState(false);
  const [sweep, setSweep] = useState(false);
  const [caps, setCaps] = useState(false);
  const [met, setMet] = useState(false);
  const cord = useRef<CordHandle>(null);
  const field = useRef<HTMLInputElement>(null);
  const level = fresh ? strengthOf(current) : 0;

  useEffect(() => {
    cord.current?.sag(!current || !fresh ? 0 : [0, 9, 5, 2, 0][level]);
  }, [level, current, fresh]);

  const flip = () => {
    const input = field.current!;
    const a = input.selectionStart;
    const b = input.selectionEnd;
    setSeen(!seen);

    if (!calm && current) {
      setSweep(true);
    }

    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(a, b);
    });
  };

  useEffect(() => {
    if (!sweep) return;
    const timer = setTimeout(() => setSweep(false), 380);
    return () => clearTimeout(timer);
  }, [sweep, seen]);

  /* A password that is shown is hidden again when it is sent, so that the browser doesn't keep it as
     ordinary text. */
  useEffect(() => {
    const form = field.current?.form;
    const hide = () => setSeen(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);

  const says = error || (fresh && current ? labels.levels[level] : '');
  const list = fresh ? rules : [];
  const open = !!says || caps;

  return (
    <div
      className={cx('pkm-base pkm-key', className)}
      data-level={fresh && current ? level : undefined}
      data-bad={!!error || undefined}
      data-off={disabled || undefined}
    >
      <label htmlFor={id}>{label}</label>
      <div className="pkm-key-box pkm-plane">
        <div className="pkm-key-line" data-sweep={sweep ? (seen ? 'show' : 'hide') : undefined}>
          <input
            autoComplete={fresh ? 'new-password' : 'current-password'}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            {...rest}
            ref={field}
            id={id}
            type={seen ? 'text' : 'password'}
            disabled={disabled}
            value={current}
            aria-invalid={!!error || undefined}
            aria-describedby={cx(own + 's', list.length > 0 && own + 'r', rest['aria-describedby'])}
            onChange={(event) => {
              const more = event.target.value.length > current.length;
              set(event.target.value);
              cord.current?.pluck(Math.min(0.9, 0.06 + event.target.value.length * 0.032), more ? 150 : -90);
              if (event.target.value) setMet(true);
            }}
            onKeyDown={(event) => {
              rest.onKeyDown?.(event);
              setCaps(event.getModifierState('CapsLock'));
            }}
            onKeyUp={(event) => setCaps(event.getModifierState('CapsLock'))}
            onBlur={(event) => {
              rest.onBlur?.(event);
              setCaps(false);
            }}
          />
          {sweep && (
            <input
              className="pkm-key-ghost"
              type={seen ? 'password' : 'text'}
              value={current}
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
            />
          )}
          <button
            type="button"
            className="pkm-tap"
            aria-label={seen ? labels.hide : labels.show}
            aria-pressed={seen}
            aria-controls={id}
            disabled={disabled}
            onPointerDown={(event) => event.preventDefault()}
            onClick={flip}
          >
            <Ink shape={seen ? 'eye' : 'shut'} size={20} weight={1.6} time={0.34} />
          </button>
        </div>
        <div className="pkm-key-cord">
          <Cord ref={cord} />
        </div>
        <Fold open={open || (list.length > 0 && met)}>
          <div className="pkm-key-foot">
            {(says || caps) && (
              <span className="pkm-key-say" aria-hidden="true">
                <Fit text={error || (caps ? labels.caps : says)} />
              </span>
            )}
            {list.length > 0 && (
              <ul id={own + 'r'}>
                {list.map((passwordRule) => {
                  const yes = passwordRule.test(current);

                  return (
                    <li key={passwordRule.text} data-yes={yes || undefined}>
                      <Thread
                        d={yes ? 'M4.75 12.75L9.75 17.75L19.25 6.75' : 'M7 12H17'}
                        width={18}
                        height={18}
                        stroke={2.1}
                        time={0.36}
                      />
                      <span>{passwordRule.text}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Fold>
      </div>
      <span className="pkm-sr" id={own + 's'} role="status">
        {error || (caps ? labels.caps : says)}
      </span>
    </div>
  );
}
