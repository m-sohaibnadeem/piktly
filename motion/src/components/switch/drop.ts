/**
 * The knob is a drop. Its front goes first and its back comes after on a softer spring, so that it is
 * thrown over and catches up with itself.
 */
import { feel } from '../../foundation/springs';

export const W = 54;
export const H = 32;
const RADIUS = 12;
const A = 16;
const FAR = W - A * 2;
const COUNT = 25;
type Spring = { x: number; v: number; to: number; k: number; d: number };
const spring = (x: number, k: number, d: number): Spring => ({ x, v: 0, to: x, k, d });
const n2 = (value: number) => (Math.round(value * 100) / 100).toString();
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Two round ends and the skin around them. */
function skin(front: number, back: number, rf: number, rb: number): string {
  const d = Math.abs(front - back);
  const c = A;

  if (d < 0.02 || Math.abs(rf - rb) >= d) {
    const x = rf >= rb ? front : back;
    const r = Math.max(rf, rb);
    return `M${n2(x)} ${n2(c - r)}A${n2(r)} ${n2(r)} 0 1 1 ${n2(x)} ${n2(c + r)}A${n2(r)} ${n2(r)} 0 1 1 ${n2(x)} ${n2(c - r)}Z`;
  }

  const s = front > back ? 1 : -1;
  const cos = (rb - rf) / d;
  const sin = Math.sqrt(1 - cos * cos);
  const at = (x: number, r: number, up: number) => `${n2(x + s * cos * r)} ${n2(c - up * sin * r)}`;
  const arc = (r: number, big: boolean) => `A${n2(r)} ${n2(r)} 0 ${big ? 1 : 0} ${s > 0 ? 1 : 0} `;
  return `M${at(back, rb, 1)}L${at(front, rf, 1)}${arc(rf, rf > rb)}${at(front, rf, -1)}L${at(back, rb, -1)}${arc(rb, rb > rf)}${at(back, rb, 1)}Z`;
}

const u = (i: number) => i / (COUNT - 1);
const BEND = 0.34;
const REST = (i: number) => [-3.6 + 7.2 * u(i), 0] as const;

const TICK = (i: number) => {
  const t = u(i);

  return t < BEND
    ? ([-4.1 + (2.9 * t) / BEND, 0.3 + (2.9 * t) / BEND] as const)
    : ([-1.2 + (5.4 * (t - BEND)) / (1 - BEND), 3.2 - (6 * (t - BEND)) / (1 - BEND)] as const);
};

/** One line: a dash, a tick, or most of a ring that goes round while it waits. */
function mark(x: number, on: number, wait: number, turn: number, size: number): string {
  let d = '';

  for (let i = 0; i < COUNT; i++) {
    const item = REST(i);
    const entry = TICK(i);
    const w = turn + u(i) * 4.5;
    const px = item[0] + (entry[0] - item[0]) * on;
    const py = item[1] + (entry[1] - item[1]) * on;
    d += `${i ? 'L' : 'M'}${n2(x + (px + (Math.cos(w) * 5 - px) * wait) * size)} ${n2(A + (py + (Math.sin(w) * 5 - py) * wait) * size)}`;
  }

  return d;
}

export type Frame = { knob: string; mark: string; trail: string; x: number; flood: number };

function frame(
  front: number,
  back: number,
  colour: number,
  wait: number,
  turn: number,
  flip: boolean,
): Frame {
  const at = (p: number) => (flip ? W - A - p * FAR : A + p * FAR);
  const d = Math.abs(front - back) * FAR;
  const x = at(front);
  const on = clamp(front);
  const grown = Math.min(1, on * 2.2);

  return {
    knob: skin(x, at(back), RADIUS - d * 0.09, Math.max(3, RADIUS - d * 0.66)),
    mark: mark(x, on, wait, turn, 1 - Math.min(0.12, d * 0.012)),
    trail: skin(x, at(0), A * grown, A * grown),
    x,
    flood: Math.max(0, colour) * (Math.max(x, W - x) + 4),
  };
}

/** How it lies when nothing moves. Also what the server draws. */
export const still = (on: boolean, flip = false): Frame =>
  frame(on ? 1 : 0, on ? 1 : 0, on ? 1 : 0, 0, 0, flip);

export function createKnob(on: boolean, paint: (f: Frame) => void) {
  const s = on ? 1 : 0;
  const front = spring(s, 540, 34);
  const back = spring(s, 125, 21);
  const colour = spring(s, 210, 27);
  const wait = spring(0, 260, 30);
  const all = [front, back, colour, wait];
  let raf = 0;
  let last = 0;
  let turn = 0;
  let flip = false;
  let waiting = false;
  let calm = false;
  const draw = () => paint(frame(front.x, back.x, colour.x, clamp(wait.x), turn, flip));

  const step = (now: number) => {
    raf = 0;
    let dt = Math.min(0.034, last ? ((now - last) / 1000) * feel().pace : 0.016);
    last = now;
    if (waiting || wait.x > 0.01) turn += dt * 5.6;

    for (; dt > 0; dt -= 0.004) {
      for (const otherSpring of all) {
        otherSpring.v +=
          ((otherSpring.to - otherSpring.x) * otherSpring.k - otherSpring.v * otherSpring.d) * 0.004;

        otherSpring.x += otherSpring.v * 0.004;
      }
    }

    const moving = all.some(
      (otherSpring) => Math.abs(otherSpring.to - otherSpring.x) > 0.002 || Math.abs(otherSpring.v) > 0.02,
    );

    if (!moving)
      for (const otherSpring of all) {
        otherSpring.x = otherSpring.to;
        otherSpring.v = 0;
      }

    draw();

    if (moving || waiting) raf = requestAnimationFrame(step);
    else {
      last = 0;
      turn = 0;
    }
  };

  const run = () => {
    if (calm) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;

      for (const otherSpring of all) {
        otherSpring.x = otherSpring.to;
        otherSpring.v = 0;
      }

      turn = -1.2;
      draw();
    } else if (!raf) raf = requestAnimationFrame(step);
  };

  return {
    /** `at` is where the knob is, `full` is whether the colour is out, `held` follows the finger closely. */
    to(at: number, full: boolean, busy: boolean, held: boolean, still: boolean) {
      calm = still;
      waiting = busy;
      front.to = at;
      back.to = held ? (Math.round(at) === 0 ? Math.max(0, at - 0.16) : Math.min(1, at + 0.16)) : at;
      front.k = held ? 900 : 540;
      front.d = held ? 52 : 34;
      colour.to = full ? 1 : 0;
      wait.to = busy ? 1 : 0;
      run();
    },

    turnRound(next: boolean) {
      if (flip !== next) {
        flip = next;
        draw();
      }
    },
    draw,
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    },
  };
}

export type Knob = ReturnType<typeof createKnob>;
