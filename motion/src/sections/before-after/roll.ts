import { clamp } from '../../foundation/base';

/**
 * A sheet of paper that is rolled up from the right. The more of it is rolled up, the thicker the roll,
 * and it turns exactly as far as it goes.
 */
const CORE = 9.5;

const SHEET = 0.85;
const TURN = 23;
export const RIM = 0.26;
export const LEAN = 0.15;

export type Roll = {
  /** From 0 to 100. */
  x: number;
  v: number;
  /** How far the lower end is ahead. */
  m: number;
  mv: number;
};

export const thick = (rolled: number) => Math.sqrt(CORE * CORE + (Math.max(0, rolled) * SHEET) / Math.PI);

/** How far it has turned, in radians, when so much of it is rolled up. */
export const turned = (rolled: number) => ((2 * Math.PI) / SHEET) * (thick(rolled) - CORE);

/** `hand` is where it is held, from -1 at the top to 1 at the foot. */
export function step(roll: Roll, to: number, w: number, held: boolean, hand: number, dt: number) {
  for (; dt > 1e-6; dt -= 0.004) {
    const q = Math.min(dt, 0.004);
    roll.v += ((to - roll.x) * (held ? 2400 : 190) - roll.v * (held ? 96 : 27)) * q;
    roll.x += roll.v * q;
    const pull = ((roll.v * w) / 100) * hand * 0.42;
    roll.mv += (-roll.m * 240 - roll.mv * 17 + clamp(pull, -60, 60)) * q;
    roll.m = clamp(roll.m + roll.mv * q, -LEAN, LEAN);
  }
}

export const still = (roll: Roll, to: number) =>
  Math.abs(to - roll.x) < 0.015 &&
  Math.abs(roll.v) < 0.3 &&
  Math.abs(roll.m) < 0.0006 &&
  Math.abs(roll.mv) < 0.01;

/** Its outline: we look at it a little from above, so its end is a flat ring. */
export const body = (r: number, h: number) => {
  const e = r * RIM;
  return `M${(-r).toFixed(2)} ${-h / 2}V${h / 2}A${r.toFixed(2)} ${e.toFixed(2)} 0 0 0 ${r.toFixed(2)} ${h / 2}V${-h / 2}A${r.toFixed(2)} ${e.toFixed(2)} 0 0 0 ${(-r).toFixed(2)} ${-h / 2}Z`;
};

/** The end of the roll, with as many turns as there are. */
export function end(r: number, h: number, angle: number) {
  const n = Math.max(1.4, Math.min(3.4, angle / (2 * Math.PI) / 5));
  let d = '';
  const turns = n * 2 * Math.PI;

  for (let a = 0; a <= turns; a += 0.35) {
    const k = r * (1 - 0.62 * (a / turns));
    const t = a + angle;
    d += `${a ? 'L' : 'M'}${(Math.cos(t) * k).toFixed(2)} ${(-h / 2 + Math.sin(t) * k * RIM).toFixed(2)}`;
  }

  return d;
}

/**
 * The lines an engraver puts on the dark side of something round. They are on the paper, so they go round
 * with it.
 */
export function lines(r: number, h: number, angle: number) {
  let d = '';
  const gap = (2 * Math.PI) / TURN;
  const count = Math.floor(angle / gap);

  for (let i = -TURN; i <= 1; i++) {
    const k = count + i;
    const a = angle - k * gap - Math.PI / 2;
    const x = -Math.sin(a) * r;
    if (Math.cos(a) < 0.1 || x < r * 0.06) continue;
    const id = ((k % TURN) + TURN) % TURN;
    const cut = ((id * 7) % 11) / 11;
    const dark = x / r;
    const from = -h / 2 + 5 + cut * h * 0.3 * (1.15 - dark);
    const to = h / 2 - 1 - (((id * 5) % 13) / 13) * h * 0.34 * (1.15 - dark);
    const hole = -h * 0.3 + ((id * 9) % 23) * h * 0.028;
    d += `M${x.toFixed(2)} ${from.toFixed(1)}V${(hole - 7).toFixed(1)}M${x.toFixed(2)} ${(hole + 7).toFixed(1)}V${to.toFixed(1)}`;
  }

  return d;
}
