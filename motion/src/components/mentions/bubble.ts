import { animate, cancelFrame, frame, motionValue, type AnimationPlaybackControls } from 'motion/react';
import { corner, glide } from '../../foundation/springs';

/**
 * The @ and the list are one shape: a small round spot with a neck that widens into a card. Every measure
 * of it has its own spring, and the whole is drawn once per frame.
 */
export const R = 10;

export const REACH = 21;
const ROUND = 22;

export type Spot = {
  /** The round spot. */
  cx: number;
  cy: number;
  /** The card. */
  x: number;
  y: number;
  w: number;
  h: number;
};

export const dot = (cx: number, cy: number): Spot => ({ cx, cy, x: cx - R, y: cy - R, w: 2 * R, h: 2 * R });

/**
 * One side of the neck, from the spot to the card: round the corner, or straight into the side of the card
 * if that is near.
 */
function side(
  edge: number,
  wall: number,
  depth: number,
  out: 1 | -1,
): { end: [number, number]; bend: [number, number][] } {
  const flare = 14 * Math.min(1, Math.max(0, (depth - 6) / 14));

  if ((wall - edge) * out >= ROUND + flare)
    return {
      end: [edge + out * flare, depth],
      bend: [
        [edge, depth - flare],
        [edge, depth - flare / 3],
        [edge + (out * flare * 2) / 3 - (out * flare) / 3, depth],
      ],
    };

  return {
    end: [wall, depth + ROUND],
    bend: [
      [edge, 0],
      [edge, depth + 1],
      [wall, depth - 5],
    ],
  };
}

export function neck({ cx, cy, x, y, w, h }: Spot): string {
  const down = y + h / 2 >= cy;
  const depth = down ? y - cy : cy - y - h;
  if (depth < 3) return '';
  const P = ([a, u]: [number, number]) => `${a.toFixed(2)} ${(down ? cy + u : cy - u).toFixed(2)}`;
  const item = side(cx - R, Math.min(x, cx - R), depth, -1);
  const entry = side(cx + R, Math.max(x + w, cx + R), depth, 1);
  const deep = Math.max(item.end[1], entry.end[1], depth + 1);
  return `M${P([cx - R, 0])}L${P(item.bend[0])}C${P(item.bend[1])} ${P(item.bend[2])} ${P(item.end)}L${P([item.end[0], deep])}L${P([entry.end[0], deep])}L${P(entry.end)}C${P(entry.bend[2])} ${P(entry.bend[1])} ${P(entry.bend[0])}L${P([cx + R, 0])}Z`;
}

export type Bubble = {
  to: (s: Spot, how?: { jump?: boolean; then?: () => void }) => void;
  aim: () => Spot;
  stop: () => void;
};

export function createBubble(
  item: {
    spot: SVGCircleElement;
    card: SVGRectElement;
    neck: SVGPathElement;
    list: HTMLElement;
    sign: HTMLElement;
  },
  start: Spot,
): Bubble {
  const keys = ['cx', 'cy', 'x', 'y', 'w', 'h'] as const;

  const box = Object.fromEntries(keys.map((key) => [key, motionValue(start[key])])) as Record<
    (typeof keys)[number],
    ReturnType<typeof motionValue<number>>
  >;

  let aim = start;
  let runs: AnimationPlaybackControls[] = [];
  let turn = 0;

  const draw = () => {
    const spot = Object.fromEntries(keys.map((key) => [key, box[key].get()])) as Spot;
    spot.w = Math.max(2 * R, spot.w);
    spot.h = Math.max(2 * R, spot.h);
    const r = Math.min(corner(ROUND), spot.w / 2, spot.h / 2);

    const set = (element: Element, o: Record<string, number | string>) => {
      for (const key in o) element.setAttribute(key, String(o[key]));
    };

    set(item.spot, { cx: spot.cx, cy: spot.cy, r: R });
    set(item.card, { x: spot.x, y: spot.y, width: spot.w, height: spot.h, rx: r });
    set(item.neck, { d: neck(spot) });

    Object.assign(item.list.style, {
      left: `${spot.x}px`,
      top: `${spot.y}px`,
      width: `${spot.w}px`,
      height: `${spot.h}px`,
      borderRadius: `${r}px`,
    });

    item.sign.style.transform = `translate(${spot.cx}px, ${spot.cy}px)`;
  };

  const off = keys.map((key) => box[key].on('change', () => frame.render(draw)));
  draw();

  return {
    to(spot, { jump, then } = {}) {
      if (!jump && !then && keys.every((key) => Math.abs(spot[key] - aim[key]) < 0.5)) return;
      aim = spot;
      const mine = ++turn;
      runs.forEach((run) => run.stop());

      if (jump) {
        keys.forEach((key) => box[key].jump(spot[key]));
        draw();
        then?.();
        return;
      }

      runs = keys.map((key) => animate(box[key], spot[key], glide));

      if (then)
        void Promise.all(runs).then(() => {
          if (mine === turn) then();
        });
    },
    aim: () => aim,
    stop() {
      turn++;
      runs.forEach((run) => run.stop());
      off.forEach((voidFunction) => voidFunction());
      cancelFrame(draw);
    },
  };
}
