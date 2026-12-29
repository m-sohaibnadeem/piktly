import { useInsertionEffect, useRef } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel } from '../../foundation/springs';

type P = [number, number];
const COUNT = 140;
const TICKED = 20; // points of the line, and how many of them are the tick

/** Points at the same distance along a line of corners. */
function walk(corners: P[], count: number): P[] {
  const long: number[] = [0];

  for (let i = 1; i < corners.length; i++)
    long.push(long[i - 1] + Math.hypot(corners[i][0] - corners[i - 1][0], corners[i][1] - corners[i - 1][1]));

  const all = long[long.length - 1];
  const out: P[] = [];
  let index = 1;

  for (let i = 0; i < count; i++) {
    const at = (all * i) / (count - 1);
    while (index < corners.length - 1 && long[index] < at) index++;
    const share = (at - long[index - 1]) / (long[index] - long[index - 1] || 1);

    out.push([
      corners[index - 1][0] + (corners[index][0] - corners[index - 1][0]) * share,
      corners[index - 1][1] + (corners[index][1] - corners[index - 1][1]) * share,
    ]);
  }

  return out;
}

/** The box, begun and ended in the middle of the side where the words are. */
function boxOf(round: number, rtl: boolean): P[] {
  const radius = Math.min(7.75, 3.75 * round);
  const a = 4.25;
  const b = 19.75;
  const points: P[] = [[b, 12]];

  const turn = (x: number, y: number, from: number) => {
    for (let i = 0; i <= 8; i++) {
      const angle = from + (Math.PI / 2) * (i / 8);
      points.push([x + radius * Math.cos(angle), y + radius * Math.sin(angle)]);
    }
  };

  turn(b - radius, b - radius, 0);
  turn(a + radius, b - radius, Math.PI / 2);
  turn(a + radius, a + radius, Math.PI);
  turn(b - radius, a + radius, Math.PI * 1.5);
  points.push([b, 12]);
  return walk(rtl ? points.map(([x, y]) => [24 - x, y]) : points, COUNT);
}

const TICK: P[] = [
  [4.5, 12.75],
  [9.75, 18],
  [19.75, 6.25],
];

const seed = (text: string) => {
  let h = 7;
  for (const letter of text) h = (h * 31 + letter.charCodeAt(0)) % 9973;
  return h;
};

/**
 * The box and the line through the words are one line. Pull it out of the box, through the words, and what
 * is left of the box is the tick. Let go too early, and it goes back in.
 */
export function Cross({
  id,
  on,
  strike,
  onDone,
  disabled,
}: {
  id: string;
  on: boolean;
  strike: boolean;
  onDone: (on: boolean) => void;
  disabled?: boolean;
}) {
  const path = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  const movingRef = useRef({
    p: on ? 1 : 0,
    v: 0,
    ring: 0,
    vr: 0,
    raf: 0,
    last: 0,
    begun: false,
    peek: false,
    hand: null as null | { x: number; y: number; from: number; moved: boolean; p: number },
    own: [] as number[],
    from: [] as P[],
    to: [] as P[],
    a: 24,
    b: 0,
    rtl: false,
    spans: [] as { el: HTMLElement; x: number; y: number }[],
    skip: false,
  });

  const state = useRef({ on, onDone, strike, disabled });

  useInsertionEffect(() => {
    state.current = { on, onDone, strike, disabled };
  });

  const go = useRef(() => {});
  const plan = useRef(() => {});

  useIsoLayoutEffect(() => {
    const moving = movingRef.current;
    const element = svg.current!.closest('label')!;
    const words = element.querySelector('b')!;
    const wiggle = seed(id);

    plan.current = () => {
      const base = svg.current!.getBoundingClientRect();
      const rects: DOMRect[] = [];
      moving.rtl = getComputedStyle(element).direction === 'rtl';
      moving.from = boxOf(feel().round, moving.rtl);
      const range = document.createRange();
      range.selectNodeContents(words);

      for (const rect of range.getClientRects()) {
        const top = rects.find((box) => Math.abs(box.top - rect.top) < 6);

        if (!top) rects.push(DOMRect.fromRect(rect));
        else {
          const left = Math.min(top.left, rect.left);
          top.width = Math.max(top.right, rect.right) - left;
          top.x = left;
        }
      }

      const tick = moving.rtl ? [...TICK].reverse() : TICK;
      const way = moving.rtl ? -1 : 1;

      const lines = rects.map((rect) => ({
        l: rect.left - base.left,
        r: rect.right - base.left,
        y: rect.top - base.top + rect.height * 0.56,
      }));

      const first = lines[0];
      moving.a = first ? (moving.rtl ? first.r : first.l) : 24;
      moving.b = first ? (moving.rtl ? first.l : first.r) : 40;

      if (!state.current.strike || !first) {
        moving.to = walk(tick, COUNT);
      } else {
        const points: P[] = [];
        const [hx, hy] = tick[2];
        const slope = ((wiggle % 7) - 3) * 0.55;
        const over = 5 + (wiggle % 4); // the hand is never quite straight

        lines.forEach((line, i) => {
          const there = i % 2 === 0;
          const start = there === way > 0 ? line.l : line.r;
          const end = there === way > 0 ? line.r : line.l;
          const w = there ? way : -way;
          const x0 = i ? start - w * 3 : start - way * 2;
          const x1 = end + w * over;
          const steps = 26;

          if (!i)
            for (let step = 1; step <= 12; step++) {
              const t = step / 12;
              const rest = 1 - t;
              const up = moving.rtl ? 3 : -3.2;
              const entry: P = moving.rtl ? [hx - 3, hy - up] : [hx + 3.4, hy + up];
              const record: P = [x0 - way * 6, line.y];

              points.push([
                rest ** 3 * hx + 3 * rest * rest * t * entry[0] + 3 * rest * t * t * record[0] + t ** 3 * x0,
                rest ** 3 * hy +
                  3 * rest * rest * t * entry[1] +
                  3 * rest * t * t * record[1] +
                  t ** 3 * line.y,
              ]);
            }
          else {
            const [px, py] = points[points.length - 1];

            for (let step = 1; step <= 10; step++) {
              const angle = Math.PI * (step / 10);

              points.push([
                px + (x0 - px) * (step / 10) - w * 7 * Math.sin(angle),
                py + (line.y - py) * (0.5 - Math.cos(angle) / 2),
              ]);
            }
          }

          for (let step = 1; step <= steps; step++) {
            const t = step / steps;

            points.push([
              x0 + (x1 - x0) * t,
              line.y +
                slope * (t - 0.5) * 2 +
                Math.sin(t * 5 + wiggle) * 0.7 * Math.sin(Math.PI * t) +
                (i ? 0 : (moving.own[Math.round(t * 24)] ?? 0)),
            ]);
          }
        });

        moving.to = [...walk(tick, TICKED), ...walk([tick[2], ...points], COUNT - TICKED + 1).slice(1)];
      }

      moving.spans = [...words.querySelectorAll<HTMLElement>('[data-w]')].map((target) => {
        target.style.transform = '';
        const rect = target.getBoundingClientRect();

        return {
          el: target,
          x: rect.left - base.left + rect.width / 2,
          y: rect.top - base.top + rect.height / 2,
        };
      });
    };

    const paint = () => {
      const lag = 1.15;
      const most = moving.p * (1 + lag);
      let d = '';
      let head: P = [0, 0];
      const swing = state.current.strike ? moving.ring : 0;

      for (let i = 0; i < COUNT; i++) {
        const t = i / (COUNT - 1);
        const progress = Math.min(1, Math.max(0, most - lag * (1 - t)));
        const eased = progress * progress * (3 - 2 * progress);
        const [ax, ay] = moving.from[i];
        const [bx, by] = moving.to[i];
        const far = i >= TICKED ? Math.sin((Math.PI * (i - TICKED)) / (COUNT - TICKED - 1)) : 0;
        const x = ax + (bx - ax) * (t > 0.98 ? progress : eased);
        const y = ay + (by - ay) * eased + swing * far;

        d += !i
          ? `M${x.toFixed(2)} ${y.toFixed(2)}`
          : `Q${head[0].toFixed(2)} ${head[1].toFixed(2)} ${((head[0] + x) / 2).toFixed(2)} ${((head[1] + y) / 2).toFixed(2)}`;

        head = [x, y];
      }

      path.current!.setAttribute(
        'd',
        `${d}L${head[0].toFixed(2)} ${head[1].toFixed(2)}${moving.p <= 0.001 ? 'Z' : ''}`,
      );

      path.current!.style.strokeWidth = (1.6 + 0.3 * Math.min(1, moving.p * 3)).toFixed(2);
      element.toggleAttribute('data-ink', moving.p > 0.02);
      const run = Math.abs(moving.v) > 0.05 || !!moving.hand?.moved;

      for (const span of moving.spans) {
        const dx = head[0] - span.x;
        const near = run && Math.abs(head[1] - span.y) < 14 ? Math.exp(-((dx / 26) ** 2)) : 0;

        const past =
          state.current.strike && (moving.rtl ? head[0] < span.x : head[0] > span.x) && moving.p > 0.1;

        span.el.toggleAttribute('data-past', past || (moving.p > 0.96 && state.current.strike));

        span.el.style.transform =
          near > 0.03
            ? `translateY(${(near * 3).toFixed(2)}px) rotate(${(near * (dx > 0 ? -2 : 2)).toFixed(2)}deg)`
            : '';
      }
    };

    const frame = (ms: number) => {
      let dt = Math.min(0.04, moving.last ? (ms - moving.last) / 1000 : 0.016) * feel().pace;
      moving.last = ms;
      const h0 = moving.hand?.moved ? moving.hand : null;
      const rest = state.current.on ? 1 : 0;
      const goal = h0 ? h0.p : moving.peek && !state.current.disabled ? (rest ? 0.965 : 0.075) : rest;
      const soft = 1 - 0.5 * feel().bounce;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        const before = moving.p;
        const stiffness = h0 ? 900 : 95;
        const damping = h0 ? 58 : 17.5;
        moving.v += ((goal - moving.p) * stiffness - moving.v * damping) * h;
        moving.p += moving.v * h;

        if (moving.p > 1) {
          moving.p = 1;
          moving.vr += Math.min(130, moving.v * 70);
          moving.v = 0;
        }

        if (moving.p < 0) {
          moving.p = 0;
          moving.v = 0;
        }

        if (before < 0.9 && moving.p >= 0.9 && !h0) moving.vr += 60;
        moving.vr += (-moving.ring * 1500 - moving.vr * 13 * soft) * h;
        moving.ring += moving.vr * h;
      }

      if (
        !h0 &&
        Math.abs(goal - moving.p) < 0.0015 &&
        Math.abs(moving.v) < 0.02 &&
        Math.abs(moving.ring) < 0.05 &&
        Math.abs(moving.vr) < 2
      ) {
        moving.p = goal;
        moving.v = moving.ring = moving.vr = 0;
        moving.raf = 0;
        moving.last = 0;
        paint();
        return;
      }

      paint();
      moving.raf = requestAnimationFrame(frame);
    };

    go.current = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches && !moving.hand?.moved) {
        moving.p = state.current.on ? 1 : 0;
        moving.v = moving.ring = moving.vr = 0;
        paint();
        return;
      }

      if (!moving.raf) {
        moving.last = 0;
        moving.raf = requestAnimationFrame(frame);
      }
    };

    /* The hand. */
    const down = (event: PointerEvent) => {
      if (event.button || state.current.disabled || !state.current.strike) return;

      moving.hand = {
        x: event.clientX,
        y: event.clientY,
        from: moving.p,
        moved: false,
        p: moving.p,
      };
    };

    const move = (event: PointerEvent) => {
      const point = moving.hand;
      if (!point) return;
      const way = moving.rtl ? -1 : 1;
      const dx = (event.clientX - point.x) * way;

      if (!point.moved) {
        if (Math.abs(dx) < 7 || Math.abs(event.clientY - point.y) > Math.abs(dx)) return;
        if (state.current.on ? dx > 0 : dx < 0) return;
        point.moved = true;
        element.setPointerCapture(event.pointerId);
        element.dataset.pull = '';
        if (!state.current.on) moving.own = [];
      }

      const base = svg.current!.getBoundingClientRect();
      const long = Math.max(30, Math.abs(moving.b - moving.a));

      if (state.current.on) point.p = Math.min(1, Math.max(0, 1 + dx / (long + 20)));
      else {
        const x = event.clientX - base.left;
        const along = ((x - moving.a) * way) / long;

        const alongTick =
          ((x - (moving.rtl ? 4.25 : 19.75)) * way) / (Math.abs(moving.b - (moving.rtl ? 4.25 : 19.75)) + 6);

        point.p = Math.min(1, Math.max(0, alongTick / 2.15));
        if (alongTick >= 0.97) point.p = 1;
        if (along >= 0 && along <= 1) {
          const mid = moving.to[TICKED + 4]?.[1] ?? 12;
          const lean = Math.max(-6, Math.min(6, (event.clientY - base.top - mid) * 0.7));
          const index = Math.round(along * 24);
          for (let i = 0; i <= index; i++) moving.own[i] ??= lean;
          moving.own[index] = lean;
          for (let i = index + 1; i <= 24; i++) moving.own[i] = lean;
          plan.current();
        }
      }

      go.current();
    };

    const up = () => {
      const point = moving.hand;
      moving.hand = null;
      if (!point?.moved) return;
      delete element.dataset.pull;
      moving.skip = true;

      setTimeout(() => {
        moving.skip = false;
      });

      const now = state.current.on;
      const yes = now ? point.p > 0.72 : point.p > 0.27;
      if (yes !== now) state.current.onDone(yes);
      go.current();
    };

    const click = (event: Event) => {
      if (moving.skip) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      moving.peek = event.type === 'pointerenter';
      go.current();
    };

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('click', click, true);
    element.addEventListener('pointerenter', over);
    element.addEventListener('pointerleave', over);

    const look = () => {
      if (moving.raf) return;
      plan.current();
      paint();
    };

    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(words);
    resizeObserver.observe(element);
    const corners = new MutationObserver(look);
    corners.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    look();
    element.dataset.live = '';

    return () => {
      cancelAnimationFrame(moving.raf);
      moving.raf = 0;
      resizeObserver.disconnect();
      corners.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('click', click, true);
      element.removeEventListener('pointerenter', over);
      element.removeEventListener('pointerleave', over);
    };
  }, [id, strike]);

  useIsoLayoutEffect(() => {
    const moving = movingRef.current;

    if (!moving.begun) {
      moving.begun = true;
      return;
    }

    if (!on) {
      /* the next line is a new one */
      if (!moving.hand) moving.own = [];
    }

    plan.current();
    go.current();
  }, [on]);

  return (
    <svg ref={svg} className="pkm-todo-line" aria-hidden="true" width="24" height="24">
      <path
        ref={path}
        d={
          on
            ? 'M4.5 12.75L9.75 18L19.75 6.25'
            : 'M12 4.25H16A3.75 3.75 0 0 1 19.75 8V16A3.75 3.75 0 0 1 16 19.75H8A3.75 3.75 0 0 1 4.25 16V8A3.75 3.75 0 0 1 8 4.25Z'
        }
      />
    </svg>
  );
}
