import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { cx, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { placeIn } from '../../foundation/point';
import './choice.css';
import { feel } from '../../foundation/springs';

export type ChoiceOption = {
  value: string;
  label: string;
  note?: string;
  /** At the end of the row: a price, for example. */
  end?: ReactNode;
  /** Unfolds while it is chosen. */
  more?: ReactNode;
  disabled?: boolean;
};

export type ChoiceProps = {
  options: (string | ChoiceOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  label: string;
  hideLabel?: boolean;
  /** Cards with a line around the chosen one, or only the rings. */
  look?: 'cards' | 'plain';
  /** Next to each other, when there is room. */
  row?: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

/**
 * There is only one dot, because only one can be chosen. It is thrown from ring to ring, and pulls a line
 * behind it.
 */
export function Choice({
  options,
  value,
  defaultValue = '',
  onChange,
  label,
  hideLabel,
  look = 'cards',
  row,
  name,
  required,
  disabled,
  className,
}: ChoiceProps) {
  const id = useId();
  const calm = !!useReducedMotion();

  const list = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option,
  ) as ChoiceOption[];

  const [on, set] = useValue(value, defaultValue, onChange);
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  const drop = useRef<SVGSVGElement>(null);
  const frame = useRef<HTMLElement>(null);

  const pointRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    tvx: 0,
    tvy: 0,
    r: 0,
    raf: 0,
    last: 0,
    f: [0, 0, 0, 0],
    fv: [0, 0, 0, 0],
    ready: false,
  });

  useIsoLayoutEffect(() => {
    const point = pointRef.current;
    const root = box.current!;
    const card = root.querySelector<HTMLElement>('[data-on]');

    const goal = () => {
      const element = root.querySelector<HTMLElement>('[data-on]');
      if (!element) return null;
      const ring = element.querySelector<HTMLElement>('.pkm-only-ring')!;
      const place = placeIn(ring, root);
      const spot = placeIn(element, root);

      return {
        x: place.x + 10,
        y: place.y + 10,
        f: [spot.x, spot.y, element.offsetWidth, spot.y + element.offsetHeight],
      };
    };

    const paint = () => {
      const dx = point.x - point.tx;
      const dy = point.y - point.ty;
      const distance = Math.hypot(dx, dy);
      const radius = point.r * 5;
      const thin = Math.max(1, radius * (1 - Math.min(0.78, distance / 60)));
      const nx = distance ? -dy / distance : 0;
      const ny = distance ? dx / distance : 1;

      const p = (x: number, y: number, side: number) =>
        `${(x + nx * side).toFixed(2)} ${(y + ny * side).toFixed(2)}`;

      const ballRadius = Math.max(0, radius * (1 - Math.min(0.3, distance / 160)));
      const [ball, tail] = drop.current!.children;

      ball.setAttribute(
        'd',
        radius < 0.05
          ? ''
          : `M${(point.x - ballRadius).toFixed(2)} ${point.y.toFixed(2)}a${ballRadius.toFixed(2)} ${ballRadius.toFixed(2)} 0 1 0 ${(2 * ballRadius).toFixed(2)} 0a${ballRadius.toFixed(2)} ${ballRadius.toFixed(2)} 0 1 0 ${(-2 * ballRadius).toFixed(2)} 0Z`,
      );

      tail.setAttribute(
        'd',
        radius > 0.05 && distance > 1
          ? `M${p(point.x, point.y, ballRadius)}L${p(point.tx, point.ty, thin / 2)}A${(thin / 2).toFixed(2)} ${(thin / 2).toFixed(2)} 0 0 1 ${p(point.tx, point.ty, -thin / 2)}L${p(point.x, point.y, -ballRadius)}Z`
          : '',
      );

      const element = frame.current;

      if (element) {
        element.style.transform = `translate(${point.f[0]}px, ${point.f[1]}px)`;
        element.style.width = point.f[2] + 'px';
        element.style.height = Math.max(0, point.f[3] - point.f[1]) + 'px';
        element.style.opacity = String(Math.min(1, point.r));
      }
    };

    const first = goal();

    if (!card || !first) {
      point.r = 0;
      point.ready = false;
      paint();
      return;
    }

    if (!point.ready || calm) {
      const grow = !point.ready && !calm && point.last === -1;

      Object.assign(point, {
        x: first.x,
        y: first.y,
        tx: first.x,
        ty: first.y,
        vx: 0,
        vy: 0,
        tvx: 0,
        tvy: 0,
        f: first.f,
        fv: [0, 0, 0, 0],
        ready: true,
        r: grow ? 0 : 1,
      });

      paint();

      if (!grow) {
        point.last = -1;
        return;
      }
    }

    point.last = 0;

    const step = (ms: number) => {
      let dt = Math.min(0.04, point.last > 0 ? ((ms - point.last) / 1000) * feel().pace : 0.016);

      point.last = ms;
      const spot = goal();

      if (!spot) {
        point.raf = 0;
        return;
      }

      let far = 0;

      for (; dt > 0; dt -= 0.004) {
        const t = Math.min(dt, 0.004);
        point.vx += ((spot.x - point.x) * 900 - point.vx * 46) * t;
        point.vy += ((spot.y - point.y) * 900 - point.vy * 46) * t;
        point.x += point.vx * t;
        point.y += point.vy * t;
        point.tvx += ((point.x - point.tx) * 700 - point.tvx * 52) * t;
        point.tvy += ((point.y - point.ty) * 700 - point.tvy * 52) * t;
        point.tx += point.tvx * t;
        point.ty += point.tvy * t;
        point.r += (1 - point.r) * Math.min(1, t * 18);

        spot.f.forEach((to, i) => {
          const lead = i === 3 ? to >= point.f[3] : i === 1 ? to < point.f[1] : false;

          point.fv[i] += ((to - point.f[i]) * (lead ? 1500 : 620) - point.fv[i] * (lead ? 74 : 48)) * t;

          point.f[i] += point.fv[i] * t;
        });
      }

      far =
        Math.abs(spot.x - point.x) +
        Math.abs(spot.y - point.y) +
        Math.abs(point.x - point.tx) +
        Math.abs(point.y - point.ty) +
        (Math.abs(point.vx) + Math.abs(point.vy)) / 60 +
        (1 - point.r) +
        spot.f.reduce((sum, to, i) => sum + Math.abs(to - point.f[i]), 0);

      if (far < 0.12) {
        Object.assign(point, {
          x: spot.x,
          y: spot.y,
          tx: spot.x,
          ty: spot.y,
          vx: 0,
          vy: 0,
          tvx: 0,
          tvy: 0,
          r: 1,
          f: spot.f,
          fv: [0, 0, 0, 0],
          raf: 0,
          last: -1,
        });

        paint();
        return;
      }

      paint();
      point.raf = requestAnimationFrame(step);
    };

    if (!point.raf) point.raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(point.raf);
      point.raf = 0;
    };
  }, [on, w, h, calm, look]);

  useEffect(() => {
    const point = pointRef.current;
    if (!point.ready) point.last = -1;
  }, [on]);

  return (
    <fieldset
      className={cx('pkm-base pkm-only', className)}
      data-look={look}
      data-row={row || undefined}
      disabled={disabled}
    >
      <legend className={hideLabel ? 'pkm-sr' : undefined}>{label}</legend>
      <div ref={box} className="pkm-only-box">
        {look === 'cards' && <i ref={frame} className="pkm-only-frame" aria-hidden="true" />}
        {list.map((choiceOption) => (
          <div
            key={choiceOption.value}
            className="pkm-only-one"
            data-on={choiceOption.value === on || undefined}
            data-off={choiceOption.disabled || undefined}
          >
            <label>
              <input
                type="radio"
                name={name ?? id}
                value={choiceOption.value}
                checked={choiceOption.value === on}
                required={required}
                disabled={choiceOption.disabled}
                aria-describedby={choiceOption.note ? id + choiceOption.value.replace(/\s/g, '_') : undefined}
                onChange={() => set(choiceOption.value)}
              />
              <span className="pkm-only-ring" />
              <span className="pkm-only-text">
                <span>{choiceOption.label}</span>
                {choiceOption.note && (
                  <small id={id + choiceOption.value.replace(/\s/g, '_')}>{choiceOption.note}</small>
                )}
              </span>
              {choiceOption.end !== undefined && <span className="pkm-only-end">{choiceOption.end}</span>}
            </label>
            {choiceOption.more !== undefined && (
              <Fold open={choiceOption.value === on}>
                <div className="pkm-only-more">{choiceOption.more}</div>
              </Fold>
            )}
          </div>
        ))}
        <svg ref={drop} className="pkm-only-dot" aria-hidden="true">
          <path />
          <path />
        </svg>
      </div>
    </fieldset>
  );
}
