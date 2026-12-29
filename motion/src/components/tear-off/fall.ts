import { clamp } from '../../foundation/base';

/** Where a leaf is, from its place on the pad: its middle, how far it is turned, and how far it comes off the page. */
export type Pose = { x: number; y: number; turn: number; lift: number; scale: number };

export const FLAT: Pose = { x: 0, y: 0, turn: 0, lift: 0, scale: 1 };

const rad = Math.PI / 180;
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far you have to pull before it begins to tear, and until it is off. */
export const HOLDS = 46;
export const TEARS = 96;

/**
 * A leaf that is still on the pad, and is pulled. First it only gives a little. Then it tears, from the side where the hand
 * is, and hangs from the other corner.
 */
export function pulled(down: number, side: number, wide: number, tall: number): Pose {
  const give = clamp(down, 0, HOLDS);
  const rip = clamp((down - HOLDS) / TEARS, 0, 1);
  const turn = -side * smooth(rip) * 15;
  /* The corner that still holds. */
  const [cx, cy] = [(-side * wide) / 2, -tall / 2];
  const [c, s] = [Math.cos(turn * rad), Math.sin(turn * rad)];
  return {
    x: cx + (-cx * c + cy * s),
    y: cy + (-cx * s - cy * c) + give * 0.09 + rip * 3,
    turn,
    lift: -(give / HOLDS) * 13,
    scale: 1,
  };
}

/** On its way to its dot, from 0 to 1: it sways like paper, and is small when it comes there. */
export function falling(t: number, from: Pose, to: Pose, sway: number): Pose {
  const small = smooth(clamp((t - 0.25) / 0.75, 0, 1));
  const free = Math.sin(Math.PI * Math.min(1, t * 1.06)) * (1 - t * 0.55);
  return {
    x: mix(from.x, to.x, smooth(t)) + Math.sin(t * 8.4) * 46 * sway * free,
    y: mix(from.y, to.y, t ** 1.65) - Math.sin(t * Math.PI) * 12,
    turn: mix(from.turn, to.turn, smooth(t)) + Math.sin(t * 8.4 + 0.5) * 17 * sway * free,
    lift: mix(from.lift, 0, smooth(t)) + Math.sin(t * 11) * 40 * free,
    scale: mix(1, to.scale, small),
  };
}

/** The pose as a transform. The leaf lifts from its upper edge, not from its middle. */
export const css = ({ x, y, turn, lift, scale }: Pose, tall: number, hangs: boolean) => {
  const by = hangs ? (tall / 2) * (1 - Math.cos(lift * rad)) : 0;
  return `translate3d(${x.toFixed(2)}px, ${(y - by).toFixed(2)}px, 0) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)}) rotateX(${lift.toFixed(2)}deg)`;
};
