import { createString } from '../../foundation/string';
import { clamp } from '../../foundation/base';
import { lineOf, shorten } from './peaks';

/** The sound as one line. It is a string: you can take hold of it anywhere and pull. */
export type Mode = 'time' | 'speed' | 'volume';

export type Mood = 'off' | 'on' | 'wait' | 'broken';

export type TapeParts = {
  svg: SVGSVGElement;
  past: SVGPathElement;
  next: SVGPathElement;
  tail: SVGPathElement;
  cutA: SVGRectElement;
  cutB: SVGRectElement;
  point: HTMLElement;
  tag: HTMLElement;
  beads: SVGPathElement;
  /** How loud it is right now. */
  level: () => number;
  /** Where it is in what `mode` measures, from 0 to 1. Less than 0 is at home, in the button. */
  at: () => number;
};

export const TALL = 92;
const MID = 40;
const STEP = 3.5;
const ROOM = 29;
export const HOME = -42;
type Spring = { v: number; s: number };

const pull = (spring: Spring, to: number, k: number, c: number, dt: number) => {
  spring.s += ((to - spring.v) * k - spring.s * c) * dt;
  spring.v += spring.s * dt;
};

export function createTape(tapeParts: TapeParts) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const string = createString(48, { speed: 260, damp: 6.5 });
  let W = 0;
  let n = 0;
  let peaks: readonly number[] | undefined;
  let marks: number[] = [];
  let high = new Float32Array(0);
  let mode: Mode = 'time';
  let was: Mode = 'time';
  let mood: Mood = 'off';
  let raf = 0;
  let last = 0;
  let t = 0;
  let dead = false;
  let values = new Float32Array(0);
  let data = new Float32Array(0);
  const px: Spring = { v: HOME, s: 0 };
  const turn: Spring = { v: 1, s: 0 };
  const enter: Spring = { v: 0, s: 0 };
  const run: Spring = { v: 0, s: 0 };
  const torn: Spring = { v: 0, s: 0 };
  const over: Spring = { v: 0, s: 0 };
  const wait: Spring = { v: 0, s: 0 };
  let hover = -1;
  let hx = 0;
  let held: { x: number; y: number } | null = null;
  let bend = 0;
  let loud = 0;
  let from = 0;
  let gap = 0;

  const plan = () => {
    n = Math.max(8, Math.round(W / STEP) + 1);
    values = new Float32Array(n);
    data = new Float32Array(n);
    high = shorten(peaks, n);

    /* The line takes a breath where a chapter begins. */
    for (const mark of marks) {
      const j = Math.round(mark * (n - 1));
      if (j > 0) for (const i of [-1, 0, 1]) if (high[j + i] !== undefined) high[j + i] *= i ? 0.4 : 0;
    }
  };

  /**
   * What the line looks like at `u`, from 0 to 1, for each thing it measures: how far along, and how high.
   */
  const shape = (message: Mode, i: number): [number, number] => {
    const u = i / (n - 1);
    if (message === 'speed') return [(1.5 * u - 0.5 * u * u) * W, 8.5];
    if (message === 'volume') return [u * W, 1 + u * 21];
    return [u * W, 0.9 + high[i] * ROOM];
  };

  const target = () => {
    const a = tapeParts.at();
    return a < 0 ? HOME : a * W;
  };

  const ease = (dt: number) => {
    if (held) {
      px.s = 0;
      px.v += (clamp(held.x, 0, W) - px.v) * Math.min(1, dt * 60);
    } else pull(px, target(), 300, 31, dt);

    pull(turn, 1, 95, 19, dt);
    pull(enter, 1, 26, 10, dt);
    pull(run, mood === 'on' ? 1 : 0, 160, 24, dt);
    pull(torn, mood === 'broken' ? 1 : 0, mood === 'broken' ? 150 : 210, mood === 'broken' ? 11 : 26, dt);
    pull(over, hover >= 0 && !held ? 1 : 0, 240, 30, dt);
    pull(wait, mood === 'wait' ? 1 : 0, 90, 19, dt);
    if (hover >= 0) hx += (hover - hx) * Math.min(1, dt * 26);
    bend += ((held ? clamp((held.y - MID) * 0.72, -32, 32) : 0) - bend) * Math.min(1, dt * 34);
    const l = mood === 'on' ? tapeParts.level() : 0;
    loud += (l - loud) * Math.min(1, dt * (l > loud ? 40 : 12));
  };

  /** How far the whole string hangs away from its place at `x`. */
  const sag = (x: number) => {
    if (held) {
      const at = clamp(held.x, 8, W - 8);
      return bend * (x < at ? x / at : (W - x) / (W - at));
    }

    return string.at(x / W);
  };

  const paint = () => {
    if (!W) return;
    const spread = turn.v * (W + 110);
    const front = enter.v * (W + 90);

    for (let i = 0; i < n; i++) {
      let [x, a] = shape(mode, i);

      if (turn.v < 0.999) {
        const k = clamp((spread - Math.abs((i / (n - 1)) * W - from)) / 90, 0, 1);
        const e = k * k * (3 - 2 * k);
        const [x0, a0] = shape(was, i);
        x = x0 + (x - x0) * e;
        a = a0 + (a - a0) * e;
      }

      a *= clamp((front - x) / 80, 0, 1);
      const d = x - px.v;

      if (mode === 'time') {
        /* What has been played stands up, what is to come lies lower. */
        a *= 0.74 + 0.26 * clamp(0.5 - d / 26, 0, 1);

        a *= 1 + loud * run.v * 0.55 * Math.exp(-(d * d) / 700);
      }

      if (over.v > 0.01) a *= 1 + over.v * 0.3 * Math.exp(-((x - hx) ** 2) / 900);
      let y = MID + (i % 2 ? 1 : -1) * Math.min(a, 34) * (i === 0 || i === n - 1 ? 0 : 1) + sag(x);

      if (wait.v > 0.01 && d > 0)
        y += wait.v * 4.5 * Math.sin(d / 13 - t * 9) * Math.min(1, d / 40) * Math.exp(-d / 260);
      if (torn.v > 0.001) {
        const f = Math.abs(x - gap);
        y += torn.v * 26 * Math.exp(-f / 24);
        x += (x < gap ? -1 : 1) * torn.v * 7 * Math.exp(-f / 30);
      }

      values[i] = x;
      data[i] = y;
    }

    const d = lineOf(values, data, n);
    tapeParts.past.setAttribute('d', d);
    tapeParts.next.setAttribute('d', d);
    tapeParts.tail.setAttribute('d', `M${HOME + 14} ${MID}H0`);
    const x = px.v;
    const c = Math.max(0, x);
    tapeParts.cutA.setAttribute('width', String(Math.max(0, c + 40)));
    tapeParts.cutB.setAttribute('x', c.toFixed(2));

    const y =
      MID +
      (x > 0 ? sag(clamp(x, 0, W)) : 0) +
      (torn.v > 0.01 ? torn.v * 40 : 0) -
      loud * run.v * 1.5 * Math.sin(t * 34);

    tapeParts.point.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(held ? 1.35 : 1 + loud * run.v * 0.5).toFixed(3)})`;
    tapeParts.tag.style.transform = `translate(${clamp(held ? held.x : hx, 26, Math.max(26, W - 26)).toFixed(1)}px, 0)`;

    tapeParts.beads.setAttribute(
      'd',
      marks
        .filter((mark) => mark > 0)
        .map((mark) => {
          const bx = mark * W;
          return `M${bx.toFixed(1)} ${(MID + sag(bx)).toFixed(1)}h.01`;
        })
        .join(''),
    );

    tapeParts.beads.style.opacity = String(
      mode === 'time'
        ? clamp(turn.v * 1.5 - 0.5, 0, 1) * clamp(enter.v * 3 - 2, 0, 1)
        : clamp(1 - turn.v * 3, 0, 1),
    );

    tapeParts.svg.toggleAttribute('data-torn', torn.v > 0.4);
  };

  const quiet = () =>
    mood !== 'on' &&
    mood !== 'wait' &&
    !held &&
    string.still &&
    [
      [px, target()],
      [turn, 1],
      [enter, 1],
      [run, 0],
      [torn, mood === 'broken' ? 1 : 0],
      [over, hover >= 0 ? 1 : 0],
      [wait, 0],
    ].every(
      ([s, to]) => Math.abs((s as Spring).v - (to as number)) < 0.004 && Math.abs((s as Spring).s) < 0.05,
    ) &&
    (hover < 0 || Math.abs(hover - hx) < 0.2) &&
    loud < 0.004;

  const jump = () => {
    px.v = held ? clamp(held.x, 0, W) : target();
    turn.v = enter.v = 1;
    run.v = 0;
    torn.v = mood === 'broken' ? 1 : 0;
    over.v = 0;
    wait.v = 0;
    for (const spring of [px, turn, enter, run, torn, over, wait]) spring.s = 0;
    string.rest();
    loud = 0;
    if (hover >= 0) hx = hover;
    bend = held ? clamp((held.y - MID) * 0.72, -32, 32) : 0;
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead) return;
    if (still.matches) {
      jump();
      paint();
      if (mood === 'on') raf = requestAnimationFrame(frame);
      return;
    }

    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;
    t += dt;
    if (!held) string.run(dt);
    for (; dt > 0; dt -= 0.004) ease(Math.min(0.004, dt));
    paint();

    if (quiet()) {
      last = 0;
      return;
    }

    raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  };

  return {
    size(w: number) {
      const first = !W;
      if (w === W) return;
      W = w;
      plan();
      if (first) px.v = target();
      if (still.matches) jump();
      paint();
      wake();
    },

    sound(list: readonly number[] | undefined, at: number[]) {
      peaks = list;
      marks = at;

      if (W) {
        plan();
        paint();
        wake();
      }
    },

    /** Runs out of the button for the first time. */
    enter(now = false) {
      if (now) enter.v = 1;
      wake();
    },

    set(message: Mood) {
      if (message === mood) return;
      if (message === 'on' && mood === 'off') string.kick(0.06, 420);
      if (message === 'broken') gap = clamp(px.v + 30, W * 0.2, W * 0.8);
      mood = message;
      wake();
    },

    turn(message: Mode) {
      if (message === mode) return;
      from = Math.max(0, px.v);
      was = mode;
      mode = message;
      turn.v = 0;
      turn.s = 0;
      hover = -1;
      wake();
    },

    hover(x: number) {
      if (hover < 0) hx = x;
      hover = x;
      wake();
    },

    leave() {
      hover = -1;
      wake();
    },

    hold(x: number, y: number) {
      if (!held) string.rest();
      held = { x, y };
      wake();
    },

    let() {
      if (!held) return;
      for (let i = 0; i <= string.n; i++) string.u[i] = sag((i / string.n) * W);
      held = null;
      bend = 0;
      wake();
    },

    /** A push along the string. */
    push(by: number) {
      string.kick(clamp(px.v / W, 0.08, 0.92), by);
      wake();
    },
    wake,
    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}
