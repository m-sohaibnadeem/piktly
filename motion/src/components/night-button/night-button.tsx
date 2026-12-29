import { cx, useValue } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import './night-button.css';

export type NightButtonProps = {
  /** Whether it is night. Without it, the button keeps that by itself. */
  night?: boolean;
  defaultNight?: boolean;
  onChange?: (night: boolean) => void;
  /** What it does, for everybody who can’t see it. */
  label?: string;
  size?: number;
  className?: string;
};

/** Day and night in one small button. The sun becomes the moon with the same line. */
export function NightButton({
  night,
  defaultNight = false,
  onChange,
  label = 'Dark mode',
  size = 20,
  className,
}: NightButtonProps) {
  const [dark, set] = useValue(night, defaultNight, onChange);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      className={cx('pkm-base pkm-nightb', className)}
      style={{ width: size * 2, height: size * 2 }}
      onClick={() => set(!dark)}
    >
      <Ink shape={dark ? 'moon' : 'sun'} size={size} />
    </button>
  );
}
