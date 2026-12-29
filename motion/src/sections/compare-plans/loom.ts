import { createEye } from '../../foundation/eye';
import { SHAPES } from '../../foundation/ink';
import { flatten } from '../../foundation/path';
import { feel } from '../../foundation/springs';

/** What a thread does at a row: ties itself into a tick, goes by, or leaves room for a word. */
export type Mark = 'tick' | 'none' | 'word';

export type Warp = { x: number; marks: Mark[] };

export type Cloth = {
  /** Where the threads begin and end, and where the middle of each row is. */
  top: number;
  bottom: number;
  rows: number[];
  warps: Warp[];
};

type Bit = {
  d: string;
  from: number;
  long: number;
  row: number;
  ink?: SVGPathElement;
  tick?: SVGPathElement;
};

type Line = {
  x: number;
  bits: Bit[];
  /** How long it is when it arrives at each row, and how low that is. */
  stops: number[];
  all: number;
  /** How far it is drawn, and how fast that changes. */
  long: number;
  v: number;
  to: number;
  wait: number;
  /** The loose end: how much there is of it, and how far it swings out. */
  loose: number;
  looseV: number;
  swing: number;
  swingV: number;
  side: number;
  tail?: SVGPathElement;
};

const KNOT = flatten(SHAPES.knot).map((value) => (value - 12) * 1.2);
/** The tick in it, which is said a little louder than the thread. */
const TICK = flatten('M4.75 12.4L9.5 17.25L18.75 6.5').map((value) => (value - 12) * 1.2);
/** How much room a word needs above and below its middle. */
const ROOM = 16;
const NS = 'http://www.w3.org/2000/svg';

const pathOf = (dots: number[]) =>
  dots.reduce((all, value, i) => all + (i % 2 ? ' ' : i ? 'L' : 'M') + value.toFixed(1), '');

const lengthOf = (dots: number[]) => {
  let long = 0;
  for (let i = 2; i < dots.length; i += 2)
    long += Math.hypot(dots[i] - dots[i - 2], dots[i + 1] - dots[i - 1]);
  return long;
};

/** Threads that hang down through a table. Each can let go at a row, and be tied again. */
export function createLoom(svg: SVGSVGElement, foot: HTMLElement, onEnd?: () => void) {
  const eye = createEye(svg);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let lines: Line[] = [];
  let cloth: Cloth | null = null;
  let last = 0;
  let runs = false;
  let hung = 0;
  const weight = { x: 0, v: 0, a: 0, av: 0, set: false };

  const add = (d: string, name?: string) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    if (name) path.setAttribute(name, '');
    svg.append(path);
    return path;
  };

  const hold = (x: number) => {
    const wide = foot.offsetWidth / 2;
    const all = svg.clientWidth;
    return Math.max(wide, Math.min(all - wide, x));
  };

  const paint = () => {
    for (const line of lines) {
      let y = cloth!.top;

      for (const bit of line.bits) {
        const long = Math.max(0, Math.min(bit.long, line.long - bit.from));
        bit.ink!.setAttribute('stroke-dasharray', `${long.toFixed(1)} 9999`);
        bit.ink!.style.visibility = long < 0.3 ? 'hidden' : '';
        bit.tick?.setAttribute('stroke-dasharray', `${Math.max(0, long - bit.long * 0.2).toFixed(1)} 9999`);
        if (bit.tick) bit.tick.style.visibility = long < bit.long * 0.2 + 0.3 ? 'hidden' : '';
        if (long > 0.3) y = bit.ink!.getPointAtLength(long).y;
      }

      const k = Math.max(0, line.loose);
      const side = line.side * (0.55 + line.swing);

      line.tail!.setAttribute(
        'd',
        `M${line.x} ${y.toFixed(1)}c0 ${(12 * k).toFixed(1)} ${(side * 15 * k).toFixed(1)} ${(5 * k).toFixed(1)} ${(side * 13 * k).toFixed(1)} ${(18 * k).toFixed(1)}`,
      );

      line.tail!.style.visibility = k < 0.05 ? 'hidden' : '';
    }

    foot.style.transform = `translateX(${(weight.x - foot.offsetWidth / 2).toFixed(1)}px) rotate(${weight.a.toFixed(4)}rad)`;
  };

  const step = (h: number) => {
    let busy = false;

    for (const line of lines) {
      if (line.wait > 0) {
        line.wait -= h;
        busy = true;
        continue;
      }

      const far = line.to - line.long;
      /* It runs down with a speed of its own. When it lets go, it is quicker: nothing holds it any more. */
      const most = far > 0 ? 1500 : 2600;
      line.v += (Math.sign(far) * Math.min(most, Math.abs(far) * 11) - line.v) * Math.min(1, h * 16);
      line.long += line.v * h;
      const wish = line.to < line.all - 1 && Math.abs(far) < 60 ? 1 : 0;
      line.looseV += ((wish - line.loose) * 320 - line.looseV * 22) * h;
      line.loose += line.looseV * h;
      line.swingV += (-line.swing * 130 - line.swingV * 5 - (line.v < -400 ? 40 : 0)) * h;
      line.swing += line.swingV * h;

      if (
        Math.abs(far) > 0.2 ||
        Math.abs(line.v) > 4 ||
        Math.abs(wish - line.loose) > 0.01 ||
        Math.abs(line.swing) + Math.abs(line.swingV) > 0.02
      )
        busy = true;
    }

    /* The weight goes over to the other thread and swings there until it is still. */
    const x = hold(lines[hung]?.x ?? 0);
    const a = (x - weight.x) * 190 - weight.v * 24;
    weight.v += a * h;
    weight.x += weight.v * h;
    weight.av += (-a * 0.012 - weight.a * 95 - weight.av * 5.4) * h;
    weight.a = Math.max(-0.42, Math.min(0.42, weight.a + weight.av * h));
    return (
      busy ||
      Math.abs(x - weight.x) + Math.abs(weight.v) > 0.2 ||
      Math.abs(weight.a) + Math.abs(weight.av) > 0.004
    );
  };

  const frame = (ms: number) => {
    let dt = last ? Math.min(0.05, (ms - last) / 1000) * feel().pace : 0.016;
    last = ms;
    let busy = false;

    for (; dt > 1e-6; dt -= 0.004) busy = step(Math.min(dt, 0.004));
    paint();

    if (busy) eye.next(frame);
    else {
      runs = false;
      last = 0;
      onEnd?.();
    }
  };

  const rest = () => {
    for (const line of lines)
      Object.assign(line, {
        long: line.to,
        v: 0,
        wait: 0,
        loose: line.to < line.all - 1 ? 1 : 0,
        looseV: 0,
        swing: 0,
        swingV: 0,
      });

    Object.assign(weight, { x: hold(lines[hung]?.x ?? 0), v: 0, a: 0, av: 0 });
    paint();
  };

  const go = () => {
    if (!lines.length) return;
    if (calm.matches) rest();
    else if (!runs) {
      runs = true;
      eye.next(frame);
    }
  };

  return {
    /** The table has this size now. Threads that hang already stay where they are. */
    size(next: Cloth) {
      cloth = next;
      const old = lines;
      svg.replaceChildren();

      lines = next.warps.map(({ x, marks }, i) => {
        const bits: Bit[] = [];
        const stops: number[] = [];
        let dots = [x, next.top];
        let long = 0;

        const cut = (row: number) => {
          const own = lengthOf(dots);
          if (own > 0.5) bits.push({ d: pathOf(dots), from: long, long: own, row });
          long += own;
        };

        marks.forEach((mark, row) => {
          const y = next.rows[row];
          dots.push(x, y - ROOM);
          stops.push(long + lengthOf(dots) - 4);

          if (mark === 'word') {
            cut(-1);
            dots = [x, y + ROOM];
          } else if (mark === 'tick') {
            cut(-1);
            dots = [x, y - ROOM, ...KNOT.map((value, j) => value + (j % 2 ? y : x)), x, y + ROOM];
            cut(row);
            dots = [x, y + ROOM];
          }
        });

        dots.push(x, next.bottom);
        cut(-1);
        for (const bit of bits) add(bit.d, 'data-base');
        const before = old[i];

        return {
          x,
          bits,
          stops,
          all: long,
          long: before ? (before.long / before.all) * long : 0,
          v: 0,
          to: before ? (before.to / before.all) * long : 0,
          wait: before ? before.wait : i * 0.12,
          loose: before?.loose ?? 0,
          looseV: 0,
          swing: 0,
          swingV: 0,
          side: i % 2 ? -1 : 1,
        };
      });

      for (const line of lines) {
        for (const bit of line.bits) {
          bit.ink = add(bit.d);
          if (bit.row >= 0)
            bit.tick = add(
              pathOf(TICK.map((value, j) => value + (j % 2 ? next.rows[bit.row] : line.x))),
              'data-tick',
            );
        }

        line.tail = add('');
      }

      if (!weight.set || !runs) weight.x = hold(lines[hung]?.x ?? 0);
      weight.set = true;
      paint();
    },

    /**
     * `breaks` says at which row each thread lets go, or -1. `needs` are the rows that somebody asked for, and `at` is the
     * thread that the weight hangs on.
     */
    set({ breaks, needs, at, still }: { breaks: number[]; needs: Set<number>; at: number; still?: boolean }) {
      hung = at;

      lines.forEach((line, i) => {
        line.to = breaks[i] < 0 ? line.all : line.stops[breaks[i]];
        for (const { row, ink, tick } of line.bits)
          for (const path of [ink, tick]) path?.toggleAttribute('data-need', row >= 0 && needs.has(row));
      });

      if (still) rest();
      else go();
    },

    end() {
      eye.end();
      svg.replaceChildren();
    },
  };
}
