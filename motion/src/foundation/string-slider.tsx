import { useEffect, useInsertionEffect, useRef, useState, type PointerEvent } from 'react';
import './string-slider.css';
import { feel } from './springs';

/** A slider on a string. Drag the bead along it, pull it away from the line, and let go. */
const MID = 22;

const RADIUS = 11;
const PULL = 15;

export function StringSlider({
  min,
  max,
  step = 1,
  value,
  label,
  text,
  stops,
  hum = 0,
  disabled,
  onChange,
  onDrop,
}: {
  /** Mark every step. */
  stops?: boolean;
  /** 0 to 1: the string left of the bead is alive. */
  hum?: number;
  disabled?: boolean;
  min: number;
  max: number;
  step?: number;
  value: number;
  label: string;
  text: string;
  /** `held` while it is being dragged. */
  onChange: (v: number, held: boolean) => void;
  /** The hand has let go. */
  onDrop?: (v: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);

  const areaRef = useRef({
    w: 0,
    x: 0,
    vx: 0,
    y: 0,
    vy: 0,
    ring: 0,
    at: 0,
    raf: 0,
    last: 0,
    held: false,
    px: 0,
    py: 0,
    goal: value,
    hum: 0,
    t: 0,
  });

  const alive = useRef(hum);

  useInsertionEffect(() => {
    alive.current = hum;
  });

  const kick = useRef<() => void>(() => {});

  const place = (amount: number) =>
    RADIUS + ((amount - min) / (max - min)) * (areaRef.current.w - 2 * RADIUS);

  useEffect(() => {
    const area = areaRef.current;
    const element = box.current!;
    const [rest, past] = element.querySelectorAll('path');
    const bead = element.querySelector<HTMLElement>('i')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const paint = () => {
      const a = area.ring * Math.exp(-area.at * 5);

      const line = (from: number, to: number) => {
        let d = '';
        const points = Math.max(2, Math.round((to - from) / 4));

        for (let i = 0; i <= points; i++) {
          const share = i / points;
          const x = from + (to - from) * share;
          const lift = from === 0 ? share : 1 - share;

          d +=
            (i ? 'L' : 'M') +
            x.toFixed(1) +
            ' ' +
            (
              MID +
              area.y * lift +
              a * Math.sin(Math.PI * share) * Math.cos(area.at * (from === 0 ? 46 : 58)) +
              a * 0.4 * Math.sin(3 * Math.PI * share) * Math.cos(area.at * 95) +
              (from === 0 && area.hum > 0.01
                ? area.hum *
                  7 *
                  Math.min(1, x / 24, (to - x) / 24) *
                  Math.sin(x * (0.05 + area.hum * 0.06) - area.t * (3 + area.hum * 9)) *
                  (0.6 + 0.4 * Math.sin(x * 0.021 + area.t * 2.2))
                : 0)
            ).toFixed(2);
        }

        return d;
      };

      past.setAttribute('d', line(0, Math.max(0.1, area.x)));
      rest.setAttribute('d', line(Math.min(area.w - 0.1, area.x), area.w));
      bead.style.transform = `translate(${area.x - RADIUS}px, ${MID + area.y - RADIUS}px)`;
    };

    const frame = (ms: number) => {
      let dt = Math.min(0.05, area.last ? ((ms - area.last) / 1000) * feel().pace : 0.016);
      area.last = ms;
      area.at += dt;
      area.t += dt;
      area.hum += (alive.current - area.hum) * Math.min(1, dt * 7);

      const tx = area.held ? Math.max(RADIUS, Math.min(area.w - RADIUS, area.px)) : place(area.goal);

      const ty = area.held ? PULL * Math.tanh(area.py / 34) : 0;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);

        area.vx += ((tx - area.x) * (area.held ? 2600 : 520) - area.vx * (area.held ? 95 : 40)) * h;

        area.x += area.vx * h;

        area.vy += ((ty - area.y) * (area.held ? 1500 : 1100) - area.vy * (area.held ? 70 : 13)) * h;

        area.y += area.vy * h;
      }

      paint();

      if (
        !area.held &&
        !alive.current &&
        area.hum < 0.01 &&
        Math.abs(area.vx) + Math.abs(area.vy) < 1 &&
        Math.abs(area.y) < 0.05 &&
        Math.abs(tx - area.x) < 0.1 &&
        area.ring * Math.exp(-area.at * 5) < 0.05
      ) {
        area.x = tx;
        area.y = 0;
        area.ring = 0;
        area.raf = 0;
        area.last = 0;
        paint();
        return;
      }

      area.raf = requestAnimationFrame(frame);
    };

    kick.current = () => {
      if (calm.matches) {
        area.x = place(area.goal);
        area.y = 0;
        area.ring = 0;
        paint();
      } else if (!area.raf) area.raf = requestAnimationFrame(frame);
    };

    const resizeObserver = new ResizeObserver(() => {
      area.w = element.clientWidth;

      if (!area.raf) {
        area.x = place(area.goal);
        paint();
      }
    });

    resizeObserver.observe(element);

    return () => {
      cancelAnimationFrame(area.raf);
      area.raf = 0;
      resizeObserver.disconnect();
    };
  }, [min, max]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    kick.current();
  }, [hum]);

  useEffect(() => {
    const area = areaRef.current;

    if (area.goal !== value) {
      area.goal = value;

      if (!area.held) {
        area.ring = 2.4;
        area.at = 0;
      }
    }

    kick.current();
  }, [value]);

  const move = (event: PointerEvent) => {
    const area = areaRef.current;
    const rect = box.current!.getBoundingClientRect();
    area.px = event.clientX - rect.left;
    area.py = event.clientY - rect.top - MID;

    const snapped = +Math.min(
      max,
      min +
        Math.round(
          (Math.max(0, Math.min(1, (area.px - RADIUS) / (area.w - 2 * RADIUS))) * (max - min)) / step,
        ) *
          step,
    ).toFixed(6);

    if (snapped !== area.goal) {
      area.goal = snapped;
      onChange(snapped, true);
    }

    kick.current();
  };

  const drop = () => {
    const area = areaRef.current;
    if (!area.held) return;
    area.held = false;
    setHeld(false);
    area.ring = Math.min(5, 1.5 + Math.abs(area.y) * 0.3);
    area.at = 0;
    kick.current();
    onDrop?.(area.goal);
  };

  return (
    <div
      ref={box}
      className="pkm-slide"
      data-held={held || undefined}
      data-off={disabled || undefined}
      onPointerDown={(event) => {
        const area = areaRef.current;
        if (event.button || disabled) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        area.held = true;
        setHeld(true);
        box.current!.dataset.pointer = '';
        box.current!.querySelector('input')!.focus({ preventScroll: true });
        move(event);
        event.preventDefault();
      }}
      onPointerMove={(event) => areaRef.current.held && move(event)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onLostPointerCapture={drop}
    >
      <input
        type="range"
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={text}
        onChange={(event) => onChange(+event.target.value, false)}
        onKeyDown={() => delete box.current!.dataset.pointer}
        onBlur={() => delete box.current!.dataset.pointer}
      />
      <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
        <path opacity=".18" strokeWidth="1.5" />
        <path strokeWidth="2" />
      </svg>
      {stops && (
        <span aria-hidden>
          {Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => (
            <b
              key={i}
              data-past={i * step + min <= value || undefined}
              style={{ left: `${((i * step) / (max - min)) * 100}%` }}
            />
          ))}
        </span>
      )}
      <i aria-hidden />
    </div>
  );
}
