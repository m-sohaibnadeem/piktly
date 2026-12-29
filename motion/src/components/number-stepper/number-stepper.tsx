import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { clamp, cx, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Figures } from '../../foundation/numeral';
import { snap } from '../../foundation/springs';
import { Thread } from '../../foundation/thread';
import './number-stepper.css';

const PLUS = 'M12 5.5V18.5V12H5.5H18.5';
const MINUS = 'M5.5 12H18.5';
const FLAT = 'M10.5 12H13.5';
const WORDS = { less: 'Less', more: 'More' };

export type NumberStepperProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** With shift, or Page up. */
  large?: number;
  decimals?: number;
  label: string;
  hideLabel?: boolean;
  /** Stands after the number: "guests". */
  unit?: string | ((value: number) => string);
  /** Drawn before the number. */
  sign?: '$' | '€' | '£';
  /** For a row with small text. */
  small?: boolean;
  disabled?: boolean;
  name?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * The number hangs between two buttons. Press, hold to go faster, pull it sideways, or type. At the end, the
 * line of the button lies down.
 */
export function NumberStepper({
  value,
  defaultValue = 0,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  large = step * 10,
  decimals = 0,
  label,
  hideLabel,
  unit,
  sign,
  small,
  disabled,
  name,
  words,
  className,
}: NumberStepperProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [current, set] = useValue(value, defaultValue, onChange);
  const now = useRef(current);

  useIsoLayoutEffect(() => {
    now.current = current;
  });

  const x = useMotionValue(0);
  const [typing, setTyping] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const hold = useRef(0);
  const pull = useRef<{ id: number; x: number; from: number; moved: boolean } | null>(null);

  const fix = useCallback(
    (count: number) =>
      +clamp(Math.round((count - min) / step) * step + min, min, max).toFixed(Math.max(decimals, 6)),
    [min, max, step, decimals],
  );

  const bump = (d: number) => {
    if (!calm) animate(x, [null, d * 6, 0] as never, { duration: 0.34, ease: 'easeOut' });
  };

  const go = (count: number, d: number) => {
    const to = fix(count);

    if (to === now.current) {
      bump(d);
      return false;
    }

    now.current = to;
    set(to);
    return true;
  };

  const stop = () => {
    clearTimeout(hold.current);
    hold.current = 0;
  };

  useEffect(() => stop, []);

  const press = (event: PointerEvent, d: number) => {
    if (event.button || disabled) return;
    stop();
    let wait = 360;
    let turns = 0;

    const again = () => {
      turns++;

      if (!go(now.current + d * step * (turns > 24 ? Math.max(1, Math.round(large / step / 2)) : 1), d))
        return;

      hold.current = window.setTimeout(again, wait);
      wait = Math.max(55, turns === 1 ? 170 : wait * 0.9);
    };

    again();
  };

  const end = () => {
    if (typing === null) return;
    const typed = parseFloat(typing.replace(',', '.').replace(/[^\d.-]/g, ''));
    setTyping(null);
    if (Number.isFinite(typed)) go(typed, typed > max ? 1 : -1);
  };

  const keys = (event: KeyboardEvent) => {
    const key = event.key;

    const by =
      key === 'ArrowUp'
        ? event.shiftKey
          ? large
          : step
        : key === 'ArrowDown'
          ? -(event.shiftKey ? large : step)
          : key === 'PageUp'
            ? large
            : key === 'PageDown'
              ? -large
              : 0;

    if (by) {
      event.preventDefault();
      setTyping(null);
      go(now.current + by, Math.sign(by));
    } else if (key === 'Home' && typing === null) {
      event.preventDefault();
      go(min, -1);
    } else if (key === 'End' && typing === null) {
      event.preventDefault();
      go(max, 1);
    } else if (key === 'Enter' && typing !== null) {
      event.preventDefault();
      end();
    } else if (key === 'Escape' && typing !== null) {
      event.stopPropagation();
      setTyping(null);
    }
  };

  const drag = {
    onPointerDown: (event: PointerEvent) => {
      if (event.button || disabled || typing !== null) return;
      pull.current = { id: event.pointerId, x: event.clientX, from: now.current, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },

    onPointerMove: (event: PointerEvent) => {
      const currentPull = pull.current;
      if (currentPull?.id !== event.pointerId) return;
      const by = event.clientX - currentPull.x;
      if (!currentPull.moved && Math.abs(by) < 5) return;
      currentPull.moved = true;
      x.set(calm ? 0 : 10 * Math.tanh(by / 90));
      const to = fix(currentPull.from + Math.round(by / 9) * step);

      if (to !== now.current) {
        now.current = to;
        set(to);
      }
    },

    onPointerUp: (event: PointerEvent) => {
      const currentPull = pull.current;
      if (currentPull?.id !== event.pointerId) return;
      pull.current = null;
      animate(x, 0, snap);
      field.current?.focus({ preventScroll: true });
      if (!currentPull.moved) field.current?.select();
    },

    onPointerCancel: () => {
      pull.current = null;
      x.set(0);
    },
  };

  const after = typeof unit === 'function' ? unit(current) : unit;

  const button = (d: 1 | -1) => {
    const off = d < 0 ? current <= min : current >= max;

    return (
      <button
        type="button"
        className="pkm-tap"
        tabIndex={-1}
        disabled={disabled}
        aria-disabled={off || undefined}
        aria-label={`${d < 0 ? labels.less : labels.more}: ${label}`}
        aria-controls={id}
        onPointerDown={(event) => press(event, d)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          if (event.detail === 0) go(now.current + d * step, d);
        }}
      >
        <Thread d={off ? FLAT : d < 0 ? MINUS : PLUS} width={20} height={20} stroke={1.9} time={0.34} />
      </button>
    );
  };

  return (
    <div
      className={cx('pkm-base pkm-by', className)}
      data-off={disabled || undefined}
      data-small={small || undefined}
    >
      {!hideLabel && <label htmlFor={id}>{label}</label>}
      <div className="pkm-by-box pkm-plane">
        {button(-1)}
        <motion.div className="pkm-by-mid" style={{ x }} {...drag}>
          <span
            className="pkm-by-no"
            aria-hidden="true"
            style={{ visibility: typing === null ? undefined : 'hidden' }}
          >
            <Figures
              value={current}
              size={small ? 18 : 22}
              weight={small ? 1.6 : 1.75}
              sign={sign}
              decimals={decimals}
              live
            />
          </span>
          {after && (
            <span
              className="pkm-by-unit"
              aria-hidden="true"
              style={{ visibility: typing === null ? undefined : 'hidden' }}
            >
              {after}
            </span>
          )}
          <input
            ref={field}
            id={id}
            name={name}
            type="text"
            inputMode={decimals ? 'decimal' : 'numeric'}
            autoComplete="off"
            role="spinbutton"
            aria-label={hideLabel ? label : undefined}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={current}
            aria-valuetext={after || sign ? `${sign ?? ''}${current} ${after ?? ''}`.trim() : undefined}
            disabled={disabled}
            value={typing ?? current.toFixed(decimals)}
            data-typing={typing !== null || undefined}
            onChange={(event) => setTyping(event.target.value)}
            onKeyDown={keys}
            onBlur={end}
          />
        </motion.div>
        {button(1)}
      </div>
    </div>
  );
}
