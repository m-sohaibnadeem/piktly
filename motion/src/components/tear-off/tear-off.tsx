import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { clamp, cx, useCalm, useChange, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { dice } from '../../foundation/bath';
import { createEye } from '../../foundation/eye';
import { DIGITS } from '../../foundation/numeral';
import { feel } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { FLAT, HOLDS, TEARS, css, falling, pulled, type Pose } from './fall';
import './tear-off.css';

export type TearDay = {
  /** Like `2026-03-14`. */
  date: string;
  title?: ReactNode;
  text?: ReactNode;
};

export type TearOffProps = {
  days: TearDay[];
  /** Which leaf is on top. The ones before it have been torn off. */
  at?: number;
  defaultAt?: number;
  onAt?: (at: number) => void;
  /** For the names of the days and months, like `en` or `pt-PT`. */
  locale?: string;
  /** What it is, for people who hear the page. */
  label: string;
  /** The small leaves under it, one for each day. */
  row?: boolean;
  className?: string;
};

type Flight = {
  /** From 0, on the pad, to 1, in its dot. */
  t: number;
  wait: number;
  from: Pose;
  to: Pose;
  sway: number;
};

/** From one point to the other, in seconds. */
const DOWN = 0.95;
const UP = 0.55;

const when = (date: string) => new Date(date + 'T12:00:00Z');

/** A day of a month, large, with the pen. */
function Day({ n }: { n: number }) {
  const digits = String(n).split('').map(Number);
  const one = (digit: number) => (digit === 1 ? 11 : 14) + 2.4;
  const before = (i: number) => digits.slice(0, i).reduce((sum, digit) => sum + one(digit), 0);

  return (
    <svg className="pkm-tear-day" viewBox={`-1.5 1 ${before(digits.length) + 0.6} 22`} aria-hidden="true">
      {digits.map((digit, i) => (
        <path key={i} d={DIGITS[digit]} transform={`translate(${before(i)} 0)`} />
      ))}
    </svg>
  );
}

/**
 * A pad of days on the wall. Pull the leaf down: it gives a little, tears from the side that you hold, and
 * falls into its place under the pad.
 */
export function TearOff({
  days,
  at: given,
  defaultAt = 0,
  onAt,
  locale = 'en',
  label,
  row = true,
  className,
}: TearOffProps) {
  const last = days.length - 1;
  const calm = useCalm();
  const [own, setAt] = useValue(given, defaultAt, onAt);
  const at = clamp(own, 0, Math.max(0, last));
  const root = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  /** Leaves that are in the air. */
  const [air, setAir] = useState<number[]>([]);
  const wake = useRef<() => void>(() => {});
  const now = useRef({ at, calm });
  const flights = useRef(new Map<number, Flight>());

  /** The leaf under the hand. */
  const hand = useRef({
    on: false,
    id: -1,
    /** Where it was taken, from the middle of the leaf. */
    gx: 0,
    gy: 0,
    x0: 0,
    y0: 0,
    x: 0,
    y: 0,
    side: 1,
    /** It has come off altogether. */
    off: false,
    over: false,
    pose: { ...FLAT },
    speed: { x: 0, y: 0, turn: 0, lift: 0 },
  });

  useChange(at, (before) => {
    if (calm) return;
    const [a, b] = [Math.min(before, at), Math.max(before, at)];
    const moved = Array.from({ length: b - a }, (_, i) => a + i);
    setAir((list) => [...new Set([...list, ...moved])]);
  });

  useIsoLayoutEffect(() => {
    const before = now.current.at;
    now.current = { at, calm };
    if (before === at) return;

    if (calm) {
      hand.current.pose = { ...FLAT };
      wake.current();
      return;
    }

    const box = pad.current!.getBoundingClientRect();
    const leaf = pad.current!.querySelector<HTMLElement>('.pkm-tear-leaves')!;
    const place = leaf.getBoundingClientRect();
    const [a, b] = [Math.min(before, at), Math.max(before, at)];

    for (let i = a; i < b; i++) {
      const dot = root.current!.querySelector<HTMLElement>(`[data-dot='${i}'] > i`);
      const rect = dot?.getBoundingClientRect();
      const turn = (dice(days[i].date)() - 0.5) * 50;

      const to: Pose = rect
        ? {
            x: rect.left + rect.width / 2 - place.left - place.width / 2,
            y: rect.top + rect.height / 2 - place.top - place.height / 2,
            turn,
            lift: 0,
            scale: dot!.offsetWidth / place.width,
          }
        : { x: 0, y: box.height * 0.9, turn, lift: 0, scale: 0.05 };

      const known = flights.current.get(i);
      const nth = at > before ? i - a : b - 1 - i;
      /* The first one starts where the hand has let it go. */
      const held = at > before && i === before;

      flights.current.set(i, {
        t: known?.t ?? (at > before ? 0 : 1),
        wait: nth * Math.min(0.09, 0.6 / (b - a)),
        from: held ? { ...hand.current.pose } : (known?.from ?? { ...FLAT }),
        to,
        sway: held ? hand.current.side : i % 2 ? 1 : -1,
      });
    }

    Object.assign(hand.current, { pose: { ...FLAT }, speed: { x: 0, y: 0, turn: 0, lift: 0 }, off: false });
    wake.current();
  }, [at, calm, days]);

  useEffect(() => {
    const element = pad.current!;
    const eye = createEye(element);
    const flown = flights.current;
    let before = 0;
    let runs = false;

    const frame = (ms: number) => {
      const dt = before ? Math.min(0.04, (ms - before) / 1000) * feel().pace : 0;
      before = ms;
      const [wide, tall] = [
        element.offsetWidth,
        element.querySelector<HTMLElement>('.pkm-tear-leaves')!.offsetHeight,
      ];
      const top = now.current.at;
      const leafOf = (i: number) => element.querySelector<HTMLElement>(`[data-leaf='${i}']`);
      let busy = false;

      for (const [i, flight] of flown) {
        const leaf = leafOf(i);
        const down = i < top;
        flight.wait -= dt;
        if (flight.wait <= 0) flight.t = clamp(flight.t + (down ? dt / DOWN : -dt / UP), 0, 1);
        const pose = falling(flight.t, flight.from, flight.to, flight.sway);
        if (!down) flight.from = { ...FLAT };

        if (leaf) {
          leaf.style.transform = css(pose, tall, false);
          leaf.style.setProperty('--_off', '1');
          leaf.style.setProperty(
            '--_dark',
            clamp(Math.sin((pose.lift * Math.PI) / 180) * 0.4, -0.2, 0.3).toFixed(3),
          );
        }

        if (flight.t === (down ? 1 : 0) && flight.wait <= 0) {
          flown.delete(i);

          if (leaf && !down) {
            leaf.style.transform = '';
            leaf.style.setProperty('--_off', '0');
          }

          setAir((list) => list.filter((one) => one !== i));
        } else busy = true;
      }

      /* The one on top. */
      const leaf = flown.has(top) ? null : leafOf(top);
      const held = hand.current;

      if (leaf) {
        const down = held.y - held.y0;
        const stays = top >= days.length - 1;
        let goal = { ...FLAT, lift: held.over && !stays ? -4 : 0 };

        if (held.on && !held.off)
          goal = pulled(stays ? Math.min(down, HOLDS * 0.9) : down, held.side, wide, tall);

        if (held.on && held.off) {
          const angle = clamp(held.speed.x * 0.012, -24, 24);
          const [c, s] = [
            Math.cos((held.pose.turn * Math.PI) / 180),
            Math.sin((held.pose.turn * Math.PI) / 180),
          ];
          goal = {
            ...FLAT,
            x: held.x - held.gx * c + held.gy * s,
            y: held.y - held.gx * s - held.gy * c,
            turn: angle,
            lift: clamp(held.speed.y * 0.03, -34, 34),
          };
        }

        const [stiff, damp] = held.on ? [900, 52] : [380, 24];
        let moves = 0;

        for (let left = dt; left > 1e-6; left -= 0.004) {
          const h = Math.min(left, 0.004);

          for (const key of ['x', 'y', 'turn', 'lift'] as const) {
            const soft = held.off && (key === 'turn' || key === 'lift') ? 0.16 : 1;
            held.speed[key] +=
              ((goal[key] - held.pose[key]) * stiff * soft - held.speed[key] * damp * soft ** 0.5) * h;
            held.pose[key] += held.speed[key] * h;
          }
        }

        for (const key of ['x', 'y', 'turn', 'lift'] as const)
          moves = Math.max(moves, Math.abs(held.speed[key]), Math.abs(goal[key] - held.pose[key]) * 6);

        const rests = moves < 0.4 && !held.on;
        if (rests) held.pose = { ...goal };
        leaf.style.transform = css(held.pose, tall, !held.off);
        leaf.style.setProperty('--_off', clamp((down - HOLDS) / TEARS, 0, 1).toFixed(3));
        if (!held.on) leaf.style.setProperty('--_off', '0');
        leaf.style.zIndex = held.off ? '950' : String(200 - top);
        leaf.style.setProperty('--_dark', '0');
        leaf.style.setProperty('--_up', clamp(-held.pose.lift / 13, 0, 1).toFixed(3));
        if (!rests && (moves >= 0.4 || held.off)) busy = true;
      }

      runs = busy;
      if (busy) eye.next(frame);
      else before = 0;
    };

    wake.current = () => {
      if (runs) return;
      runs = true;
      eye.next(frame);
    };

    return () => {
      wake.current = () => {};
      eye.end();
    };
  }, [days.length]);

  /* What has just come on the page stands where it belongs, before anybody sees it. */
  useIsoLayoutEffect(() => {
    const element = pad.current!;
    const tall = element.querySelector<HTMLElement>('.pkm-tear-leaves')!.offsetHeight;

    for (const [i, flight] of flights.current) {
      const leaf = element.querySelector<HTMLElement>(`[data-leaf='${i}']`);
      if (leaf)
        leaf.style.transform = css(falling(flight.t, flight.from, flight.to, flight.sway), tall, false);
    }
  }, [air]);

  const down = (event: PointerEvent<HTMLElement>) => {
    if (event.button || (event.target as Element).closest('a, button') || flights.current.has(at)) return;
    const rect = pad.current!.querySelector('.pkm-tear-leaves')!.getBoundingClientRect();
    const [x, y] = [event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2];
    event.currentTarget.setPointerCapture(event.pointerId);
    Object.assign(hand.current, {
      on: true,
      id: event.pointerId,
      gx: x,
      gy: y,
      x0: x,
      y0: y,
      x,
      y,
      side: x < 0 ? -1 : 1,
      off: false,
    });
    wake.current();
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const held = hand.current;
    const rect = pad.current!.querySelector('.pkm-tear-leaves')!.getBoundingClientRect();
    if (!held.on || held.id !== event.pointerId) return;
    held.x = event.clientX - rect.left - rect.width / 2;
    held.y = event.clientY - rect.top - rect.height / 2;
    if (!held.off && at < last && held.y - held.y0 > HOLDS + TEARS) held.off = true;
    wake.current();
  };

  const up = (event: PointerEvent<HTMLElement>) => {
    const held = hand.current;
    if (!held.on || held.id !== event.pointerId) return;
    held.on = false;
    const torn = held.off || held.y - held.y0 > HOLDS + TEARS * 0.3;
    if (torn && at < last && event.type === 'pointerup') setAt(at + 1);
    else held.off = false;
    wake.current();
  };

  const over = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    hand.current.over = event.type === 'pointerenter';
    wake.current();
  };

  const press = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const by = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -days.length,
      End: days.length,
    }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = clamp(at + by, 0, last);
    setAt(next);
    root.current!.querySelector<HTMLElement>(`[data-dot='${next}']`)?.focus({ preventScroll: true });
  };

  const say = (date: string, how: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...how, timeZone: 'UTC' }).format(when(date));

  const shown = [...new Set([...air, at, at + 1, ...air.map((i) => i + 1)])]
    .filter((i) => i >= 0 && i <= last)
    .sort((a, b) => b - a);
  if (!days.length) return null;

  return (
    <div ref={root} className={cx('pkm-base pkm-tear', className)} role="group" aria-label={label}>
      <div
        ref={pad}
        className="pkm-tear-pad"
        style={{ '--_left': Math.min(4, last - at) } as React.CSSProperties}
      >
        <div className="pkm-tear-top">
          <Written text={say(days[at].date, { month: 'long', year: 'numeric' })} />
        </div>
        <div
          className="pkm-tear-leaves"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerEnter={over}
          onPointerLeave={over}
        >
          {shown.map((i) => {
            const day = days[i];
            const flies = air.includes(i);

            return (
              <div
                key={day.date + i}
                data-leaf={i}
                className="pkm-tear-leaf"
                data-top={i === at || undefined}
                data-last={i === last || undefined}
                style={{ zIndex: flies ? 900 - i : 200 - i }}
                aria-hidden={i !== at}
                inert={i !== at}
              >
                <div data-sunday={when(day.date).getUTCDay() === 0 || undefined}>
                  <span>{say(day.date, { weekday: 'long' })}</span>
                  <Day n={when(day.date).getUTCDate()} />
                  {(day.title || day.text) && (
                    <div>
                      {day.title && <b>{day.title}</b>}
                      {day.text && <p>{day.text}</p>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {row && (
        <div className="pkm-tear-row" onKeyDown={press}>
          {days.map((day, i) => (
            <button
              key={day.date + i}
              type="button"
              data-dot={i}
              data-torn={(i < at && !air.includes(i)) || undefined}
              aria-current={i === at ? 'date' : undefined}
              aria-label={say(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}
              tabIndex={i === at ? 0 : -1}
              onClick={() => setAt(i)}
            >
              <i style={{ rotate: `${i < at ? (dice(day.date)() - 0.5) * 50 : 0}deg` }} />
            </button>
          ))}
        </div>
      )}
      <span className="pkm-sr" aria-live="polite">
        {say(days[at].date, { weekday: 'long', day: 'numeric', month: 'long' })}
      </span>
    </div>
  );
}
