import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { drawCat } from './cat';
import { build, dice, draw, glass, PAD, top, type House, type Kind, type Window_ } from './houses';

/**
 * A town on a hill, with somebody at home. The houses are drawn once, each on its own piece of paper, and
 * then only moved: that is why it costs little.
 */
export type TownOptions = { level: number; lights: number; cat: boolean; fade: number };

type Box = { x: number; y: number; w: number; h: number };
type Spot = { x: number; y: number };

export type TownScene = Scene<TownOptions> & {
  visit: (from?: Spot) => void;
  words?: () => Box[];
  things?: () => Box[];
  start?: () => (Spot & { r: number }) | null;
  left?: () => void;
};

const LEAN = 0.32;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));

export function createTown(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: TownOptions,
): TownScene | null {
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
  let ink = '#000';
  let glow = '#f00';
  let night = false;
  let dpr = 0;
  const pace = createPace(canvas);
  let halo: HTMLCanvasElement | null = null;
  const any = dice(77);
  let rows: House[][] = [];
  let stars: { x: number; y: number; r: number; p: number }[] = [];
  const hand = { x: 0, y: 0, k: 0, vk: 0, on: false, sway: 0, vs: 0 };
  let begin0 = { x: 0, y: 0 };

  /* The light that goes from window to window. */
  type Goal = { o: House; q: Window_ };

  const lamp = {
    on: false,
    x: 0,
    y: 0,
    r: 4,
    k: 0,
    time: 1,
    a: { x: 0, y: 0 },
    up: 0,
    to: null as Goal | null,
    wait: 0,
    hops: 0,
    whole: false,
    trail: [] as Spot[],
  };

  let spread = 0;

  const cat = {
    on: false,
    x: 0,
    y: 0,
    dir: 1 as 1 | -1,
    goal: 0,
    sit: 1,
    vsit: 0,
    go: 0,
    step: 0,
    tilt: 0,
    air: 0,
    from: { x: 0, y: 0 },
    land: { x: 0, y: 0 },
    rise: 0,
    long: 0.4,
    rest: 3,
    look: { x: 0, y: 0 },
    face: 0,
    blink: 1,
    shut: 2,
  };

  let ROWS = 5;
  let CAT = 3;
  const pale = (r: number) => 0.42 + 0.58 * Math.pow(r / (ROWS - 1), 0.9);
  const boxes = () => api.words?.() ?? [];
  const things = () => api.things?.() ?? [];
  const size = () => clamp(w / 1150, 0.78, 1.2);

  /** The town makes room for the words: where they stand, the houses are low. */
  const plan = () => {
    const seed = dice(4711 + Math.round(w / 400));
    const list = boxes();
    rows = [];
    const sky = h * opt.level;
    const low = Math.max(120, h - sky);

    /* Enough streets that no house stands in the air. */
    ROWS = clamp(Math.round(low / (size() * 92)), 4, 8);

    for (let r = 0; r < ROWS; r++) {
      const near = r / (ROWS - 1);
      const s = mix(0.56, 1.12, near) * size();
      const row: House[] = [];
      let x = -70 - seed() * 40;
      const tower = r === 1 ? w * (w < 700 ? 0.78 : 0.7) : r === 2 ? w * 0.15 : -1;
      let stood = false;

      while (x < w + 50) {
        const isTower: boolean = tower >= 0 && !stood && x > tower;
        const p = seed();

        const kind: Kind = isTower
          ? 'tower'
          : p < 0.4
            ? 'gable'
            : p < 0.62
              ? 'eaves'
              : p < 0.82
                ? 'steps'
                : 'round';

        stood ||= isTower;
        const wide = isTower ? 42 : kind === 'eaves' ? 72 + seed() * 46 : 46 + seed() * 34;
        let floors = isTower ? 2 : 2 + Math.floor(seed() * 3 + (r < 2 ? 0.4 : 0));
        let house = build(kind, wide, floors, r, seed);
        const mid = (x + (house.w * s) / 2) / w;
        const side = Math.pow(Math.abs(mid * 2 - 1), 1.7);

        const foot =
          sky +
          low * mix(0.36, 1.2, Math.pow(near, 0.92)) -
          side * low * 0.24 * (1 - near) +
          (seed() - 0.5) * 10 * s;

        const room = Math.max(
          -1e9,
          ...list
            .filter((box) => x < box.x + box.w + 26 && x + (house.w + house.d) * s > box.x - 26)
            .map((box) => box.y + box.h + 30),
        );

        const topOf = () => foot - (house.h + house.r + LEAN * house.d + (house.vane ? 14 : 0)) * s;

        while (topOf() < room && floors > 1 && !isTower) {
          floors--;
          house = build(kind, wide, floors, r, seed);
        }

        if (topOf() < room && isTower) {
          x += 1;
          continue;
        }

        house.x = x;
        house.y = foot;
        house.s = s;
        house.flip = mid > 0.5;
        house.up = begun ? 1 : 0;
        if (r > 1 && seed() < 0.75) house.smoke = 0;
        if (topOf() >= room) row.push(house);
        const lap = house.flip || !house.d ? 0 : house.d * 0.45;
        x += (house.w + house.d - lap + (seed() < 0.18 ? 8 + seed() * 14 : -1)) * s;
      }

      rows.push(row);
    }

    for (const [r, row] of rows.entries())
      for (const house of row)
        for (const pane of house.wins) {
          const spot = place(house, pane);

          const before = rows
            .slice(r + 1)
            .some((houses) =>
              houses.some(
                (candidate) =>
                  spot.x > candidate.x - 2 &&
                  spot.x < candidate.x + (candidate.w + candidate.d) * candidate.s + 2 &&
                  spot.y + pane.h * house.s * 0.4 >
                    candidate.y - top(candidate, (spot.x - candidate.x) / candidate.s) * candidate.s,
              ),
            );

          pane.seen =
            !before &&
            !row.some(
              (candidate) =>
                candidate !== house &&
                candidate.x > house.x &&
                spot.x > candidate.x &&
                spot.x < candidate.x + candidate.w * candidate.s &&
                !candidate.flip,
            ) &&
            spot.x > 6 &&
            spot.x < w - 6 &&
            spot.y < h * (1 - opt.fade * 0.7);
        }

    stars = Array.from({ length: Math.round(w / 34) }, () => ({
      x: seed() * w,
      y: seed() * h * 0.72,
      r: 0.5 + seed() * 0.9,
      p: seed() * 7,
    })).filter(
      (point) =>
        list.every(
          (box) =>
            point.x < box.x - 14 ||
            point.x > box.x + box.w + 14 ||
            point.y < box.y - 14 ||
            point.y > box.y + box.h + 14,
        ) && point.y < line(point.x, 0) - 30,
    );

    /* The cat goes over the nearest roofs that are not faded away. */
    CAT = ROWS - 2;

    const clear = h * (1 - opt.fade) - 34 * size();

    while (
      CAT > 1 &&
      rows[CAT].reduce((sum, house) => sum + house.y - (house.h + house.r * 0.6) * house.s, 0) /
        Math.max(1, rows[CAT].length) >
        clear
    )
      CAT--;

    sheets();
  };

  const sheets = () => {
    dpr = pace.fit(w, h);
    for (const row of rows.flat()) draw(row, ink, dpr, night);
    const element = document.createElement('canvas');
    element.width = element.height = 64;
    const ctx = element.getContext('2d')!;
    const [a, b, d] = rgb(glow).map((count) => Math.round(count * 255));
    const radialGradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    radialGradient.addColorStop(0, `rgb(${a} ${b} ${d} / .55)`);
    radialGradient.addColorStop(0.35, `rgb(${a} ${b} ${d} / .2)`);
    radialGradient.addColorStop(1, `rgb(${a} ${b} ${d} / 0)`);
    ctx.fillStyle = radialGradient;
    ctx.fillRect(0, 0, 64, 64);
    halo = element;
  };

  const high = (house: House) =>
    Math.max(0, house.up * (1 + (house.lift + house.hop) / ((house.h + house.r) * house.s)));

  const shift = (r: number) => hand.sway * (r / (ROWS - 1) - 0.35) * 30;

  const place = (house: House, pane: Window_): Spot => ({
    x:
      house.x +
      shift(house.row) +
      (house.flip ? house.w + house.d - pane.x - pane.w / 2 : pane.x + pane.w / 2) * house.s,
    y: house.y + (pane.y + pane.h / 2) * house.s * (begun ? high(house) : 1),
  });

  /** The line of the roofs of one row and all before it. */
  const line = (x: number, r: number, only = false) => {
    let y = h + 60;

    for (let i = r; i < (only ? r + 1 : ROWS); i++) {
      const dx = shift(i);

      for (const house of rows[i] ?? []) {
        if (x < house.x + dx - 4 || x > house.x + dx + (house.w + house.d) * house.s + 4) continue;
        const k = top(house, (x - house.x - dx) / house.s);
        if (k > 0) y = Math.min(y, house.y - k * house.s * (begun ? high(house) : 1));
      }
    }

    return y;
  };

  const roof = (x: number) => line(x, CAT, true);

  const free = (x: number) =>
    x > 30 &&
    x < w - 30 &&
    things().every(
      (box) => x < box.x - 26 || x > box.x + box.w + 26 || roof(x) < box.y || roof(x) - 40 > box.y + box.h,
    );

  const flat = (x: number) => Math.abs(roof(x - 6) - roof(x + 6)) < 5;

  const stroll = () => {
    let best = cat.x;
    let most = -1e9;

    for (let i = 0; i < 24; i++) {
      const x = 30 + any() * (w - 60);

      const s =
        (free(x) ? 0 : -2000) +
        (flat(x) ? 90 : 0) -
        Math.abs(Math.abs(x - cat.x) - 190) * 0.5 -
        (roof(x) > h - 40 ? 900 : 0) +
        any() * 60;

      if (s > most) {
        most = s;
        best = x;
      }
    }

    return best;
  };

  const homes = () =>
    rows.flatMap((row) =>
      row.flatMap((house) => house.wins.filter((pane) => pane.seen).map((pane) => ({ o: house, q: pane }))),
    );

  let all: Goal[] = [];

  const paint = () => {
    if (!w || !h || !begun) return;
    const d = pace.fit(w, h);
    if (d !== dpr) sheets();
    context.setTransform(d, 0, 0, d, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, w, h);
    context.lineCap = context.lineJoin = 'round';

    if (night) {
      context.fillStyle = ink;

      for (const star of stars) {
        context.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.8 + star.p);
        context.beginPath();
        context.arc(star.x + hand.sway * -5, star.y, star.r, 0, 7);
        context.fill();
      }
    }

    for (const [r, row] of rows.entries()) {
      for (const house of row) {
        const k = high(house);
        if (k <= 0.004 || !house.paper) continue;
        const x = house.x + shift(r) - PAD * house.s;
        const wide = house.paper.width / dpr;
        const tall = (house.paper.height / dpr) * k;
        const y = house.y - tall;
        if (x > w || x + wide < 0) continue;
        if (house.smoke && house.pipe && house.up > 0.9) smoke(house, k);
        context.globalAlpha = 1;
        context.globalCompositeOperation = 'destination-out';
        context.drawImage(house.paper, x, y, wide, tall);
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = pale(r);
        context.drawImage(house.ink!, x, y, wide, tall);
        if (house.wins.some((pane) => pane.on > 0.01)) panes(house, r, k);
        if (house.kind === 'tower' && house.up > 0.5) clock(house, k);
        if (night && halo) {
          context.globalCompositeOperation = 'lighter';

          for (const pane of house.wins)
            if (pane.on > 0.05 && pane.seen) {
              const spot = place(house, pane);
              const s = 46 * house.s * (0.7 + 0.3 * pane.on);
              context.globalAlpha = 0.5 * Math.min(1.3, pane.on);
              context.drawImage(halo, spot.x - s / 2, spot.y - s / 2, s, s);
            }

          context.globalCompositeOperation = 'source-over';
        }
      }

      if (r === CAT && cat.on) {
        context.globalAlpha = 1;
        drawCat(context, { ...cat, size: 1.08 * size(), t }, ink);
      }
    }

    context.globalAlpha = 1;

    if (lamp.on) {
      context.globalCompositeOperation = 'source-over';

      if (lamp.trail.length > 1) {
        context.strokeStyle = glow;

        for (let i = 1; i < lamp.trail.length; i++) {
          context.globalAlpha = (i / lamp.trail.length) * 0.5;
          context.lineWidth = (lamp.r * 1.5 * i) / lamp.trail.length;
          context.beginPath();
          context.moveTo(lamp.trail[i - 1].x, lamp.trail[i - 1].y);
          context.lineTo(lamp.trail[i].x, lamp.trail[i].y);
          context.stroke();
        }
      }

      context.globalAlpha = 1;
      if (night && halo) context.drawImage(halo, lamp.x - 26, lamp.y - 26, 52, 52);
      context.fillStyle = glow;
      context.beginPath();
      context.arc(lamp.x, lamp.y, lamp.r, 0, 7);
      context.fill();
    }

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

  /** Light behind the glass, with the bars of the window left out of it. */
  const panes = (house: House, r: number, k: number) => {
    context.save();
    context.translate(house.x + shift(r) + (house.flip ? (house.w + house.d) * house.s : 0), house.y);
    context.scale(house.flip ? -house.s : house.s, house.s * k);
    const full = mix(0.8, 1, r / (ROWS - 1));
    context.fillStyle = glow;

    for (const pane of house.wins)
      if (pane.on > 0.01) {
        context.globalAlpha = Math.min(1, pane.on) * full;
        glass(context, pane);
        context.fill();
      }

    context.globalCompositeOperation = 'destination-out';
    context.globalAlpha = 0.62;
    context.lineWidth = 1;
    context.beginPath();

    for (const pane of house.wins)
      if (pane.on > 0.3) {
        const bar = pane.y + pane.h * (pane.round ? 0.5 : 0.38);
        context.moveTo(pane.x + pane.w / 2, pane.y + 0.8);
        context.lineTo(pane.x + pane.w / 2, pane.y + pane.h - 0.8);
        context.moveTo(pane.x + 0.8, bar);
        context.lineTo(pane.x + pane.w - 0.8, bar);
      }

    context.stroke();
    context.restore();
  };

  const smoke = (house: House, k: number) => {
    const point = house.pipe!;

    const x0 =
      house.x + shift(house.row) + (house.flip ? house.w + house.d - point.x - 4 : point.x + 4) * house.s;

    const y0 = house.y + (point.y - 5) * house.s * k;
    context.strokeStyle = ink;
    context.lineWidth = 1.15;
    const n = 22;

    const pt = (i: number): Spot => {
      const wave = Math.sin(t * 1.15 - i * 0.46 + house.smoke * 3) * (0.6 + i * 0.42);
      const y = y0 - i * 4.1 * house.s;
      let x = x0 + (wave + i * i * 0.055) * house.s;

      if (hand.k > 0.01) {
        const decay = Math.exp(-((y - hand.y) ** 2 + (x - hand.x) ** 2) / 5200) * hand.k;
        x += (x < hand.x ? -1 : 1) * 20 * decay;
      }

      return { x, y };
    };

    let spot = pt(0);

    for (let g = 0; g < 4; g++) {
      context.globalAlpha = pale(house.row) * (0.85 - g * 0.22);
      context.beginPath();
      context.moveTo(spot.x, spot.y);

      for (let i = g * 6 + 1; i <= Math.min(n, g * 6 + 6); i++) {
        spot = pt(i);
        context.lineTo(spot.x, spot.y);
      }

      context.stroke();
    }
  };

  /** It shows what time it is. */
  const clock = (house: House, k: number) => {
    const x = house.x + shift(house.row) + (house.flip ? house.d + house.w / 2 : house.w / 2) * house.s;
    const y = house.y - (house.h - 24) * house.s * k;
    const date = new Date();
    const m = date.getMinutes() + date.getSeconds() / 60;
    context.strokeStyle = ink;

    for (const [a, l, b] of [
      [((date.getHours() % 12) + m / 60) / 12, 6.2, 2.1],
      [m / 60, 9.6, 1.4],
    ]) {
      context.lineWidth = b * house.s * 1.1;
      context.beginPath();
      context.moveTo(x, y);

      context.lineTo(
        x + Math.sin(a * Math.PI * 2) * l * house.s,
        y - Math.cos(a * Math.PI * 2) * l * house.s,
      );

      context.stroke();
    }
  };

  /** Off to a window. */
  const fly = (to: Goal, whole = false) => {
    lamp.on = true;
    lamp.a = { x: lamp.x, y: lamp.y };
    lamp.to = to;
    lamp.k = 0;
    lamp.whole = whole;
    const spot = place(to.o, to.q);
    const d = Math.hypot(spot.x - lamp.x, spot.y - lamp.y);
    lamp.time = 0.34 + d / 1150;
    lamp.up = 26 + d * 0.2;
    lamp.trail = [];
  };

  const next = (): Goal | null => {
    const list = all.filter((goal) => !goal.q.lit);

    const near = list.filter((goal) => {
      const spot = place(goal.o, goal.q);
      const d = Math.hypot(spot.x - lamp.x, spot.y - lamp.y);
      return d > 70 && d < 330;
    });

    const goals = near.length ? near : list;
    return goals.length ? goals[Math.floor(any() * goals.length)] : null;
  };

  const lit = () => all.reduce((sum, goal) => sum + goal.q.lit, 0);
  const want = () => Math.round(all.length * clamp(opt.lights, 0, 1));

  /** A light is passed on to a window close by. */
  const pass = () => {
    const dark = all.filter((goal) => !goal.q.lit);
    if (!dark.length) return;
    let best = dark[0];
    let most = 1e9;
    const lamps = all.filter((goal) => goal.q.lit).map((goal) => place(goal.o, goal.q));

    for (let i = 0; i < 9; i++) {
      const goal = dark[Math.floor(any() * dark.length)];
      const spot = place(goal.o, goal.q);

      const d =
        Math.min(...lamps.map((otherLamp) => Math.hypot(otherLamp.x - spot.x, otherLamp.y - spot.y)), 900) +
        any() * 40;

      if (d < most) {
        most = d;
        best = goal;
      }
    }

    best.q.lit = 1;
  };

  const go2 = (x: number) => {
    cat.goal = clamp(x, 26, w - 26);
    cat.rest = 0;
  };

  const step = (dt: number) => {
    hand.vk += ((hand.on ? 1 : 0) - hand.k) * 90 * dt - hand.vk * 16 * dt;
    hand.k += hand.vk * dt;

    hand.vs +=
      ((hand.on ? clamp((w / 2 - hand.x) / w, -0.5, 0.5) : 0) - hand.sway) * 26 * dt - hand.vs * 9 * dt;

    hand.sway += hand.vs * dt;

    for (const row of rows)
      for (const house of row) {
        if (house.wait > 0) {
          house.wait -= dt;
          continue;
        }

        house.vu += ((1 - house.up) * 120 - house.vu * 13) * dt;
        house.up += house.vu * dt;
        const cx = house.x + ((house.w + house.d) / 2) * house.s;
        const cy = house.y - (house.h + house.r * 0.5) * house.s;
        const e = hand.k * Math.exp(-((hand.x - cx) ** 2) / 9000 - (hand.y - cy) ** 2 / 16000);
        house.vl += ((e * 17 * house.s - house.lift) * 130 - house.vl * 13) * dt;
        house.lift += house.vl * dt;
        house.vh += (-house.hop * 260 - house.vh * 9) * dt;
        house.hop += house.vh * dt;

        for (const pane of house.wins) {
          let to = pane.lit;

          if (hand.k > 0.02 && !pane.lit && pane.seen) {
            const spot = place(house, pane);
            const decay = Math.exp(-((hand.x - spot.x) ** 2 + (hand.y - spot.y) ** 2) / 3600) * hand.k;
            if (decay > 0.16) to = Math.min(1, decay * 1.3);
          }

          if (to === pane.on && pane.v === 0) continue;
          pane.v += ((to - pane.on) * 150 - pane.v * 17) * dt;
          pane.on += pane.v * dt;

          if (Math.abs(to - pane.on) < 0.003 && Math.abs(pane.v) < 0.01) {
            pane.on = to;
            pane.v = 0;
          }
        }
      }

    if (lamp.on && lamp.to) {
      lamp.k += dt / lamp.time;
      const spot = place(lamp.to.o, lamp.to.q);
      const k = Math.min(1, lamp.k);
      const e = k * k * (3 - 2 * k);
      lamp.x = mix(lamp.a.x, spot.x, e);
      lamp.y = mix(lamp.a.y, spot.y, e) - Math.sin(Math.PI * e) * lamp.up;
      lamp.r = mix(lamp.r, 3.6 * lamp.to.o.s + 0.6, dt * 6);
      lamp.trail.push({ x: lamp.x, y: lamp.y });
      if (lamp.trail.length > 34) lamp.trail.shift();
      if (k >= 1) {
        const house = lamp.to.o;
        lamp.to.q.lit = 1;
        lamp.to.q.v += 7;
        house.vh -= 46 * house.s;
        lamp.on = false;
        lamp.hops++;
        if (lamp.whole) for (const pane of house.wins) if (pane.seen) pane.lit = 1;
        lamp.wait = lamp.hops < 9 ? 0.14 : 5 + any() * 6;
      }
    } else if (all.length && (lamp.wait -= dt) <= 0) {
      const n = lit();
      const goal = n < want() || lamp.hops < 3 ? next() : null;

      if (goal && want() > 0) fly(goal);
      else {
        lamp.wait = 4 + any() * 6;

        if (n > 3 && want() < all.length && want() > 0) {
          const goals = all.filter((candidate) => candidate.q.lit);
          const off = goals[Math.floor(any() * goals.length)];
          const spot = place(off.o, off.q);
          const to = next();

          if (to) {
            off.q.lit = 0;
            lamp.x = spot.x;
            lamp.y = spot.y;
            fly(to);
          }
        }
      }
    }

    if (lamp.hops > 1 && (spread -= dt) <= 0) {
      const n = lit();
      const m = want();
      for (let i = 0; i <= Math.abs(m - n) / 70 && n < m; i++) pass();

      for (let i = 0; i <= (n - m) / 70 && n - i > m; i++) {
        const goals = all.filter((goal) => goal.q.lit);
        goals[Math.floor(any() * goals.length)].q.lit = 0;
      }

      spread = clamp(2.6 / (6 + Math.abs(m - n) * 0.35), 0.03, 0.25);
    }

    if (cat.on) walk(dt);
  };

  const walk = (dt: number) => {
    const point = cat;
    point.shut -= dt;
    if (point.shut < 0) point.shut = 2.4 + any() * 4;
    point.blink = point.shut < 0.09 ? 0 : 1;
    const seen = hand.on && hand.k > 0.2;
    const hx = clamp((hand.x - point.x) / 160, -1, 1);
    const hy = clamp((hand.y - point.y + 20) / 160, -1, 1);
    point.look.x += ((seen ? hx * point.dir : 0) - point.look.x) * dt * 6;
    point.look.y += ((seen ? hy : 0) - point.look.y) * dt * 6;

    if (point.air) {
      point.air = Math.min(1, point.air + dt / point.long);
      const k = point.air;
      point.land.y = roof(point.land.x);
      point.x = mix(point.from.x, point.land.x, k);
      point.y = mix(point.from.y, point.land.y, k) - Math.sin(Math.PI * k) * point.rise;

      point.tilt =
        clamp((point.land.y - point.from.y) / 60, -0.3, 0.3) * (1 - k) * point.dir -
        Math.cos(Math.PI * k) * 0.3 * point.dir;

      if (k >= 1) {
        point.air = 0;
        point.y = point.land.y;
      }

      return;
    }

    const far = point.goal - point.x;
    const going = point.rest <= 0 && Math.abs(far) > 4;

    if (!going) {
      if (point.rest <= 0) point.rest = 3.5 + any() * 6;
      point.rest -= dt;
      if (point.rest <= 0) point.goal = stroll();
    }

    const sit = going || point.rest < 0.35 ? 0 : 1;
    point.vsit += ((sit - point.sit) * 120 - point.vsit * 18) * dt;
    point.sit = clamp(point.sit + point.vsit * dt, 0, 1.04);
    point.face += ((point.sit > 0.8 ? 1 : 0) - point.face) * dt * 5;
    const pace = (Math.abs(far) > 260 ? 92 : 50) * size();
    point.go += ((going && point.sit < 0.25 ? 1 : 0) - point.go) * dt * 7;

    if (going && point.sit < 0.25) {
      point.dir = far > 0 ? 1 : -1;
      const y = roof(point.x + point.dir * 13 * size());

      if (Math.abs(y - point.y) > 17 * size()) {
        let x = point.x + point.dir * 26 * size();
        let best = x;
        let flat0 = 1e9;

        for (let i = 0; i < 8; i++) {
          x += point.dir * 5;
          const f = Math.abs(roof(x - 5) - roof(x + 5)) + i * 1.5 + (roof(x) > h ? 200 : 0);

          if (f < flat0) {
            flat0 = f;
            best = x;
          }
        }

        point.from = { x: point.x, y: point.y };
        point.land = { x: clamp(best, 14, w - 14), y: roof(best) };
        point.rise = 18 + Math.max(0, point.from.y - point.land.y) * 0.45;
        point.long = 0.36 + Math.abs(point.land.y - point.from.y) / 520;
        point.air = 0.001;
        return;
      }

      point.x += point.dir * Math.min(Math.abs(far), pace * point.go * dt);
      point.step += pace * point.go * dt * 0.24;
    }

    const a = roof(point.x - 7);
    const b = roof(point.x + 7);
    const g = roof(point.x);
    point.y += (g - point.y) * Math.min(1, dt * 16);
    if (point.y < g - 60 || point.y > g + 40) point.y = g;

    point.tilt +=
      (clamp(Math.atan2(b - a, 14), -0.7, 0.7) * (1 - point.sit * 0.85) - point.tilt) * Math.min(1, dt * 9);
  };

  const seat = () => {
    let best = w * 0.7;
    let most = -1e9;

    for (let i = 0; i < 60; i++) {
      const x = 40 + (i / 59) * (w - 80);

      const s =
        (free(x) ? 0 : -2000) +
        (flat(x) ? 120 : 0) -
        Math.abs(x - w * (w < 700 ? 0.6 : 0.72)) * 0.25 -
        Math.abs(roof(x) - h * 0.8) * 0.5;

      if (s > most) {
        most = s;
        best = x;
      }
    }

    return best;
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

  /** One still picture: half the town is at home, and the cat sits. */
  const rest = () => {
    if (!w) return;

    for (const row of rows.flat()) {
      row.up = 1;
      row.vu = row.wait = row.lift = row.vl = row.hop = row.vh = 0;
    }

    hand.k = hand.sway = 0;
    lamp.on = false;
    const pick = dice(9);
    const list = [...all].map((goal) => [pick(), goal] as const).sort((a, b) => a[0] - b[0]);

    list.forEach(([, goal], i) => {
      goal.q.lit = goal.q.on = i < want() ? 1 : 0;
      goal.q.v = 0;
    });

    cat.on = opt.cat;
    cat.x = seat();
    cat.y = roof(cat.x);
    Object.assign(cat, { sit: 1, face: 1, tilt: 0, air: 0, go: 0, rest: 4, blink: 1 });
    paint();
  };

  const lay = () => {
    const n = lit();
    plan();
    all = homes();

    for (let i = 0; i < n && lit() < want(); i++) {
      const goal = all[Math.floor(any() * all.length)];
      goal.q.lit = goal.q.on = 1;
    }

    if (cat.on) {
      cat.x = clamp(cat.x, 30, w - 30);
      cat.goal = clamp(cat.goal, 30, w - 30);
      cat.air = 0;
      cat.y = roof(cat.x);
    }
  };

  let wideAt = 0;
  let tallAt = 0;

  const api: TownScene = {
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
      all = homes();

      if (calm) {
        api.left?.();
        rest();
        return;
      }

      const point = api.start?.();
      lamp.x = point ? point.x : w * 0.5;
      lamp.y = point ? point.y : line(w * 0.5, 0) - 60;
      lamp.r = point ? point.r : 3.5;
      begin0 = { x: lamp.x, y: Math.max(lamp.y, h * opt.level) };

      for (const row of rows.flat()) {
        const x = row.x + (row.w * row.s) / 2;
        row.wait = 0.05 + Math.abs(x - begin0.x) / 1500 + row.row * 0.09 + any() * 0.08;
      }

      if (opt.cat) {
        cat.on = false;
      }

      const first = all.filter(
        (goal) => goal.o.row > 1 && !goal.o.vane && Math.abs(place(goal.o, goal.q).x - lamp.x) < w * 0.3,
      );

      lamp.wait = 0;
      const to = (first.length ? first : all)[Math.floor(any() * (first.length || all.length))];

      if (to && want() > 0) {
        fly(to, true);
        lamp.time = 1.15;
        lamp.up = 90;
        api.left?.();
      }

      setTimeout(() => {
        if (dead || calm || !opt.cat) return;
        cat.x = seat();
        cat.y = roof(cat.x);
        cat.goal = cat.x;
        cat.from = { x: cat.x + (cat.x > w / 2 ? 34 : -34), y: h };

        Object.assign(cat, {
          on: true,
          sit: 0,
          rest: 5,
          land: { x: cat.x, y: cat.y },
          dir: cat.x > w / 2 ? -1 : 1,
          air: 0.001,
          long: 0.55,
          rise: 60,
        });

        cat.from.y = roof(cat.from.x) + 40;
      }, 1700);

      paint();
      go();
    },

    colours() {
      const otherLook = look();
      ink = otherLook.ink;
      glow = otherLook.glow;
      night = otherLook.night;

      if (rows.length) {
        sheets();
        paint();
      }
    },

    options(townOptions) {
      const again = townOptions.level !== opt.level || townOptions.fade !== opt.fade;
      opt = townOptions;
      if (!begun) return;
      if (again) lay();
      if (!opt.cat) cat.on = false;
      else if (!cat.on) {
        cat.x = seat();
        cat.y = roof(cat.x);
        cat.goal = cat.x;
        Object.assign(cat, { on: true, sit: 1, air: 0, rest: 4 });
      }

      if (calm) rest();
      else go();
    },

    calm(yes) {
      calm = yes;

      if (yes) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (begun) rest();
      } else go();
    },

    far(yes) {
      if (yes) pace.drop();
      else paint();
    },

    awake(yes) {
      on = yes;

      if (yes) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    move(x, y) {
      hand.x = x;
      hand.y = y;
      hand.on = true;
    },

    leave() {
      hand.on = false;
    },

    press(x, y) {
      if (calm || !begun || y < line(x, 0)) return;

      for (let index = ROWS - 1; index >= 0; index--) {
        const house = rows[index].find(
          (candidate) =>
            x > candidate.x + shift(index) &&
            x < candidate.x + shift(index) + (candidate.w + candidate.d) * candidate.s &&
            y > candidate.y - top(candidate, (x - candidate.x - shift(index)) / candidate.s) * candidate.s,
        );

        if (!house) continue;
        house.vh = -170 * house.s;
        const some = house.wins.filter((pane) => pane.seen);
        const any0 = some.some((pane) => !pane.lit);

        some.forEach((pane) => {
          pane.lit = any0 ? 1 : 0;
        });

        break;
      }

      if (cat.on) go2(x);
    },

    visit(from) {
      if (!begun) return;

      const list = all.filter(
        (goal) =>
          goal.o.row > 0 &&
          goal.o.row < ROWS - 1 &&
          !goal.o.vane &&
          things().every((box) => {
            const spot = place(goal.o, goal.q);

            return (
              spot.x < box.x - 10 ||
              spot.x > box.x + box.w + 10 ||
              spot.y < box.y - 10 ||
              spot.y > box.y + box.h + 10
            );
          }),
      );

      const goals = list.length ? list : all;
      const otherGoal = goals[Math.floor(any() * goals.length)];
      if (!otherGoal) return;
      if (calm) {
        for (const pane of otherGoal.o.wins) if (pane.seen) pane.lit = pane.on = 1;
        paint();
        return;
      }

      if (from) {
        lamp.x = from.x;
        lamp.y = from.y;
      }

      fly(otherGoal, true);
      lamp.time = Math.max(1, lamp.time);
      lamp.up = 120;
      if (cat.on) go2(place(otherGoal.o, otherGoal.q).x);
    },

    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };

  return api;
}
