import { useEffect, useInsertionEffect, useRef } from 'react';
import { points } from './thread';
import { createEye } from './eye';
import { feel } from './springs';

/**
 * A thread between two places, with a cut in the middle. `cut`: the ends hang loose. `near`: they almost
 * touch. `tied`: a knot, and the ink runs on from `since` for `lasts` ms.
 */
export type WireState = 'cut' | 'near' | 'tied' | 'busy' | 'done' | 'snapped' | 'reeled' | 'slack';

const BIG = 1.4; // how big the knot is
const KNOT = 'M0 12C2 12 3.1 10.9 4.75 12.5L9.5 17.25L18.75 6.5C20.6 4.4 21.4 12 24 12';
type P = { x: number; y: number; vx: number; vy: number };

export function Wire({
  state,
  since = 0,
  lasts = 1,
  onJoin,
}: {
  state: WireState;
  since?: number;
  lasts?: number;
  /** Someone pulled the loose end over and tied it by hand. */
  onJoin?: () => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const now = useRef({ state, since, lasts, onJoin });

  useInsertionEffect(() => {
    now.current = { state, since, lasts, onJoin };
  });

  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const element = svg.current!;
    const [quiet, strong, tick] = element.querySelectorAll('path');
    const grip = element.querySelector('circle')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const knot = points(KNOT).map((value) => value * BIG);
    const radius = 12 * BIG;
    const count = knot.length / 2;
    let w = element.clientWidth;
    const middle = 22;
    const point: P = { x: 0, y: middle, vx: 0, vy: 0 };
    const spot: P = { x: 0, y: middle, vx: 0, vy: 0 };
    let knotted = 0;
    let knotSpeed = 0;
    let front = 0.5;
    let hum = 0;
    let shake = 0;
    let ring = 0;
    let at = 9;
    let t = 0;
    let raf = 0;
    const eye = createEye(element);
    let last = 0;
    let was: WireState | null = null;
    let hand: { id: number; x: number; y: number } | null = null;
    let fade = 1;
    let still = 0;

    const goal = () => {
      const centre = w / 2;
      const text = now.current.state;
      const sway = calm.matches ? 0 : 1;
      const a = Math.sin(t * 1.5) * sway;
      const b = Math.sin(t * 1.27 + 2) * sway;

      if (hand)
        return {
          lx: hand.x,
          ly: hand.y,
          rx: centre + 19 - Math.max(0, 1 - Math.abs(centre + 19 - hand.x) / 60) * 9,
          ry:
            middle + 10 - Math.max(0, 1 - Math.abs(centre + 19 - hand.x) / 60) * (middle + 10 - hand.y) * 0.5,
        };

      switch (text) {
        case 'cut':
          return {
            lx: centre - 19 + a * 1.4,
            ly: middle + 10 + a * 0.9,
            rx: centre + 19 + b * 1.4,
            ry: middle + 10 - b * 0.9,
          };
        case 'near':
          return { lx: centre - 6 + a, ly: middle + 1.5, rx: centre + 6 + b, ry: middle + 1.5 };
        case 'snapped':
          return {
            lx: centre - 34 + a * 2,
            ly: middle + 15 + a,
            rx: centre + 34 + b * 2,
            ry: middle + 15 - b,
          };
        case 'slack':
          return { lx: centre - 30, ly: middle + 17, rx: centre + 30, ry: middle + 17 };
        case 'reeled':
          return { lx: 0, ly: middle, rx: centre + 26, ry: middle + 17 };
        default:
          return { lx: centre - radius * knotted, ly: middle, rx: centre + radius * knotted, ry: middle };
      }
    };

    const joined = (text: WireState) => text === 'tied' || text === 'busy' || text === 'done';

    const paint = () => {
      const pts: number[] = [];
      const centre = w / 2;
      const a = ring * Math.exp(-at * 4.2);

      const wave = (x: number) =>
        Math.min(1, x / 26, (w - x) / 26) *
          (hum * 3.1 * Math.sin(x * 0.082 - t * 11) * (0.65 + 0.35 * Math.sin(x * 0.021 - t * 3)) +
            shake * 1.5 * Math.exp(-(((x - w / 2) / 60) ** 2)) * Math.sin(x * 0.13) * Math.cos(t * 46)) +
        a * Math.sin((Math.PI * x) / w) * Math.cos(at * 32);

      const bez = (x0: number, y0: number, x3: number, y3: number, hang: number) => {
        const d = x3 - x0;
        const n = Math.max(6, Math.round(Math.abs(d) / 3));

        for (let i = 0; i <= n; i++) {
          const along = i / n;
          const rest = 1 - along;

          const x =
            rest * rest * rest * x0 +
            3 * rest * rest * along * (x0 + d * 0.5) +
            3 * rest * along * along * (x3 - d * 0.16) +
            along * along * along * x3;

          pts.push(
            x,
            rest * rest * rest * y0 +
              3 * rest * rest * along * y0 +
              3 * rest * along * along * (y3 - hang) +
              along * along * along * y3 +
              wave(x),
          );
        }
      };

      const sway = (along: number) => wave(point.x) * (1 - along) + wave(spot.x) * along; // the knot rides on the line, it does not bend

      const tied = joined(now.current.state)
        ? Math.hypot(spot.x - point.x, spot.y - point.y) < 2 * radius + 6
        : knotted > 0.02;

      const hl = tied ? 0 : Math.min(9, Math.abs(point.y - middle) * 0.8);
      bez(0, middle, point.x, point.y, hl * Math.sign(point.y - middle));
      const leftEnd = pts.length / 2;

      if (tied)
        for (let i = 1; i < count; i += 2) {
          const along = i / (count - 1);

          pts.push(
            point.x + (spot.x - point.x) * along + (knot[i * 2] - 2 * radius * along) * knotted,
            point.y + (spot.y - point.y) * along + (knot[i * 2 + 1] - radius) * knotted + sway(along),
          );
        }

      const from = pts.length / 2;
      const mark = pts.length;

      bez(
        w,
        middle,
        spot.x,
        spot.y,
        tied ? 0 : Math.min(9, Math.abs(spot.y - middle) * 0.8) * Math.sign(spot.y - middle),
      );

      const back = pts.splice(mark);
      for (let i = back.length - 2; i >= 0; i -= 2) pts.push(back[i], back[i + 1]);
      const n = pts.length / 2;

      const path = (begin: number, finish: number) => {
        let d = '';

        for (let i = Math.max(0, begin); i < Math.min(n, finish); i++) {
          d +=
            (i === begin || (!tied && i === from) ? 'M' : 'L') +
            pts[i * 2].toFixed(2) +
            ' ' +
            pts[i * 2 + 1].toFixed(2);
        }

        return d;
      };

      const upto = !tied
        ? leftEnd
        : front <= 0.5
          ? Math.round(leftEnd * front * 2)
          : leftEnd + Math.round((n - leftEnd) * (front - 0.5) * 2);

      quiet.setAttribute('d', path(0, n));
      strong.setAttribute('d', path(0, upto));
      strong.style.opacity = String(fade);
      let d = '';

      if (knotted > 0.6 && tied)
        for (let i = 0; i < count; i++)
          if (knot[i * 2] >= 4.6 * BIG && knot[i * 2] <= 18.8 * BIG)
            d +=
              (d ? 'L' : 'M') +
              (centre - radius + knot[i * 2]).toFixed(2) +
              ' ' +
              (middle + (knot[i * 2 + 1] - radius) * knotted + sway(i / (count - 1))).toFixed(2);

      tick.setAttribute('d', d);
      grip.setAttribute('cx', point.x.toFixed(1));
      grip.setAttribute('cy', point.y.toFixed(1));
    };

    const enter = (text: WireState) => {
      if (was === text) return;
      const from = was;
      was = text;
      still = 0;

      if (from === null) {
        const item = goal();
        point.x = item.lx;
        point.y = item.ly;
        spot.x = item.rx;
        spot.y = item.ry;

        if (joined(text)) {
          knotted = 1;
          point.x = w / 2 - radius;
          spot.x = w / 2 + radius;
        }

        front = text === 'busy' || text === 'done' ? 1 : text === 'reeled' ? 0 : 0.5;
        return;
      }

      if (text === 'done') {
        ring = 5.5;
        at = 0;
      }

      if (text === 'snapped') {
        point.vx = -520;
        point.vy = -160;
        spot.vx = 520;
        spot.vy = -160;
      }

      if (text === 'cut' && joined(from)) {
        point.vx = -200;
        spot.vx = 200;
      }
    };

    const step = (dt: number) => {
      const text = now.current.state;
      const currentNow = now.current;
      const on = joined(text);
      const together = Math.abs(spot.x - point.x) < 2 * radius + 2 && Math.abs(point.y - middle) < 5;

      knotSpeed +=
        (((on && together ? 1 : 0) - knotted) * (on ? 240 : 900) - knotSpeed * (on ? 21 : 60)) * dt;

      knotted += knotSpeed * dt;

      if (!on && knotted < 0.01) {
        knotted = 0;
        knotSpeed = 0;
      }

      const item = goal();

      const [stiffness, damping] = hand
        ? [1600, 60]
        : on
          ? [520, 34]
          : text === 'reeled'
            ? [120, 20]
            : text === 'cut' || text === 'snapped' || text === 'slack'
              ? [150, 13]
              : [260, 24];

      point.vx += ((item.lx - point.x) * stiffness - point.vx * damping) * dt;
      point.vy += ((item.ly - point.y) * stiffness - point.vy * damping) * dt;
      spot.vx += ((item.rx - spot.x) * stiffness - spot.vx * damping) * dt;
      spot.vy += ((item.ry - spot.y) * stiffness - spot.vy * damping) * dt;
      point.x += point.vx * dt;
      point.y += point.vy * dt;
      spot.x += spot.vx * dt;
      spot.y += spot.vy * dt;

      const run =
        text === 'tied'
          ? 0.5 + 0.5 * Math.min(1, Math.max(0, (Date.now() - currentNow.since) / currentNow.lasts))
          : text === 'busy' || text === 'done'
            ? 1
            : text === 'reeled'
              ? 0.5
              : 0.5;

      front += (run - front) * (1 - Math.exp(-dt * (text === 'tied' && run >= front ? 30 : 9)));
      hum += ((text === 'busy' ? 1 : 0) - hum) * (1 - Math.exp(-dt * 6));
      shake += ((text === 'near' ? 1 : 0) - shake) * (1 - Math.exp(-dt * 8));
      fade += ((text === 'slack' ? 0.26 : 1) - fade) * (1 - Math.exp(-dt * 5));
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      t += dt;
      at += dt;
      for (let h = dt; h > 0; h -= 0.004) step(0.004);
      paint();
      const text = now.current.state;

      if (text === 'done' || text === 'reeled' || text === 'slack') {
        still += dt;

        if (still > 2.6) {
          raf = 0;
          last = 0;
          return;
        }
      }

      raf = eye.next(frame);
    };

    const settle = () => {
      const text = now.current.state;
      knotted = joined(text) ? 1 : 0;
      knotSpeed = 0;
      hum = shake = ring = 0;
      const item = goal();
      point.x = item.lx;
      point.y = item.ly;
      spot.x = item.rx;
      spot.y = item.ry;
      front = text === 'busy' || text === 'done' ? 1 : text === 'reeled' ? 0 : 0.5;
      fade = text === 'slack' ? 0.26 : 1;
      paint();
    };

    wake.current = () => {
      enter(now.current.state);

      if (calm.matches) settle();
      else if (!raf) raf = eye.next(frame);
    };

    const resizeObserver = new ResizeObserver(() => {
      const width = element.clientWidth;
      if (width === w || !width) return;
      const d = (width - w) / 2;
      w = width;
      point.x = Math.max(0, point.x + (now.current.state === 'reeled' ? 0 : d));
      spot.x += d;
      if (!raf) (calm.matches ? settle : paint)();
    });

    resizeObserver.observe(element);
    wake.current();

    /* Pull the loose end across the gap. */
    const pointOf = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const down = (event: PointerEvent) => {
      if (!now.current.onJoin || !['cut', 'near'].includes(now.current.state) || event.button) return;
      hand = { id: event.pointerId, ...pointOf(event) };
      grip.setPointerCapture(event.pointerId);
      element.dataset.held = '';
    };

    const move = (event: PointerEvent) => {
      if (hand?.id !== event.pointerId) return;
      const place = pointOf(event);

      hand = {
        id: hand.id,
        x: Math.max(20, Math.min(w / 2 + 22, place.x)),
        y: Math.max(2, Math.min(42, place.y)),
      };

      if (Math.hypot(spot.x - point.x, spot.y - point.y) < 12 || place.x > w / 2 + 16) {
        up();
        now.current.onJoin?.();
      }
    };

    const up = () => {
      hand = null;
      delete element.dataset.held;
    };

    grip.addEventListener('pointerdown', down);
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
    grip.addEventListener('lostpointercapture', up);

    return () => {
      eye.end();
      raf = 0;
      resizeObserver.disconnect();
      grip.removeEventListener('pointerdown', down);
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      grip.removeEventListener('lostpointercapture', up);
    };
  }, []);

  useEffect(() => {
    wake.current();
  }, [state, since]);

  return (
    <svg
      ref={svg}
      className="pkm-wire"
      data-pull={(onJoin && (state === 'cut' || state === 'near')) || undefined}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', width: '100%', height: 44, overflow: 'visible' }}
    >
      <path opacity=".24" />
      <path />
      <path strokeWidth="1.9" />
      <circle r="20" cx="-99" fill="transparent" stroke="none" />
    </svg>
  );
}
