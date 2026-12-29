import {
  combs,
  createBath,
  dice,
  falls,
  type Blot,
  type Comb,
  type Fall,
  type Pattern,
} from '../../foundation/bath';
import { createPace } from '../../foundation/pace';
import type { Look, Scene } from '../../foundation/scene';
import { feel } from '../../foundation/springs';

export type TankOptions = {
  pattern: Pattern;
  size: number;
  seed: string;
  one: boolean;
  hand: boolean;
  /** It begins empty, and only you put something in. */
  empty: boolean;
  /** Which one falls when it is pressed. Without it, one after the other. */
  ink: number | null;
};

export type TankScene = Scene<TankOptions> & {
  start: (() => { x: number; y: number } | null) | null;
  left: (() => void) | null;
  /** Places where a press is not for the water. */
  words: (() => { x: number; y: number; w: number; h: number }[]) | null;
  inks: () => string[];
  drop: (x: number, y: number, ink?: number, r?: number) => void;
  draw: (x0: number, y0: number, x1: number, y1: number) => void;
  comb: (pattern: Pattern) => void;
  clear: () => void;
  /** How many drops there are. */
  count: () => number;
  told: ((n: number) => void) | null;
  paint: (to: CanvasRenderingContext2D, w: number, h: number) => void;
};

/** A drop on its way to its size. */
type Growing = { blot: Blot; x: number; y: number; r: number; now: number };

export function createTank(
  canvas: HTMLCanvasElement,
  look: () => Look,
  first: TankOptions,
): TankScene | null {
  const to = canvas.getContext('2d', { alpha: false });
  if (!to) return null;

  const pace = createPace(canvas);
  let bath = createBath();
  let options = first;
  /** The size of the tank itself. On a larger screen it is seen a little larger. */
  let [w, h] = [0, 0];
  let [seenW, seenH] = [0, 0];
  let zoom = 1;
  let dpr = 1;
  let raf = 0;
  let on = false;
  let calm = false;
  let begun = false;
  let dead = false;
  let away = false;
  let colours = { water: '#eee', glow: '#e53', inks: ['#345'] };
  let growing: Growing[] = [];
  let queue: Fall[] = [];
  let wait = 0;
  let teeth: Comb[] = [];
  let gone = 0;
  let untidy = 0;
  let turn = 0;
  let pointBlot: Blot | null = null;
  /** What the point was before it was the point, and how far the newest one is. */
  let fading: { blot: Blot; k: number }[] = [];
  let falling: { x: number; y: number; z: number; v: number } | null = null;
  const hand = { x: 0, y: 0, on: false, moved: false };
  let soft = false;
  /** Where the first drop falls in. */
  let land: { x: number; y: number } | null = null;

  const paint = () => {
    if (!w || !begun || away) return;
    dpr = pace.fit(seenW, seenH);
    scene.paint(to, seenW, seenH);

    if (falling) {
      to.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = 5.5 + falling.z * 0.02;
      to.beginPath();
      to.arc(falling.x * zoom, (falling.y - falling.z) * zoom, r, 0, 7);
      to.fillStyle = colours.glow;
      to.fill();
    }
  };

  const crown = (blot: Blot) => {
    if (!options.one) return;
    if (pointBlot) fading.push({ blot: pointBlot, k: 0 });
    pointBlot = blot;
  };

  const let_fall = ({ x, y, r, ink }: Fall) => {
    const blot = bath.add(x, y, ink);
    growing.push({ blot, x, y, r, now: 0 });
    crown(blot);
    scene.told?.(bath.blots.length);
  };

  const fill = () => {
    const from = land ?? { x: w / 2, y: h * 0.42 };
    const random = dice(options.seed);
    const list = options.empty
      ? []
      : falls(w, h, options.size, Math.max(1, colours.inks.length), from, random);
    const last = list.at(-1);

    /* The point is the last one that falls: small, round, and where people see it. */
    if (last && !combs(options.pattern, options.size).length)
      Object.assign(last, { x: w * (0.16 + random() * 0.1), y: h * 0.72, r: options.size * 0.6 });

    return list;
  };

  const full = () => {
    bath = createBath();
    growing = [];
    fading = [];
    teeth = [];
    pointBlot = null;
    const list = fill();

    for (const [i, one] of list.entries()) {
      const blot = bath.add(one.x, one.y, one.ink);
      bath.grow([{ x: one.x, y: one.y, more: one.r * one.r }]);
      if (i % 6 === 5) bath.tidy(w, h);
      if (options.one) pointBlot = blot;
    }

    bath.tidy(w, h);

    for (const comb of combs(options.pattern, options.size)) {
      for (let i = 0; i < 12; i++) {
        bath.comb(comb, w, h, i / 12, (i + 1) / 12);
        bath.tidy(w, h);
      }
    }

    last();
    scene.told?.(bath.blots.length);
  };

  /** After the combs there is one more, and it is the point. */
  const last = () => {
    if (options.empty || !options.one || !combs(options.pattern, options.size).length) return;
    const boxes = scene.words?.() ?? [];

    /* Where it can be seen. */
    const free = ([x, y]: number[]) =>
      !boxes.some(
        (box) =>
          x * seenW > box.x - 30 &&
          x * seenW < box.x + box.w + 30 &&
          y * seenH > box.y - 30 &&
          y * seenH < box.y + box.h + 30,
      );

    const spots = [
      [w > 700 ? 0.17 : 0.24, 0.78],
      [0.24, 0.9],
      [0.76, 0.95],
      [0.2, 0.12],
    ];

    const [px, py] = spots.find(free) ?? spots[0];
    const place = { x: w * px, y: h * py };
    pointBlot = bath.add(place.x, place.y, 0);

    if (calm) bath.grow([{ ...place, more: (options.size * 0.42) ** 2 }]);
    else growing.push({ blot: pointBlot, ...place, r: options.size * 0.42, now: 0 });
  };

  const step = (dt: number) => {
    let busy = false;

    if (falling) {
      falling.v += 2400 * dt;
      falling.z = Math.max(0, falling.z - falling.v * dt);

      if (falling.z <= 0) {
        const list = fill();
        falling = null;
        if (list.length) let_fall(list[0]);
        queue = list.slice(1);
        teeth = combs(options.pattern, options.size);
        wait = 0.42;
      }

      return true;
    }

    if (queue.length) {
      busy = true;
      wait -= dt;

      while (wait <= 0 && queue.length) {
        let_fall(queue.shift()!);
        /* First one after the other, so that you see how it goes, and then it rains. */
        const n = bath.blots.length;
        wait += n < 6 ? 0.3 - n * 0.035 : Math.max(0.012, 0.09 - n * 0.0011);
      }
    }

    const pushes: { x: number; y: number; more: number }[] = [];

    for (const one of growing) {
      const before = one.now;
      one.now += (one.r - one.now) * (1 - Math.exp(-dt * 7.5));
      if (one.r - one.now < 0.15) one.now = one.r;
      const more = one.now ** 2 - before ** 2;
      pushes.push({ x: one.x, y: one.y, more });
      busy = true;

      /* The others that still grow are pushed aside too, and go on growing where they are then. */
      for (const other of growing) {
        if (other === one) continue;
        const dx = other.x - one.x;
        const dy = other.y - one.y;
        const k = Math.sqrt(1 + more / Math.max(1e-6, dx * dx + dy * dy));
        other.x = one.x + dx * k;
        other.y = one.y + dy * k;
      }
    }

    if (pushes.length) bath.grow(pushes);
    growing = growing.filter((one) => one.now < one.r);

    if (!queue.length && !growing.length && teeth.length) {
      busy = true;
      const before = gone;
      const long = teeth[0].way === 'down' || teeth[0].way === 'up' ? h : w;
      gone = Math.min(1, gone + dt / Math.max(0.6, Math.min(1.25, long / 1100)));
      const ease = (t: number) => t * t * (3 - 2 * t);
      bath.comb(teeth[0], w, h, ease(before), ease(gone));

      if (gone >= 1) {
        teeth.shift();
        gone = 0;
        if (!teeth.length) last();
      }
    }

    for (const one of fading) one.k += dt * 2.6;
    if (fading.length) busy = true;
    fading = fading.filter((one) => one.k < 1);

    if (soft) {
      let most = 0;
      const k = Math.exp(-dt * 3.4);

      for (const { off, n } of bath.blots)
        for (let i = 0; i < n * 2; i++) {
          if (!off[i]) continue;
          off[i] = Math.abs(off[i]) < 0.03 ? 0 : off[i] * k;
          most = Math.max(most, Math.abs(off[i]));
        }

      soft = most > 0;
      busy = busy || soft;
    }

    return busy;
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on || away) return;
    const real = pace.beat(ms);
    let busy = !real;

    let left = Math.min(0.05, real) * (real ? feel().pace : 1);

    /* A comb goes in small steps, however slow the computer is. Drops grow as well in a large one. */
    while (left > 1e-6) {
      const dt = teeth.length && !queue.length ? Math.min(0.017, left) : left;
      busy = step(dt) || busy;
      left -= dt;
    }

    if (real) {
      if (++untidy % 2 === 0) bath.tidy(w, h);
      paint();
    }

    if (busy) raf = requestAnimationFrame(frame);
    else {
      bath.tidy(w, h);
      pace.rest();
    }
  };

  const go = () => {
    if (!raf && on && begun && !calm && !dead) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  const still = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    falling = null;
    queue = [];

    if (!bath.blots.length || growing.length || teeth.length) full();
    for (const { off } of bath.blots) off.fill(0);
    paint();
  };

  const mix = (a: string, b: string, k: number) =>
    `color-mix(in srgb, ${a} ${((1 - k) * 100).toFixed(1)}%, ${b})`;

  const scene: TankScene = {
    start: null,
    left: null,
    words: null,
    told: null,
    inks: () => [],
    count: () => bath.blots.length,

    size(width, height) {
      if (!width || !height) return;
      [seenW, seenH] = [width, height];

      if (!w || !begun) [w, h] = [width, height];
      zoom = Math.max(1, seenW / w, seenH / h);
      paint();
    },

    colours() {
      const { ink, glow } = look();
      const inks = scene.inks();
      colours = { water: ink, glow, inks: inks.length ? inks : colours.inks };
      paint();
    },

    options(next) {
      const other =
        next.pattern !== options.pattern || next.size !== options.size || next.seed !== options.seed;
      options = next;
      if (!other || !begun) return;

      if (calm) {
        full();
        paint();
      } else {
        const list = fill();
        /* The new drops push the old picture out. */
        queue = list;
        teeth = combs(options.pattern, options.size);
        go();
      }
    },

    calm(next) {
      calm = next;
      cancelAnimationFrame(raf);
      raf = 0;
      if (calm && begun) still();
      else go();
    },

    awake(next) {
      on = next;
      if (on) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    far(next) {
      if (away === next) return;
      away = next;
      if (away) pace.drop();
      else {
        paint();
        go();
      }
    },

    begin() {
      begun = true;
      scene.colours();
      const point = scene.start?.();
      land = { x: (point?.x ?? w / 2) / zoom, y: (point ? point.y + 70 : h * 0.42) / zoom };
      let z = 160;

      /* It falls where nothing is written. */
      for (const box of scene.words?.() ?? []) {
        const [x, y] = [land.x * zoom, land.y * zoom];
        if (x > box.x - 20 && x < box.x + box.w + 20 && y > box.y - 20 && y < box.y + box.h + 20)
          land.y = (box.y + box.h + 34) / zoom;
      }

      if (point) z = land.y - point.y / zoom;
      scene.left?.();

      if (calm) still();
      else if (options.empty) paint();
      else {
        falling = { ...land, z, v: 0 };
        go();
      }
    },

    move(x, y) {
      x /= zoom;
      y /= zoom;
      const [dx, dy] = [x - hand.x, y - hand.y];
      const was = hand.on;
      Object.assign(hand, { x, y, on: true });
      if (!was || calm || !begun || !options.hand || falling) return;
      const far = Math.hypot(dx, dy);
      if (!far || far > 260) return;
      const wide = 34;

      /* It gives way under the hand, and comes back. */
      for (const { home, off, n, box } of bath.blots) {
        if (box[0] > x + 170 || box[2] < x - 170 || box[1] > y + 170 || box[3] < y - 170) continue;

        for (let i = 0; i < n * 2; i += 2) {
          const px = home[i] + off[i] - x + dx / 2;
          const py = home[i + 1] + off[i + 1] - y + dy / 2;
          const d = px * px + py * py;
          if (d > 26000) continue;
          const k = 0.62 * Math.exp(-Math.sqrt(d) / wide);
          off[i] += dx * k;
          off[i + 1] += dy * k;
        }
      }

      soft = true;
      go();
    },

    leave() {
      hand.on = false;
    },

    press(x, y) {
      if (!options.hand) return;
      if (scene.words?.().some((box) => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h))
        return;
      scene.drop(x, y);
    },

    drop(x, y, ink, r) {
      if (!begun || falling) return;

      const fall = {
        x: x / zoom,
        y: y / zoom,
        r: r ?? options.size * 1.15,
        ink: ink ?? options.ink ?? turn++ % Math.max(1, colours.inks.length),
      };

      if (calm) {
        crown(bath.add(fall.x, fall.y, fall.ink));
        fading = [];
        bath.grow([{ x: fall.x, y: fall.y, more: fall.r ** 2 }]);
        bath.tidy(w, h);
        scene.told?.(bath.blots.length);
        paint();
        return;
      }

      let_fall(fall);
      go();
    },

    draw(x0, y0, x1, y1) {
      if (!begun || falling) return;
      const many = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14);

      for (let i = 0; i < many; i++) {
        const at = (t: number) => [(x0 + (x1 - x0) * t) / zoom, (y0 + (y1 - y0) * t) / zoom];
        const [ax, ay] = at(i / many);
        const [bx, by] = at((i + 1) / many);
        bath.draw(ax, ay, bx, by, options.size * 0.62, 0.72);
      }

      bath.tidy(w, h);
      if (calm || !raf) paint();
    },

    comb(pattern) {
      if (!begun || falling || teeth.length > 5) return;
      if (!teeth.length) gone = 0;
      /* It waits until everything has fallen. */
      teeth.push(...combs(pattern, options.size));

      if (calm) {
        for (const comb of teeth)
          for (let i = 0; i < 12; i++) {
            bath.comb(comb, w, h, i / 12, (i + 1) / 12);
            bath.tidy(w, h);
          }
        teeth = [];
        paint();
      } else {
        go();
      }
    },

    clear() {
      bath = createBath();
      growing = [];
      fading = [];
      queue = [];
      teeth = [];
      pointBlot = null;
      scene.told?.(0);
      paint();
    },

    paint(on2d, wide, high) {
      const sharp = on2d.canvas.width / wide;
      on2d.setTransform(sharp, 0, 0, sharp, 0, 0);
      on2d.fillStyle = colours.water;
      on2d.fillRect(0, 0, wide, high);
      const k = Math.max(wide / w, high / h, on2d === to ? zoom : 0);
      on2d.setTransform(sharp * k, 0, 0, sharp * k, 0, 0);
      on2d.lineWidth = 0.9;

      for (const blot of bath.blots) {
        const { box } = blot;
        if (box[0] > w + 60 || box[2] < -60 || box[1] > h + 60 || box[3] < -60) continue;
        const own = colours.inks[blot.ink % colours.inks.length];
        const old = fading.find((one) => one.blot === blot);
        on2d.fillStyle = blot === pointBlot ? colours.glow : old ? mix(colours.glow, own, old.k) : own;
        bath.trace(on2d, blot);
        on2d.fill();
        on2d.strokeStyle = colours.water;
        on2d.stroke();
      }
    },

    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };

  return scene;
}
