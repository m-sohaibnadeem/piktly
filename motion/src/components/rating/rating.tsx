import { useId, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cx, say, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fit } from '../../foundation/written';
import './rating.css';
import { feel } from '../../foundation/springs';

const STAR = 'M12 3.6L14.6 8.9L20.4 9.7L16.2 13.8L17.2 19.6L12 16.8L6.8 19.6L7.8 13.8L3.6 9.7L9.4 8.9Z';
const WORDS = { value: '{n} of {max}', none: 'Not rated yet', count: ['{n} rating', '{n} ratings'] };

export type RatingProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  label: string;
  max?: number;
  /** Halves too. */
  half?: boolean;
  /** One word for every star: ["Bad", …, "Great"]. */
  says?: string[];
  /** Only shows a value, such as 4.3. */
  readOnly?: boolean;
  count?: number;
  size?: number;
  name?: string;
  disabled?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** The stars are glasses standing next to each other, and the ink runs from one into the next. */
export function Rating({
  value,
  defaultValue = 0,
  onChange,
  label,
  max = 5,
  half,
  says,
  readOnly,
  count,
  size = 32,
  name,
  disabled,
  words,
  className,
}: RatingProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [stars, set] = useValue(value, defaultValue, onChange);
  const [over, setOver] = useState<number | null>(null);
  const step = half ? 0.5 : 1;
  const ink = useRef<SVGPathElement>(null);
  const faint = useRef<SVGPathElement>(null);
  const pointRef = useRef({ x: -1, v: 0, y: 0, yv: 0, t: 0, raf: 0, last: 0 });
  const shown = over ?? stars;
  const goal = over === null ? stars : over;
  const press = useRef(false);

  useIsoLayoutEffect(() => {
    const point = pointRef.current;

    const at = (n: number) => {
      const i = Math.floor(n);
      const part = n - i;
      return i * 24 + (part ? 3.6 + part * 16.8 : n <= 0 ? 0 : 0);
    };

    const to = readOnly || over === null ? at(stars) : at(goal);

    const wave = (x: number, a: number, phase: number) => {
      let d = `M0 0H${Math.max(0, x + a * Math.sin(phase)).toFixed(2)}`;

      for (let y = 2; y <= 24; y += 2)
        d += `L${Math.max(0, x + a * Math.sin(phase + y * 0.32)).toFixed(2)} ${y}`;

      return d + 'H0Z';
    };

    const paint = () => ink.current!.setAttribute('d', wave(point.x, point.y, point.t));

    if (point.x < 0 || calm) {
      point.x = to;
      point.v = 0;
      point.y = 0;
      paint();
      return;
    }

    point.last = 0;

    const frame = (ms: number) => {
      let dt = Math.min(0.04, point.last ? ((ms - point.last) / 1000) * feel().pace : 0.016);
      point.last = ms;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        point.v += ((to - point.x) * 320 - point.v * 30) * h;
        point.x += point.v * h;

        point.y += (Math.min(5, Math.abs(point.v) / 38) - point.y) * Math.min(1, h * 9);

        point.t += h * 13;
      }

      if (Math.abs(to - point.x) < 0.05 && Math.abs(point.v) < 1 && point.y < 0.06) {
        point.x = to;
        point.y = 0;
        point.v = 0;
        point.raf = 0;
        paint();
        return;
      }

      paint();
      point.raf = requestAnimationFrame(frame);
    };

    point.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(point.raf);
  }, [stars, goal, over, calm, readOnly]);

  const from = (item: { clientX: number; currentTarget: Element }) => {
    const rect = item.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(item.currentTarget).direction === 'rtl';
    const x = (rtl ? rect.right - item.clientX : item.clientX - rect.left) / rect.width;
    return Math.max(step, Math.min(max, Math.ceil((x * max) / step) * step));
  };

  const word = says ? (shown ? (says[Math.ceil(shown) - 1] ?? '') : labels.none) : '';

  const text =
    say(labels.value, { n: readOnly ? +stars.toFixed(1) : stars, max }) +
    (says?.[Math.ceil(stars) - 1] ? ', ' + says[Math.ceil(stars) - 1] : '');

  return (
    <div className={cx('pkm-base pkm-star', className)} data-off={disabled || undefined}>
      <span
        className="pkm-star-row"
        style={{ width: size * max, height: size }}
        onPointerMove={(event) => {
          if (!readOnly && !disabled && (event.pointerType === 'mouse' || press.current))
            setOver(from(event));
        }}
        onPointerLeave={() => {
          if (!press.current) setOver(null);
        }}
      >
        <svg viewBox={`0 0 ${24 * max} 24`} width={size * max} height={size} aria-hidden="true">
          <clipPath id={id + 'c'}>
            {Array.from({ length: max }, (_, i) => (
              <path key={i} d={STAR} transform={`translate(${i * 24})`} />
            ))}
          </clipPath>
          <g className="pkm-star-lines">
            {Array.from({ length: max }, (_, i) => (
              <path key={i} d={STAR} transform={`translate(${i * 24})`} />
            ))}
          </g>
          <g clipPath={`url(#${id}c)`}>
            <path ref={ink} className="pkm-star-ink" d={`M0 0H${stars * 24}V24H0Z`} />
            <path ref={faint} />
          </g>
          <g className="pkm-star-rim">
            {Array.from({ length: max }, (_, i) => (
              <path
                key={i}
                d={STAR}
                transform={`translate(${i * 24})`}
                data-on={i < Math.floor(shown + 0.001) || undefined}
                style={{ transitionDelay: calm ? undefined : `${Math.min(i, 8) * 28}ms` }}
              />
            ))}
          </g>
        </svg>
        {!readOnly && (
          <input
            type="range"
            name={name}
            min={0}
            max={max}
            step={step}
            value={stars}
            disabled={disabled}
            aria-label={label}
            aria-valuetext={stars ? text : labels.none}
            onPointerDown={(event) => {
              if (event.button) return;
              event.preventDefault();
              event.currentTarget.parentElement!.dataset.mouse = '';
              event.currentTarget.focus({ preventScroll: true });
              press.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              setOver(from(event));
            }}
            onPointerMove={(event) => {
              if (press.current) {
                event.stopPropagation();
                setOver(from(event));
              }
            }}
            onPointerUp={(event) => {
              if (!press.current) return;
              press.current = false;
              const n = from(event);
              setOver(event.pointerType === 'mouse' ? n : null);
              if (n !== stars) set(n);
            }}
            onPointerCancel={() => {
              press.current = false;
              setOver(null);
            }}
            onKeyDown={(event) => {
              delete event.currentTarget.parentElement!.dataset.mouse;
            }}
            onBlur={(event) => {
              delete event.currentTarget.parentElement!.dataset.mouse;
            }}
            onChange={(event) => {
              setOver(null);
              set(+event.target.value);
            }}
          />
        )}
      </span>
      {readOnly && (
        <span className="pkm-sr">
          {label}: {text}
        </span>
      )}
      {readOnly && (
        <span className="pkm-star-no" aria-hidden="true">
          {stars.toFixed(1)}
        </span>
      )}
      {says && (
        <span className="pkm-star-word" aria-hidden="true">
          <Fit text={word} />
        </span>
      )}
      {count !== undefined && (
        <span className="pkm-star-count">
          {say(labels.count[count === 1 ? 0 : 1], { n: count.toLocaleString('en-US') })}
        </span>
      )}
    </div>
  );
}
