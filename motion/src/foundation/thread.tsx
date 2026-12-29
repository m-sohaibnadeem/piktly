import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { feel } from './springs';
import { createEye, sight } from './eye';
import { flatten, lengthOf, spread } from './path';

/**
 * Thread: one line that is pulled out of the old drawing and into the new one. Change `d` and it goes. It
 * is never bent out of shape on the way, and it can change its mind at any point.
 */
export const LOOP = 'loop'; // instead of a path: the thread keeps running, for work in progress

const HEIGHT = 0.25; // every point on a track is this far from the next, so distance is just an index
const cache = new Map<string, number[]>();

/**
 * Measures a line once. Done here and not with getPointAtLength, which takes hundreds of milliseconds on a
 * slow phone.
 */
export function points(d: string) {
  let out = cache.get(d);

  if (!out) {
    const fine = flatten(d);
    out = spread(fine, Math.max(1, Math.round(lengthOf(fine) / HEIGHT)) + 1);
    cache.set(d, out);
  }

  return out;
}

/** A figure of eight that slowly turns, so no lap is the same as the last. */
const eight = (angle: number) => {
  const x = 9 * Math.sin(angle);
  const y = 5.6 * Math.sin(2 * angle);
  const a = angle * 0.09 - 0.5;
  return [12 + x * Math.cos(a) - y * Math.sin(a), 12 + x * Math.sin(a) + y * Math.cos(a)];
};

const SPAN = 158;
const SPEED = 118; // length of the running thread, and how far it goes in a second

/** Adds a curve to a track, evenly spaced. */
function lay(track: number[], at: (t: number) => number[], from: number, to: number, step: number) {
  let x = track[track.length - 2];
  let y = track[track.length - 1];
  let gone = 0;

  for (let t = from; t <= to; t += step) {
    const [nx, ny] = at(t);
    let d = Math.hypot(nx - x, ny - y);

    while (gone + d >= HEIGHT) {
      const share = (HEIGHT - gone) / d;
      x += (nx - x) * share;
      y += (ny - y) * share;
      track.push(x, y);
      d = Math.hypot(nx - x, ny - y);
      gone = 0;
    }

    gone += d;
    x = nx;
    y = ny;
  }
}

/**
 * The way over: leaves in the direction the thread was going, arrives in the direction the next line starts.
 */
function bridge(track: number[], next: number[]) {
  const count = track.length;
  const k = Math.min(count - 2, 12);
  const x0 = track[count - 2];
  const y0 = track[count - 1];
  const [x1, y1] = next;
  let ax = x0 - track[count - 2 - k];
  let ay = y0 - track[count - 1 - k];
  const distance = Math.hypot(ax, ay) || 1;
  const j = Math.min(12, next.length - 2);
  let bx = next[j] - x1;
  let by = next[j + 1] - y1;
  const endLength = Math.hypot(bx, by) || 1;
  const reach = Math.max(9, Math.hypot(x1 - x0, y1 - y0) * 1.15);
  ax *= reach / distance;
  ay *= reach / distance;
  bx *= reach / endLength;
  by *= reach / endLength;

  lay(
    track,
    (t) => {
      const t2 = t * t;
      const t3 = t2 * t;
      const a = 2 * t3 - 3 * t2 + 1;
      const b = t3 - 2 * t2 + t;
      const c = -2 * t3 + 3 * t2;
      const d = t3 - t2;
      return [a * x0 + b * ax + c * x1 + d * bx, a * y0 + b * ay + c * y1 + d * by];
    },
    0,
    1,
    0.01,
  );
}

function draw(track: number[], a: number, b: number) {
  const at = (s: number) => {
    const i = Math.max(0, Math.min(track.length / 2 - 1.001, s));
    const count = Math.floor(i);
    const share = i - count;

    return (
      (track[count * 2] + (track[count * 2 + 2] - track[count * 2]) * share).toFixed(2) +
      ' ' +
      (track[count * 2 + 1] + (track[count * 2 + 3] - track[count * 2 + 1]) * share).toFixed(2)
    );
  };

  let d = 'M' + at(a);

  for (let i = Math.floor(a) + 1; i < b; i += 2)
    d += 'L' + track[i * 2].toFixed(2) + ' ' + track[i * 2 + 1].toFixed(2);

  return d + 'L' + at(b);
}

const startLoop = () => {
  const values = [...eight(0.4)];
  lay(values, eight, 0.4, 7.4, 0.02);
  return values;
};

const still = (d: string) => (d === LOOP ? draw(startLoop(), 0, SPAN) : d);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const out = (t: number) => 1 - (1 - t) ** 3;
const soft = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/* Flowing: for numbers under a finger. */
const COUNT = 56;

const PULL = 1500;
const DRAG = 68;

const closed = (values: number[]) =>
  Math.hypot(values[0] - values[values.length - 2], values[1] - values[values.length - 1]) < 1;

const flip = (values: number[]) => {
  const list: number[] = [];
  for (let i = values.length - 2; i >= 0; i -= 2) list.push(values[i], values[i + 1]);
  return list;
};

const turn = (values: number[], by: number) => {
  const list: number[] = [];
  const count = values.length / 2 - 1;

  for (let i = 0; i <= count; i++) {
    const j = ((i + by) % count) * 2;
    list.push(values[j], values[j + 1]);
  }

  return list;
};

/** A line has no front, and a ring has no start: finds the way round in which the points travel least. */
function match(from: number[], to: number[], resting: boolean) {
  const spinFrom = resting && closed(from) && !closed(to);
  const base = spinFrom ? from : to;
  const other = spinFrom ? to : from;
  let best = base;
  let least = Infinity;

  for (const way of [base, flip(base)])
    for (let by = 0; by < (closed(base) ? COUNT - 1 : 1); by += 2) {
      const values = by ? turn(way, by) : way;
      let sum = 0;
      for (let i = 0; i < values.length && sum < least; i++) sum += (values[i] - other[i]) ** 2;

      if (sum < least) {
        least = sum;
        best = values;
      }
    }

  return spinFrom ? [best, to] : [from, best];
}

const poly = (item: ArrayLike<number>) => {
  let d = '';

  for (let i = 0; i < item.length; i += 2)
    d += (i ? 'L' : 'M') + item[i].toFixed(2) + ' ' + item[i + 1].toFixed(2);

  return d;
};

type State = {
  d: string;
  track: number[];
  a: number;
  b: number;
  /** Speed of each point, while flowing. */
  v?: number[];
};

export type ThreadProps = {
  d: string;
  viewBox?: string;
  width?: number;
  height?: number;
  /** In units of the viewBox. */
  stroke?: number;
  /** Seconds. */
  time?: number;
  delay?: number;
  /** Draw it when it first appears. */
  enter?: boolean;
  /**
   * For values that follow a finger: bend straight to the new line instead of being pulled into it. Also
   * used when changes come very fast.
   */
  live?: boolean;
  /** Where a line that appears while flowing comes from. */
  born?: { d: string; dx: number };
  /** Put on the svg as data-act once the thread has landed. */
  act?: string;
  /** What it does then goes on and on. Out of sight it waits. */
  roams?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export function Thread({
  d,
  viewBox = '0 0 24 24',
  width = 24,
  height = 24,
  stroke = 1.75,
  time = 0.66,
  delay = 0,
  enter,
  live,
  born,
  act,
  roams,
  className,
  style,
  children,
}: ThreadProps) {
  const path = useRef<SVGPathElement>(null);
  const thread = useRef<State | null>(null);
  const first = useRef(d);
  const svg = useRef<SVGSVGElement>(null);
  const changed = useRef(-1e4);
  const blank = useRef(false);

  useLayoutEffect(() => {
    const pathElement = path.current!;
    const root = svg.current!;
    const was = thread.current;
    const loop = d === LOOP;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const land = () => {
      if (act) root.dataset.act = act;
    };

    const at = performance.now();
    const flowing = live !== undefined && (live || !!was?.v || at - changed.current < 170);
    changed.current = at;

    if (!d) {
      thread.current = null;
      blank.current = true;
      pathElement.setAttribute('d', '');
      delete root.dataset.act;
      return;
    }

    const fresh = !loop && !was && (enter || blank.current);
    blank.current = false;

    if (flowing && !calm && !loop && (born || (was && was.d !== d))) {
      const seen = was
        ? was.v
          ? was.track
          : spread(was.track.slice(Math.floor(was.a) * 2, Math.ceil(was.b) * 2 + 2), COUNT)
        : spread(points(born!.d), COUNT).map((count, i) => (i % 2 ? count : count + born!.dx));

      const [values, to] = match(seen, spread(points(d), COUNT), !was?.v);
      const list = [...values];
      const otherValues = was?.v ? [...was.v] : list.map(() => 0);
      thread.current = { d, track: list, a: 0, b: COUNT - 1, v: otherValues };

      const step = (h: number) => {
        for (let i = 0; i < list.length; i++) {
          otherValues[i] += ((to[i] - list[i]) * PULL - otherValues[i] * DRAG) * h;
          list[i] += otherValues[i] * h;
        }
      };

      step(0.004);
      step(0.004);
      pathElement.setAttribute('d', poly(list));
      let raf = 0;
      let last = 0;

      const frame = (ms: number) => {
        let dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.008);
        last = ms;
        for (; dt > 0; dt -= 0.004) step(Math.min(dt, 0.004));
        let far = 0;

        for (let i = 0; i < list.length; i++)
          far = Math.max(far, Math.abs(to[i] - list[i]), Math.abs(otherValues[i]) / 60);

        if (far < 0.05) {
          thread.current = { d, track: points(d), a: 0, b: points(d).length / 2 - 1 };
          pathElement.setAttribute('d', d);
          return;
        }

        pathElement.setAttribute('d', poly(list));
        raf = requestAnimationFrame(frame);
      };

      raf = requestAnimationFrame(frame);
      return () => cancelAnimationFrame(raf);
    }

    if ((!was && !fresh) || was?.d === d || calm) {
      const track = loop ? startLoop() : points(d);
      thread.current = { d, track, a: 0, b: loop ? SPAN : track.length / 2 - 1 };
      pathElement.setAttribute('d', still(d));
      land();
      if (!loop || calm) return;
    }

    const old = was && was.d !== d ? was : null;

    if (fresh) {
      thread.current = { d, track: points(d), a: 0, b: 0 };
      pathElement.setAttribute('d', '');
    }

    let currentThread = thread.current!;
    const ran = was?.d === LOOP;
    let len = 0;
    let gap = 0;
    let phase = 0.4;

    if (old) {
      delete root.dataset.act;

      let track = old.v
        ? spread(old.track, Math.max(2, Math.round(lengthOf(old.track) / HEIGHT)))
        : old.track.slice(Math.floor(old.a) * 2, Math.ceil(old.b) * 2 + 2);

      len = track.length / 2 - 1;

      if (loop) {
        const count = track.length;
        const x = track[count - 2] - 12;
        const y = track[count - 1] - 12;
        phase = x > 0 ? (y > 0 ? 0.9 : 2.2) : y > 0 ? 5.4 : 4;
        const go = [...eight(phase)];
        lay(go, eight, phase, phase + 0.6, 0.02);
        bridge(track, go);
      } else {
        const to = points(d);
        bridge(track, to);
        gap = track.length / 2 - 1;
        track = track.concat(to);
      }

      currentThread = thread.current = { d, track, a: 0, b: len };
      pathElement.setAttribute('d', draw(track, 0, len));
    }

    if (loop) {
      if (!old) phase = 7.4;
      else gap = currentThread.track.length / 2 - 1;
    }

    let raf = 0;
    let start = 0;
    let last = 0;
    let speed = old ? 0 : SPEED;
    const total = currentThread.track.length / 2 - 1;

    const frame = (ms: number) => {
      start ||= ms;
      const t = Math.max(0, (ms - start) / 1000 - (loop ? 0 : delay));
      const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0);
      last = ms;

      if (loop) {
        /* It hurries and lingers a little, as thoughts do. */
        speed += (SPEED * (1 + 0.45 * Math.sin(t * 2.3)) - speed) * Math.min(1, dt * 6);

        currentThread.b += speed * dt * (old ? 1 + 1.6 * Math.exp(-t * 3) : 1);
        const span = SPAN + (len && old ? (len - SPAN) * Math.exp(-t * 4) : 0);
        currentThread.a = Math.max(currentThread.a, currentThread.b - span);

        while (currentThread.b + 8 > currentThread.track.length / 2) {
          lay(currentThread.track, eight, phase, phase + 0.3, 0.02);
          phase += 0.3;
        }

        if (currentThread.a > 4000) {
          const cut = Math.floor(currentThread.a) - 10;
          currentThread.track.splice(0, cut * 2);
          currentThread.a -= cut;
          currentThread.b -= cut;
        }
      } else {
        const progress = t / time;

        if (fresh && !progress) {
          raf = requestAnimationFrame(frame);
          return;
        }

        // The old icon is pulled out first, a short end crosses over, then the new one is written.
        currentThread.b =
          len +
          (total - len) *
            (fresh
              ? soft(clamp(progress))
              : ran
                ? 0.14 * out(progress) + 0.86 * inOut(clamp((progress - 0.1) / 0.9))
                : inOut(clamp((progress - 0.16) / 0.84)));

        currentThread.a = Math.min(
          Math.max(0, currentThread.b - 3),
          gap * soft(clamp(progress / (ran ? 0.6 : 0.72))),
        );

        if (progress >= 1) {
          pathElement.setAttribute('d', d);
          land();
          return;
        }
      }

      pathElement.setAttribute('d', draw(currentThread.track, currentThread.a, currentThread.b));
      raf = eye ? eye.next(frame) : requestAnimationFrame(frame);
    };

    const eye = loop ? createEye(root) : null;
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      eye?.end();
    };
  }, [d]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () =>
      roams ? sight(svg.current!, (seen) => svg.current?.toggleAttribute('data-away', !seen)) : undefined,
    [roams],
  );

  return (
    <svg
      ref={svg}
      className={className}
      style={style}
      width={width}
      height={height}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g>
        <path ref={path} d={enter ? '' : still(first.current)} />
      </g>
      {children}
    </svg>
  );
}
