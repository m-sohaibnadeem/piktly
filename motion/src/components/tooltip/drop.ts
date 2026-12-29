/**
 * A drop on a stem. The tip of the stem stays on the thing it is about, the drop follows it on a softer
 * spring, so that the stem bends on the way from one thing to the next.
 */
import { feel } from '../../foundation/springs';

export type Side = 'top' | 'bottom' | 'left' | 'right';

export type Goal = {
  /** Where the stem touches. */
  tx: number;
  ty: number;
  /** The middle of the drop. */
  x: number;
  y: number;
  w: number;
  h: number;
  side: Side;
};

type Spring = { x: number; v: number; to: number; k: number; d: number };
const spring = (k: number, d: number): Spring => ({ x: 0, v: 0, to: 0, k, d });

/** From a frame in which the stem always hangs down, into the one it really has. */
const TURN: Record<Side, (u: number, v: number) => [number, number]> = {
  top: (u, value) => [u, value],
  bottom: (u, value) => [-u, -value],
  right: (u, value) => [-value, u],
  left: (u, value) => [value, -u],
};

const BACK: Record<Side, (x: number, y: number) => [number, number]> = {
  top: (x, y) => [x, y],
  bottom: (x, y) => [-x, -y],
  right: (x, y) => [y, -x],
  left: (x, y) => [-y, x],
};

export function outline(
  cx: number,
  cy: number,
  w: number,
  h: number,
  tx: number,
  ty: number,
  side: Side,
  round: number,
  open: number,
): string {
  const lying = side === 'top' || side === 'bottom';
  const a = (lying ? w : h) / 2;
  const b = (lying ? h : w) / 2;
  const r = Math.max(0, Math.min(round, a, b));
  const s = Math.max(0, Math.min(8 * open, a - r));
  const [p, q0] = BACK[side](tx - cx, ty - cy);
  const q = Math.max(b, q0);
  const room = Math.max(0, a - r - s);
  const t = Math.max(-room, Math.min(room, p));

  const at = (u: number, value: number) => {
    const [x, y] = TURN[side](u, value);
    return `${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}`;
  };

  const arc = (u: number, value: number) => `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${at(u, value)}`;
  const n = Math.min(1.3, s / 3);
  const lean = (q - b) * 0.55;
  return `M${at(-a + r, -b)}L${at(a - r, -b)}${arc(a, -b + r)}L${at(a, b - r)}${arc(a - r, b)}L${at(t + s, b)}C${at(t + s * 0.42, b)} ${at(p + n * 1.5, q - lean)} ${at(p + n, q - n)}Q${at(p, q + n * 0.5)} ${at(p - n, q - n)}C${at(p - n * 1.5, q - lean)} ${at(t - s * 0.42, b)} ${at(t - s, b)}L${at(-a + r, b)}${arc(-a, b - r)}L${at(-a, -b + r)}${arc(-a + r, -b)}Z`;
}

export function createDrop(path: SVGPathElement, words: HTMLElement, onGone: () => void) {
  const box = {
    tx: spring(900, 52),
    ty: spring(900, 52),
    x: spring(330, 27),
    y: spring(420, 34),
    w: spring(420, 36),
    h: spring(420, 36),
    g: spring(430, 33),
  };

  let side: Side = 'top';
  let raf = 0;
  let last = 0;
  let shown = false;

  /** Where it comes out again, on another side, once it has folded in here. */
  let next: Goal | null = null;

  const all = Object.values(box);

  const paint = () => {
    const g = Math.max(0, box.g.x);
    const tx = box.tx.x;
    const ty = box.ty.x;
    const x = tx + (box.x.x - tx) * g;
    const y = ty + (box.y.x - ty) * g;
    const w = Math.max(0, box.w.x * g);
    const h = Math.max(0, box.h.x * g);
    path.setAttribute('d', g < 0.01 ? '' : outline(x, y, w, h, tx, ty, side, 11, Math.min(1, g)));
    words.style.transform = `translate(${(x - w / 2).toFixed(2)}px, ${(y - h / 2).toFixed(2)}px) scale(${g.toFixed(4)})`;
    words.style.width = `${box.w.x.toFixed(2)}px`;
    words.style.height = `${box.h.x.toFixed(2)}px`;
  };

  const put = (goal: Goal) => {
    side = goal.side;

    for (const key of ['tx', 'ty', 'x', 'y', 'w', 'h'] as const) {
      box[key].x = box[key].to = goal[key];
      box[key].v = 0;
    }
  };

  const out = () => {
    box.g.to = 1;
    box.g.k = 430;
    box.g.d = 33;
  };

  const fold = () => {
    box.g.to = -0.06;
    box.g.k = 520;
    box.g.d = 44;
  };

  const land = () => {
    if (next) {
      put(next);
      next = null;
      out();
    }

    for (const otherSpring of all) {
      otherSpring.x = otherSpring.to;
      otherSpring.v = 0;
    }

    paint();
    last = 0;
    if (!shown) onGone();
  };

  const frame = (now: number) => {
    raf = 0;
    let dt = Math.min(0.034, last ? ((now - last) / 1000) * feel().pace : 0.016);
    last = now;

    for (; dt > 0; dt -= 0.004)
      for (const otherSpring of all) {
        otherSpring.v +=
          ((otherSpring.to - otherSpring.x) * otherSpring.k - otherSpring.v * otherSpring.d) * 0.004;

        otherSpring.x += otherSpring.v * 0.004;
      }

    if (next && box.g.x < 0.02) {
      put(next);
      next = null;
      box.g.x = 0;
      box.g.v = 0;
      out();
    }

    if (!shown && box.g.x < 0.02) {
      box.g.to = 0;
      land();
      return;
    }

    if (
      all.some(
        (otherSpring) =>
          Math.abs(otherSpring.to - otherSpring.x) > (otherSpring === box.g ? 0.002 : 0.08) ||
          Math.abs(otherSpring.v) > (otherSpring === box.g ? 0.02 : 2),
      )
    ) {
      paint();
      raf = requestAnimationFrame(frame);
    } else land();
  };

  const run = (calm: boolean) => {
    if (calm) {
      cancelAnimationFrame(raf);
      raf = 0;
      land();
    } else if (!raf) raf = requestAnimationFrame(frame);
  };

  return {
    /** `follow` when the thing itself moves, like when the page scrolls: then there is nothing to swing. */
    show(goal: Goal, calm: boolean, follow = false) {
      const fresh = !shown && box.g.x < 0.02;
      shown = true;

      if (!fresh && side !== goal.side) {
        next = goal;
        fold();
        run(calm);
        return;
      }

      next = null;
      side = goal.side;

      for (const key of ['tx', 'ty', 'x', 'y', 'w', 'h'] as const) {
        box[key].to = goal[key];

        if (fresh || (follow && key !== 'w' && key !== 'h')) {
          box[key].x = goal[key];
          box[key].v = 0;
        }
      }

      out();
      if (fresh) paint();
      run(calm);
    },

    hide(calm: boolean) {
      if (!shown) return;
      shown = false;
      next = null;
      fold();
      run(calm);
    },

    get open() {
      return shown;
    },

    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

export type Drop = ReturnType<typeof createDrop>;
