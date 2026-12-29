import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { drawOwl, type Owl } from './owl';
import { birch, dice, fir, type Tree } from './trees';

/**
 * A wood in the evening. Wind is a wave that goes from tree to tree, and every tree swings at its own
 * pace.
 */
export type WoodOptions = { level: number; wind: number; flies: number; owl: boolean; fade: number };

type Box = { x: number; y: number; w: number; h: number };
type Spot = { x: number; y: number };

export type WoodScene = Scene<WoodOptions> & {
  gust: (from?: Spot) => void;
  words?: () => Box[];
  things?: () => Box[];
  /** Where the fireflies are called to. */
  meet?: () => Box | null;
  /** What is heard right now, from 0 to 1. */
  sound?: () => number;
  start?: () => (Spot & { r: number }) | null;
  left?: () => void;
};

type Fly = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  row: number;
  clock: number;
  pace: number;
  on: number;
  born: number;
  home: Spot;
  p: number;
  seat: number;
  r: number;
};

type Gust = { x: number; dir: number; v: number; a: number; wide: number; age: number };
type Whirl = { track: number[]; at: number; v: number; long: number; row: number };
const ROWS = 5;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));

export function createWood(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: WoodOptions,
): WoodScene | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  let opt = options;
  let w = 0;
  let h = 0;
  let t = 0;
  let raf = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let begun = false;
  const pace = createPace(canvas);
  let ink = '#000';
  let glow = '#f00';
  let night = false;
  let halo: HTMLCanvasElement | null = null;
  const any = dice(31);
  let rows: Tree[][] = [];
  let tufts: { x: number; row: number; l: number; a: number; p: number }[] = [];
  let stars: { x: number; y: number; r: number; p: number }[] = [];
  const hand = { x: 0, y: 0, k: 0, on: false, sway: 0, vs: 0, ms: 0, vx: 0 };
  const flies: Fly[] = [];
  let gusts: Gust[] = [];
  let whirls: Whirl[] = [];
  let nextGust = 3.5;
  let loud = 0;
  let heard = 0;
  let twig: { o: Tree; x: number; y: number } | null = null;

  const owl: Owl & {
    on: boolean;
    goal: Spot;
    next: number;
    shut: number;
    vu: number;
    vp: number;
    startle: number;
  } = {
    x: 0,
    y: 0,
    size: 1,
    look: { x: 0, y: 0 },
    tilt: 0,
    eyes: 1,
    puff: 0,
    up: 0,
    on: false,
    goal: { x: 0, y: 0 },
    next: 2,
    shut: 3,
    vu: 0,
    vp: 0,
    startle: 0,
  };

  const boxes = () => api.words?.() ?? [];
  const things = () => api.things?.() ?? [];
  const size = () => clamp(w / 1200, 0.72, 1.25);
  const pale = (r: number) => 0.34 + 0.66 * Math.pow(r / (ROWS - 1), 0.8);

  const ground = (x: number, r: number) => {
    const k = r / (ROWS - 1);
    const low = h * (1 - opt.level);
    const side = Math.abs((x / w) * 2 - 1);

    return (
      h * opt.level +
      low * mix(0.44, 0.985, Math.pow(k, 0.85)) -
      side * side * low * 0.1 * (1 - k) +
      Math.sin(x / (170 + r * 40) + r * 2.1) * 7 * size()
    );
  };

  /** The wood opens where the words stand. */
  const plan = () => {
    const seed = dice(907 + Math.round(w / 300));
    const list = boxes();
    const s = size();
    rows = [];
    const low = h * (1 - opt.level);
    twig = null;

    for (let r = 0; r < ROWS; r++) {
      const near = r / (ROWS - 1);
      const row: Tree[] = [];
      let x = -30 - seed() * 30;

      while (x < w + 40) {
        const side = Math.abs((x / w) * 2 - 1);
        const y = ground(x, r);
        let tall = low * mix(0.5, 0.72, near) * mix(0.52, 1.5, Math.pow(side, 1.5)) * (0.72 + seed() * 0.56);
        const half = tall * 0.2;

        const roof = Math.max(
          24,
          ...list
            .filter((box) => x + half > box.x - 22 && x - half < box.x + box.w + 22)
            .map((box) => box.y + box.h + 24),
        );

        tall = Math.min(tall, y - roof - 8);
        const wide = Math.max(9, tall * (0.17 + seed() * 0.07));
        const gap = wide * mix(1.2, 2.3, near) * (0.75 + seed() * 0.75);

        if (tall > 34) {
          const tree = fir(
            tall,
            wide,
            r,
            mix(0.76, 1, near) * (tall > 300 ? 0.72 : tall > 190 ? 0.86 : 1),
            seed,
          );

          tree.x = x;
          tree.y = y;
          tree.up = begun ? 1 : 0;
          row.push(tree);
        }

        x += Math.max(14, gap);
      }

      row.sort((a, b) => a.y - b.y);
      rows.push(row);
    }

    /* A birch stands close by, and the owl sits in it. */
    const slim = w < 640;

    const bx = slim ? w - 12 : w * 0.885;
    const g = ground(bx, ROWS - 1) + 12;

    const under = Math.max(
      0,
      ...list.filter((box) => box.x + box.w > bx - 170 * s).map((box) => box.y + box.h),
    );

    const seat = clamp(Math.max(h * 0.36, under + (slim ? 100 : 82) * s), 0, h * 0.8);
    const arms = [g - seat, g - seat + 150 * s].filter((q) => g - q > under + 30 || !under);
    const otherTree = birch(g + 40, (slim ? 24 : 32) * s, ROWS - 1, -1, arms, seed);
    otherTree.x = bx;
    otherTree.y = g;
    otherTree.up = begun ? 1 : 0;
    rows[ROWS - 1].push(otherTree);
    twig = { o: otherTree, x: -(16 * s + (slim ? 44 : 52)), y: g - seat + 9 };

    if (!slim) {
      const lx = w * 0.055;
      const u = Math.max(0, ...list.filter((box) => box.x < lx + 170 * s).map((box) => box.y + box.h));
      const g2 = ground(lx, 3) + 6;
      const tree = birch(g2 + 40, 21 * s, 3, 1, [g2 - Math.max(h * 0.27, u + 50)], seed);
      tree.x = lx;
      tree.y = g2;
      tree.up = begun ? 1 : 0;
      rows[3].push(tree);
    }

    tufts = Array.from({ length: Math.round(w / 9) }, () => {
      const row = Math.floor(seed() * ROWS);

      return {
        x: seed() * w,
        row,
        l: mix(5, 17, row / (ROWS - 1)) * s * (0.6 + seed() * 0.8),
        a: (seed() - 0.5) * 0.9,
        p: seed() * 7,
      };
    });

    stars = Array.from({ length: Math.round(w / 30) }, () => ({
      x: seed() * w,
      y: seed() * h * 0.6,
      r: 0.5 + seed() * 0.8,
      p: seed() * 7,
    })).filter((point) =>
      list.every(
        (box) =>
          point.x < box.x - 14 ||
          point.x > box.x + box.w + 14 ||
          point.y < box.y - 14 ||
          point.y > box.y + box.h + 14,
      ),
    );
  };

  const lights = () => {
    const element = document.createElement('canvas');
    element.width = element.height = 96;
    const ctx = element.getContext('2d')!;
    const [a, b, d] = rgb(glow).map((n) => Math.round(n * 255));
    const radialGradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    radialGradient.addColorStop(0, `rgb(${a} ${b} ${d})`);
    radialGradient.addColorStop(0.3, `rgb(${a} ${b} ${d} / .62)`);
    radialGradient.addColorStop(0.65, `rgb(${a} ${b} ${d} / .16)`);
    radialGradient.addColorStop(1, `rgb(${a} ${b} ${d} / 0)`);
    ctx.fillStyle = radialGradient;
    ctx.fillRect(0, 0, 96, 96);
    halo = element;
  };

  const windAt = (x: number, r: number) => {
    const base =
      opt.wind * (0.34 + 0.3 * Math.sin(t * 0.7 - x / 420) + 0.22 * Math.sin(t * 1.63 - x / 190 + r));

    let g = 0;

    for (const gust of gusts) {
      const d = (x - gust.x) / gust.wide;
      g += gust.dir * gust.a * Math.exp(-d * d) * (0.8 + (0.2 * r) / ROWS);
    }

    return base + g;
  };

  const shift = (r: number) => hand.sway * (r / (ROWS - 1) - 0.3) * 34;

  /** A point of a tree, as it stands in the wind. */
  const bend = (tree: Tree, x: number, y: number, p: number, blow: number, out: Spot) => {
    const k = Math.max(0, y / tree.h);
    const q = tree.bend * Math.pow(k, 1.55);
    const f = blow * Math.sin(t * 5.2 + p * 1.7 + tree.p) * Math.min(1, Math.abs(x) / 26) * 2.2;
    const up = tree.up;
    const wide = tree.kind === 'birch' ? 1 : 0.25 + 0.75 * Math.min(1.1, up);
    out.x = tree.x + shift(tree.row) + x * wide + q * tree.h + f;
    out.y = tree.y - (y - Math.abs(q) * tree.h * 0.22 * k) * up + x * q * 0.9 + f * 0.7;
  };

  const A = { x: 0, y: 0 };
  const B = { x: 0, y: 0 };
  const C = { x: 0, y: 0 };

  const strokes = (tree: Tree, list: Tree['strokes'], blow: number) => {
    for (const stroke of list) {
      bend(tree, stroke.x0, stroke.y0, stroke.p, blow, A);
      bend(tree, stroke.cx, stroke.cy, stroke.p, blow, B);
      bend(tree, stroke.x, stroke.y, stroke.p, blow, C);
      context.moveTo(A.x, A.y);
      context.quadraticCurveTo(B.x, B.y, C.x, C.y);
    }
  };

  const paint = () => {
    if (!w || !h || !begun) return;
    const d = pace.fit(w, h);
    context.setTransform(d, 0, 0, d, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, w, h);
    context.lineCap = context.lineJoin = 'round';
    const s = size();

    if (night) {
      context.fillStyle = ink;

      for (const star of stars) {
        context.globalAlpha = 0.3 + 0.3 * Math.sin(t * 0.7 + star.p);
        context.beginPath();
        context.arc(star.x - hand.sway * 5, star.y, star.r, 0, 7);
        context.fill();
      }
    }

    for (let index = 0; index < ROWS; index++) {
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'destination-out';
      context.beginPath();
      context.moveTo(-5, h + 5);
      for (let x = -5; x <= w + 26; x += 26) context.lineTo(x, ground(x, index) + 1);
      context.lineTo(w + 26, h + 5);
      context.fill();
      context.globalCompositeOperation = 'source-over';
      context.strokeStyle = ink;
      context.globalAlpha = pale(index);
      context.lineWidth = mix(0.8, 1.25, index / (ROWS - 1));
      context.beginPath();

      for (const tuft of tufts)
        if (tuft.row === index) {
          const y = ground(tuft.x, index) + 1;
          const b = windAt(tuft.x, index) * 7;
          const x = tuft.x + shift(index);

          for (let i = -1; i <= 1; i++) {
            context.moveTo(x + i * 2.4, y);

            context.quadraticCurveTo(
              x + i * 3,
              y - tuft.l * 0.6,
              x + i * 5 + tuft.a * 6 + b,
              y - tuft.l * (1 - Math.abs(i) * 0.25),
            );
          }
        }

      context.stroke();

      for (const tree of rows[index]) {
        if (tree.up <= 0.004) continue;
        const blow = Math.abs(windAt(tree.x, index)) + 0.1;
        const reach = tree.kind === 'fir' ? tree.w + Math.abs(tree.bend) * tree.h + 8 : 190;
        if (tree.x < -reach || tree.x > w + reach) continue;
        context.globalAlpha = 1;
        context.globalCompositeOperation = 'destination-out';
        context.beginPath();

        for (const [i, point] of tree.edge.entries()) {
          bend(tree, point.x, point.y, point.p, blow, A);

          if (i) context.lineTo(A.x, A.y);
          else context.moveTo(A.x, A.y);
        }

        context.fill();
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = pale(index);
        context.lineWidth = mix(0.75, 1.05, index / (ROWS - 1));
        context.beginPath();
        strokes(tree, tree.strokes, blow);

        for (const leave of tree.leaves) {
          bend(tree, leave.x, leave.y, leave.p, blow * 2.2, A);
          const a = leave.a + Math.sin(t * 6 + leave.p * 3) * 0.35 * Math.min(1, blow) + 1.57 - tree.bend * 6;
          const lx = Math.cos(a) * leave.l;
          const ly = Math.sin(a) * leave.l;
          context.moveTo(A.x, A.y);

          context.quadraticCurveTo(
            A.x + lx * 0.5 - ly * 0.32,
            A.y + ly * 0.5 + lx * 0.32,
            A.x + lx,
            A.y + ly,
          );

          context.quadraticCurveTo(A.x + lx * 0.5 + ly * 0.32, A.y + ly * 0.5 - lx * 0.32, A.x, A.y);
        }

        context.stroke();
        context.lineWidth = mix(0.9, 1.35, index / (ROWS - 1));
        context.beginPath();
        strokes(tree, tree.bold, blow);
        context.stroke();

        if (tree === twig?.o && owl.on && owl.up > 0.01) {
          context.globalAlpha = 1;
          drawOwl(context, owl, ink, glow, night);
        }
      }

      /* What is near a light takes its colour. */
      if (halo) {
        context.globalCompositeOperation = 'source-atop';

        for (const fly of flies)
          if (fly.row === index && fly.on > 0.03) {
            const z = (night ? 150 : 104) * s * (0.55 + 0.45 * fly.on) * fly.r;
            context.globalAlpha = Math.min(1, fly.on * (night ? 0.95 : 1));
            context.drawImage(halo, fly.x - z / 2, fly.y - z / 2, z, z);
          }

        context.globalCompositeOperation = 'source-over';
      }

      for (const fly of flies)
        if (fly.row === index) {
          const near = 0.7 + 0.3 * (index / (ROWS - 1));

          if (night && halo && fly.on > 0.03) {
            const z = 40 * near * fly.on * fly.r * s;
            context.globalAlpha = 0.55 * Math.min(1, fly.on);
            context.drawImage(halo, fly.x - z / 2, fly.y - z / 2, z, z);
          }

          context.fillStyle = fly.on > 0.12 ? glow : ink;
          context.globalAlpha = fly.on > 0.12 ? Math.min(1, 0.35 + fly.on) : 0.55 * pale(index);
          context.beginPath();

          context.arc(
            fly.x,
            fly.y,
            (1.15 + 1.9 * Math.min(1.25, fly.on)) * near * fly.r * Math.max(0.9, s),
            0,
            7,
          );

          context.fill();
        }

      if (index === 2)
        for (const whirl of whirls) {
          const n = whirl.track.length / 2;
          const from = Math.max(0, Math.floor(whirl.at - whirl.long));
          const to = Math.min(n - 1, Math.floor(whirl.at));
          if (to - from < 2) continue;
          context.strokeStyle = ink;
          context.globalAlpha = 0.75;
          context.lineWidth = 1.2;
          context.beginPath();
          context.moveTo(whirl.track[from * 2], whirl.track[from * 2 + 1]);
          for (let i = from + 1; i <= to; i++) context.lineTo(whirl.track[i * 2], whirl.track[i * 2 + 1]);
          context.stroke();
        }
    }

    context.globalAlpha = 1;

    if (opt.fade > 0) {
      context.globalCompositeOperation = 'destination-out';
      const y = h * (1 - opt.fade);
      const linearGradient = context.createLinearGradient(0, y, 0, h);
      linearGradient.addColorStop(0, 'rgb(0 0 0 / 0)');
      linearGradient.addColorStop(0.55, 'rgb(0 0 0 / .62)');
      linearGradient.addColorStop(1, '#000');
      context.fillStyle = linearGradient;
      context.fillRect(0, y, w, h - y + 1);
      context.globalCompositeOperation = 'source-over';
    }
  };

  /** Wind sets off. A pen line goes with it, and turns over once on the way. */
  const blow = (x: number, dir: number, a: number, y?: number) => {
    gusts.push({ x, dir, v: 330 + a * 190, a, wide: 150 * size() + 60, age: 0 });
    if (gusts.length > 6) gusts.shift();
    const track: number[] = [];
    let px = x;
    let py = y ?? h * mix(opt.level + 0.06, 0.82, any());
    const wave = any() * 7;
    const loop = 0.3 + any() * 0.3;
    const far = w * (0.55 + any() * 0.3);
    const big = (15 + any() * 9) * size();
    const y0 = py;
    let done = false;

    for (let g = 0; g < far; g += 3) {
      if (!done && g > far * loop) {
        done = true;
        const cx = px;
        const cy = py - big;

        for (let i = 0; i <= 40; i++) {
          const e = (i / 40) * Math.PI * 2;
          const q = big * (1 - i * 0.004);
          track.push(cx + dir * (Math.sin(e) * q + i * 0.55), cy + Math.cos(e) * q);
        }

        px = track[track.length - 2];
        py = track[track.length - 1];
      }

      px += dir * 3;
      py = mix(py, y0 + Math.sin(g / 88 + wave) * 15 - g * 0.02, 0.12);
      track.push(px, py);
    }

    whirls.push({ track, at: 0, v: 150, long: 0, row: 2 });
    if (whirls.length > 4) whirls.shift();
  };

  const spot = (): Spot & { row: number } => {
    let best = { x: w / 2, y: h * 0.8, row: 2 };
    let most = -1e9;
    const list = [...boxes(), ...things()];

    for (let i = 0; i < 9; i++) {
      const x = 14 + any() * (w - 28);
      const row = Math.floor(any() * ROWS);
      const y = ground(x, row) - (14 + any() * any() * h * (1 - opt.level) * 0.72);

      const hid = list.some(
        (box) => x > box.x - 16 && x < box.x + box.w + 16 && y > box.y - 16 && y < box.y + box.h + 16,
      );

      const s =
        (hid ? -900 : 0) -
        Math.min(0, ...flies.map((fly) => Math.hypot(fly.home.x - x, fly.home.y - y))) +
        Math.min(170, ...flies.map((fly) => Math.hypot(fly.home.x - x, fly.home.y - y))) +
        any() * 50;

      if (s > most) {
        most = s;
        best = { x, y, row };
      }
    }

    return best;
  };

  const add = (x: number, y: number, born = 0): Fly => {
    const point = spot();

    const place = {
      x,
      y,
      vx: (any() - 0.5) * 90,
      vy: -30 - any() * 60,
      row: point.row,
      clock: any(),
      pace: 0.4 + any() * 0.12,
      on: 0,
      born,
      home: { x: point.x, y: point.y },
      p: any() * 99,
      seat: any(),
      r: 0.8 + any() * 0.4,
    };

    flies.push(place);
    return place;
  };

  const want = () => Math.round(clamp(opt.flies, 0, 1) * clamp(w / 17, 24, 84));
  let lead: { a: Spot; b: Spot; k: number; r: number } | null = null;

  /** A place on the edge of what they are called to. */
  const round = (b: Box, k: number): Spot => {
    const m = 13;
    const W = b.w + m * 2;
    const H = b.h + m * 2;
    const all = 2 * (W + H);
    let d = k * all;
    if (d < W) return { x: b.x - m + d, y: b.y - m };
    d -= W;
    if (d < H) return { x: b.x + b.w + m, y: b.y - m + d };
    d -= H;
    if (d < W) return { x: b.x + b.w + m - d, y: b.y + b.h + m };
    return { x: b.x - m, y: b.y + b.h + m - (d - W) };
  };

  const step = (dt: number) => {
    hand.k += ((hand.on ? 1 : 0) - hand.k) * dt * 6;

    hand.vs +=
      ((hand.on ? clamp((w / 2 - hand.x) / w, -0.5, 0.5) : 0) - hand.sway) * 26 * dt - hand.vs * 9 * dt;

    hand.sway += hand.vs * dt;
    hand.vx *= Math.exp(-dt * 5);
    loud += (heard - loud) * Math.min(1, dt * (heard > loud ? 30 : 9));

    for (const gust of gusts) {
      gust.x += gust.dir * gust.v * dt;
      gust.age += dt;
      gust.a *= Math.exp(-dt * 0.16);
    }

    gusts = gusts.filter((gust) => gust.x > -500 && gust.x < w + 500 && gust.a > 0.03);

    for (const whirl of whirls) {
      whirl.at += whirl.v * dt;
      const n = whirl.track.length / 2;
      whirl.long = Math.min(70, whirl.at) * (whirl.at > n ? Math.max(0, 1 - (whirl.at - n) / 60) : 1);
      if (whirl.at > n) whirl.long = Math.max(0, 70 - (whirl.at - n)) + (whirl.at - n);
    }

    whirls = whirls.filter((whirl) => whirl.at < whirl.track.length / 2 + 70);

    if (opt.wind > 0 && (nextGust -= dt) <= 0) {
      nextGust = mix(9, 3.4, clamp(opt.wind, 0, 1)) * (0.7 + any() * 0.7);
      blow(-120, 1, 0.5 + opt.wind * (0.5 + any() * 0.5));
    }

    for (const row of rows)
      for (const tree of row) {
        if (tree.wait > 0) {
          tree.wait -= dt;
          continue;
        }

        tree.vu += ((1 - tree.up) * 62 - tree.vu * 10.5) * dt;
        tree.up += tree.vu * dt;
        let f = windAt(tree.x, tree.row) * (tree.kind === 'fir' ? 0.105 : 0.028);

        if (hand.k > 0.05) {
          const decay =
            Math.exp(-((hand.x - tree.x) ** 2) / 7000) *
            (hand.y > tree.y - tree.h - 40 && hand.y < tree.y + 20 ? 1 : 0);

          f += clamp(hand.vx / 5200, -0.16, 0.16) * decay * hand.k * (tree.kind === 'fir' ? 1 : 0.2);
        }

        const b = tree.beat * 2.1;
        tree.vb += ((f - tree.bend) * b * b - tree.vb * 1.25) * dt;
        tree.bend += tree.vb * dt;
      }

    if (lead) {
      lead.k += dt / 1.5;
      const e = Math.min(1, lead.k);
      const k = e * e * (3 - 2 * e);
      const fly = flies[0];

      if (fly) {
        fly.x = mix(lead.a.x, lead.b.x, k) + Math.sin(k * 9) * 26 * Math.sin(Math.PI * k);
        fly.y = mix(lead.a.y, lead.b.y, k) - Math.sin(Math.PI * k) * 46;
        fly.on = 1;
        fly.r = mix(lead.r / 3, 1.25, k);
        fly.vx = fly.vy = 0;
      }

      if (e >= 1) {
        lead = null;

        if (fly) {
          fly.r = 1.2;
          fly.clock = 0;
        }
      }
    }

    const box = api.meet?.() ?? null;
    const amount = flies.length;

    for (const [i, fly] of flies.entries()) {
      if (fly.born > 0) {
        fly.born -= dt;
        const q = flies[0];
        fly.x = q.x;
        fly.y = q.y;
        continue;
      }

      if (lead && !i) continue;
      const w1 = Math.sin(t * 0.83 + fly.p) + Math.sin(t * 1.37 + fly.p * 2.3);
      const w2 = Math.sin(t * 0.71 + fly.p * 1.7) + Math.sin(t * 1.61 + fly.p * 0.6);
      let gx = fly.home.x + w1 * 21;
      let gy = fly.home.y + w2 * 13;
      let pull = 1.5;
      let drag = 1.7;

      if (box) {
        const otherSpot = round(box, (i + fly.seat * 0.6) / amount);
        gx = otherSpot.x + w1 * 3.2;
        gy = otherSpot.y + w2 * 3.2;
        pull = 9;
        drag = 4.6;
      } else if (hand.k > 0.1) {
        const d = Math.hypot(hand.x - fly.x, hand.y - fly.y);

        if (d < 270) {
          const a = fly.p + t * (0.6 + fly.seat * 0.7) * (fly.seat > 0.5 ? 1 : -1);
          const rr = 24 + fly.seat * 74;
          const k = hand.k * Math.min(1, (270 - d) / 130);
          gx = mix(gx, hand.x + Math.cos(a) * rr, k);
          gy = mix(gy, hand.y + Math.sin(a) * rr * 0.72, k);
          pull = mix(pull, 7.5, k);
          drag = mix(drag, 3.4, k);
        }
      }

      const dx = gx - fly.x;
      const dy = gy - fly.y;
      const far = Math.hypot(dx, dy);
      const lim = far > 150 ? 150 / far : 1;
      const wx = windAt(fly.x, fly.row) * (box ? 6 : 34);
      fly.vx += (dx * lim * pull + wx - fly.vx * drag) * dt;
      fly.vy += (dy * lim * pull - fly.vy * drag) * dt;
      fly.x += fly.vx * dt;
      fly.y += fly.vy * dt;

      /* Its clock. */
      const sound = !!box && heard >= 0;

      fly.clock += dt * fly.pace;

      if (fly.clock >= 1) {
        fly.clock = 0;

        if (!sound)
          for (const otherFly of flies)
            if (otherFly !== fly && otherFly.clock > 0.16) {
              const distance = Math.hypot(otherFly.x - fly.x, otherFly.y - fly.y);
              if (distance < 230) otherFly.clock = Math.min(1, otherFly.clock + 0.06 * otherFly.clock);
            }
      }

      const own = fly.clock < 0.055 ? fly.clock / 0.055 : Math.exp(-(fly.clock - 0.055) * 6);

      const goal = sound
        ? clamp(
            0.14 + Math.pow(loud, 0.6) * (1.3 - fly.seat * 0.35) - 0.06 * Math.sin(fly.p * 9 + t * 3),
            0.08,
            1.25,
          )
        : own;

      fly.on += (goal - fly.on) * Math.min(1, dt * (goal > fly.on ? 26 : 10));
    }

    if (owl.on && twig) perch(dt);
  };

  /** The owl sits on its branch and goes with it. */
  const perch = (dt: number) => {
    bend(twig!.o, twig!.x, twig!.y, 0, 0, A);
    owl.x = A.x;
    owl.y = A.y;
    owl.size = 1.18 * size() * (w < 640 ? 1.1 : 1);
    owl.vu += ((1 - owl.up) * 130 - owl.vu * 15) * dt;
    owl.up += owl.vu * dt;
    owl.startle -= dt;
    owl.shut -= dt;
    if (owl.shut < 0) owl.shut = 2.2 + any() * 4.4;
    const listen = loud > 0.05 || (api.meet?.() ?? null) !== null;
    const lid = owl.shut < 0.13 ? 0 : owl.startle > 0 ? 1.12 : listen ? 0.86 : 1;
    owl.eyes += (lid - owl.eyes) * Math.min(1, dt * 26);
    owl.vp += (((owl.startle > 0.7 ? 1 : 0) - owl.puff) * 190 - owl.vp * 15) * dt;
    owl.puff += owl.vp * dt;

    if ((owl.next -= dt) < 0) {
      owl.next = 1.6 + any() * 3.4;
      const fly = flies[Math.floor(any() * flies.length)];

      owl.goal =
        fly && any() < 0.7
          ? { x: fly.x, y: fly.y }
          : { x: owl.x + (any() - 0.5) * 300, y: owl.y + (any() - 0.4) * 160 };
    }

    const box = listen ? api.meet?.() : null;

    const to = hand.on
      ? { x: hand.x, y: hand.y }
      : box
        ? { x: box.x + box.w / 2, y: box.y + box.h / 2 }
        : owl.goal;

    const gx = clamp((to.x - owl.x) / 190, -1, 1);
    const gy = clamp((to.y - owl.y + 44) / 190, -1, 1);
    const q = Math.min(1, dt * 9);
    owl.look.x += (gx - owl.look.x) * q;
    owl.look.y += (gy - owl.look.y) * q;
    const lay = listen && !hand.on ? Math.sin(t * 0.52) * 0.42 : gx * 0.1;
    owl.tilt += (lay - owl.tilt) * Math.min(1, dt * 4.5);
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);

    if (!real) {
      raf = requestAnimationFrame(frame);
      return;
    }

    let dt = Math.min(0.05, real);
    t += dt;
    const s = api.sound?.() ?? 0;
    heard = Number.isFinite(s) ? clamp(s, 0, 1) : 0;
    for (; dt > 0; dt -= 0.0085) step(Math.min(dt, 0.0085));
    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && on && !calm && !dead && begun) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  /** One still picture: all of them light up at once. */
  const rest = () => {
    if (!w) return;

    for (const row of rows.flat()) {
      row.up = 1;
      row.vu = row.wait = row.vb = 0;
      row.bend = 0.008;
    }

    gusts = [];
    whirls = [];
    hand.k = hand.sway = 0;
    lead = null;
    while (flies.length < want()) add(0, 0);

    for (const fly of flies) {
      fly.x = fly.home.x;
      fly.y = fly.home.y;
      fly.born = 0;
      fly.on = 0.35 + 0.65 * fly.seat;
    }

    owl.on = opt.owl;

    if (owl.on && twig) {
      owl.up = 1;
      owl.startle = 0;
      bend(twig.o, twig.x, twig.y, 0, 0, A);

      Object.assign(owl, {
        x: A.x,
        y: A.y,
        size: 1.18 * size() * (w < 640 ? 1.1 : 1),
        tilt: -0.12,
        eyes: 1,
        puff: 0,
        look: { x: -0.5, y: 0.2 },
      });
    }

    paint();
  };

  const lay = () => {
    plan();

    for (const fly of flies) {
      const point = spot();
      fly.home = { x: point.x, y: point.y };
      fly.row = point.row;
      fly.x = clamp(fly.x, 0, w);
      fly.y = clamp(fly.y, 0, h);
    }
  };

  const count = () => {
    const n = want();

    while (flies.length < n) {
      const fly = flies[Math.floor(any() * flies.length)];
      add(fly?.x ?? w / 2, fly?.y ?? h * 0.7);
    }

    flies.length = Math.min(flies.length, n);
  };

  let wideAt = 0;
  let tallAt = 0;

  const api: WoodScene = {
    size(a, b) {
      const same = a === wideAt && Math.abs(b - tallAt) < 2;
      w = a;
      h = b;
      if (!begun || same) return;
      wideAt = a;
      tallAt = b;
      lay();

      if (calm) rest();
      else paint();
    },

    begin() {
      plan();
      wideAt = w;
      tallAt = h;
      begun = true;

      if (calm) {
        api.left?.();
        rest();
        return;
      }

      const point = api.start?.();
      const place = point ?? { x: w * 0.5, y: h * opt.level, r: 3.5 };

      const otherPoint = {
        x: clamp(place.x + (w > 700 ? 90 : 20), 30, w - 30),
        y: h * mix(opt.level, 1, 0.62),
      };

      if (want() > 0) {
        const fly = add(place.x, place.y);
        fly.home = { ...otherPoint };
        fly.row = 3;
        lead = { a: { x: place.x, y: place.y }, b: otherPoint, k: 0, r: place.r };
        for (let i = 1; i < want(); i++) add(place.x, place.y, 0.55 + i * 0.055);
        api.left?.();
      }

      for (const row of rows.flat())
        row.wait = 0.25 + Math.abs(row.x - otherPoint.x) / 1150 + row.row * 0.07 + any() * 0.1;

      owl.on = opt.owl;
      owl.up = 0;

      if (owl.on) {
        const up = owl;

        setTimeout(() => {
          if (!dead) up.vu = 3;
        }, 0);
      }

      nextGust = 3.2;
      paint();
      go();
    },

    colours() {
      const otherLook = look();
      ink = otherLook.ink;
      glow = otherLook.glow;
      night = otherLook.night;
      lights();
      if (rows.length) paint();
    },

    options(woodOptions) {
      const again = woodOptions.level !== opt.level || woodOptions.fade !== opt.fade;
      opt = woodOptions;
      if (!begun) return;
      if (again) lay();
      count();

      if (opt.owl && !owl.on) {
        owl.on = true;
        owl.up = 0;
      }

      if (!opt.owl) owl.on = false;
      if (calm) rest();
      else go();
    },

    calm(next) {
      calm = next;

      if (next) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (begun) rest();
      } else go();
    },

    far(next) {
      if (next) pace.drop();
      else paint();
    },

    awake(next) {
      on = next;

      if (next) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    move(x, y, ms) {
      if (hand.on && ms > hand.ms)
        hand.vx += clamp((x - hand.x) / ((ms - hand.ms) / 1000), -2400, 2400) * 0.35;

      hand.vx = clamp(hand.vx, -2600, 2600);
      hand.x = x;
      hand.y = y;
      hand.ms = ms;
      hand.on = true;
    },

    leave() {
      hand.on = false;
    },

    press(x, y) {
      if (calm || !begun) return;
      if (y < h * opt.level * 0.6 && !hand.on) return;
      api.gust({ x, y });
    },

    gust(from) {
      if (!begun || calm) return;
      if (!from) {
        blow(-120, 1, 1.25);
        return;
      }

      blow(from.x, 1, 1.1, from.y);
      blow(from.x, -1, 1.1, from.y + 10);

      for (const fly of flies) {
        const dx = fly.x - from.x;
        const dy = fly.y - from.y;
        const d = Math.hypot(dx, dy) + 12;
        const decay = Math.exp(-d / 190);
        fly.vx += (dx / d) * 620 * decay;
        fly.vy += (dy / d) * 420 * decay;
        fly.clock = Math.min(1, 1 - Math.min(0.5, d / 900));
      }

      if (owl.on) {
        const d = Math.hypot(from.x - owl.x, from.y - owl.y);
        owl.startle = d < 150 ? 2.2 : 1.1;
        owl.goal = from;
        owl.next = 2.5;
      }
    },

    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };

  return api;
}
