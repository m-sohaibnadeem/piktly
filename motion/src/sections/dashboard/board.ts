import { curve } from '../../components/line-chart/curve';

/**
 * Where the large one stands and where the others wait. Heights are chosen so that everything ends on the
 * same line.
 */
export type Rect = [x: number, y: number, w: number, h: number];

export const GAP = 12;

export function places(w: number, count: number, at: number) {
  const slim = w < 720;
  const rest = count - 1;
  const row = slim ? 82 : 100;
  const tall = slim ? 396 : Math.max(452, rest * row + (rest - 1) * GAP);
  const side = !rest ? 0 : slim ? w : Math.max(236, Math.min(330, Math.round(w * 0.3)));
  const wide = slim || !rest ? w : w - side - GAP;
  const each = slim ? row : (tall - GAP * (rest - 1)) / Math.max(1, rest);
  const big: Rect = [0, 0, wide, tall];
  const plot: Rect = slim ? [54, 160, wide - 74, tall - 160 - 46] : [70, 146, wide - 98, tall - 146 - 50];
  let k = 0;

  const boxes = Array.from({ length: count }, (_, i): Rect => {
    if (i === at) return big;
    const j = k++;
    return slim ? [0, tall + GAP + j * (each + GAP), w, each] : [wide + GAP, j * (each + GAP), side, each];
  });

  const plots = boxes.map((b, i): Rect =>
    i === at
      ? plot
      : slim
        ? [b[2] * 0.52, 22, b[2] * 0.48 - 26, b[3] - 44]
        : [b[2] * 0.57, Math.max(24, b[3] / 2 - 34), b[2] * 0.43 - 26, Math.min(68, b[3] - 48)],
  );

  return {
    slim,
    /** What a small one leaves free above its words. */
    rest: Math.max(12, (each - 54) / 2),
    tall: slim && rest ? tall + rest * (each + GAP) : tall,
    big,
    plot,
    boxes,
    plots,
  };
}

const COUNT = 96;
const BIG = 1;
const round = (x: number) => x.toFixed(1);
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
type Spring = { x: number; v: number; to: number };
const spring = (x: number): Spring => ({ x, v: 0, to: x });

type Tile = {
  el: HTMLElement;
  line: SVGPathElement;
  old: SVGPathElement;
  hatch: SVGPathElement;
  dot: SVGCircleElement;
  r: Spring[];
  k: Spring;
  y: Float64Array;
  v: Float64Array;
  goal: Float64Array;
  o: Float64Array;
  ov: Float64Array;
  ogoal: Float64Array;
};

export type Goal = {
  at: number;
  /** From 0 to 1, where the hand is in time. */
  moment: number;
  rtl: boolean;
  places: ReturnType<typeof places>;
  /** Heights from 0 to 1. */
  numbers: { now: number[]; before: number[] | null }[];
  held: boolean;
};

/** One engine for all of it: the boxes, the lines in them, and the one point that goes from line to line. */
export function createBoard(stage: HTMLElement, from: () => { x: number; y: number } | null) {
  let tiles: Tile[] = [];
  let goal: Goal | null = null;
  let raf = 0;
  let last = 0;
  let t = 0;
  let lag = 0;
  const otherSpring = spring(1);
  const bead = stage.querySelector<SVGGElement>('[data-bead]')!;
  let hair: HTMLElement | null = null;

  /** The point is where the line is, plus how far it still has to go to get there. */
  const off = { x: 0, y: 0, vx: 0, vy: 0, arc: 0 };

  const grown = spring(0);
  let drawn = 0;
  let begun = 0;
  let start = { x: 0, y: 0 };

  const height = (a: Float64Array, k: number) => {
    const q = clamp(k) * COUNT;
    const j = Math.min(COUNT - 1, Math.floor(q));
    return a[j] + (a[j + 1] - a[j]) * (q - j);
  };

  const seat = (otherGoal: Goal, i: number, k: number) => {
    const tile = tiles[i];
    const [bx, by, bw] = tile.r.map((nextSpring) => nextSpring.x);
    const [px, py, pw, ph] = tile.r.slice(4).map((nextSpring) => nextSpring.x);
    const x = px + k * pw;

    const w =
      otherGoal.places.big[2] +
      (otherGoal.places.slim || otherGoal.numbers.length < 2
        ? 0
        : (otherGoal.places.boxes.find((box) => box[0])?.[2] ?? 0) + GAP);

    const X = bx + (otherGoal.rtl ? bw - x : x);
    return { x: otherGoal.rtl ? w - bx - x : X, y: by + py + (1 - height(tile.y, k)) * ph };
  };

  const paint = () => {
    const otherGoal = goal;
    if (!otherGoal || !tiles.length) return;

    for (const tile of tiles) {
      const [bx, by, bw, bh, px, py, pw, ph] = tile.r.map((nextSpring) => nextSpring.x);
      const style = tile.el.style;
      style.setProperty(otherGoal.rtl ? 'right' : 'left', round(bx) + 'px');
      style.top = round(by) + 'px';
      style.width = round(bw) + 'px';
      style.height = round(bh) + 'px';
      style.setProperty('--k', clamp(tile.k.x).toFixed(3));
      const X = (k: number) => round(otherGoal.rtl ? bw - px - k * pw : px + k * pw);
      const short = (value: number) => (py + (1 - value) * ph).toFixed(2);

      const path = (a: Float64Array, to: number) => {
        let d = `M${X(0)} ${short(a[0])}`;
        const count = Math.floor(to * COUNT);
        for (let j = 1; j <= count; j++) d += `L${X(j / COUNT)} ${short(a[j])}`;
        if (count < COUNT) d += `L${X(to)} ${short(height(a, to))}`;
        return d;
      };

      tile.line.setAttribute('d', drawn > 0 ? path(tile.y, drawn) : '');
      const old = clamp(drawn * 1.6 - 0.6);

      tile.old.setAttribute(
        'd',
        old > 0 && otherGoal.numbers[tiles.indexOf(tile)].before ? path(tile.o, old) : '',
      );

      /* Short strokes under the large line, of uneven length, the way a wood engraver shades. */
      let entry = '';

      if (tile.k.x > 0.5) {
        const count = Math.floor(pw / 6);

        for (let j = 1; j < count; j++) {
          const u = j / count;
          if (u > drawn) break;
          const y = py + (1 - height(tile.y, u)) * ph + 5;

          const l = Math.min(
            py + ph - y,
            12 + 16 * Math.abs((Math.sin(j * 12.9898) * 43.7) % 1) * (j % 2 ? 1 : 0.55),
          );

          if (l > 1) entry += `M${X(u)} ${y.toFixed(1)}v${l.toFixed(1)}`;
        }
      }

      tile.hatch.setAttribute('d', entry);
      const u = clamp(Math.min(otherSpring.x, drawn));
      tile.dot.setAttribute('cx', X(u));
      tile.dot.setAttribute('cy', short(height(tile.y, u)));
      tile.dot.setAttribute('r', round(3 * (1 - clamp(tile.k.x * 1.4)) * clamp(drawn * 8)));
    }

    const u = begun === 1 ? 0 : Math.min(otherSpring.x, drawn);
    const point = seat(otherGoal, otherGoal.at, clamp(u));
    let x = point.x + off.x;
    let y = point.y + off.y;

    if (begun === 1) {
      const e = clamp(lag / 0.72);
      const s = e < 0.5 ? 2 * e * e : 1 - 2 * (1 - e) * (1 - e);
      x = start.x + (point.x - start.x) * s;
      y = start.y + (point.y - start.y) * e * e - Math.sin(Math.PI * e) * 34;
    }

    bead.setAttribute('transform', `translate(${round(x)} ${y.toFixed(2)}) scale(${grown.x.toFixed(3)})`);
    if (hair) hair.style.left = round(x) + 'px';
  };

  const pull = (nextSpring: Spring, dt: number, stiff = 210, damp = 25) => {
    nextSpring.v += ((nextSpring.to - nextSpring.x) * stiff - nextSpring.v * damp) * dt;
    nextSpring.x += nextSpring.v * dt;
    return Math.abs(nextSpring.to - nextSpring.x) > 0.02 || Math.abs(nextSpring.v) > 0.5;
  };

  const step = (dt: number) => {
    let busy = false;
    t += dt;

    for (const tile of tiles) {
      tile.r.forEach((nextSpring) => {
        busy = pull(nextSpring, dt) || busy;
      });

      busy = (pull(tile.k, dt) && Math.abs(tile.k.to - tile.k.x) > 0.002) || busy;

      for (const [values, data, to] of [
        [tile.y, tile.v, tile.goal],
        [tile.o, tile.ov, tile.ogoal],
      ] as const) {
        for (let j = 0; j <= COUNT; j++)
          data[j] += ((to[j] - values[j]) * 230 * clamp((t - j * 0.0016) * 12) - data[j] * 23) * dt;

        /* Neighbours hold on to each other, so it bends and never tears. */
        for (let j = 1; j < COUNT; j++) data[j] += (data[j - 1] + data[j + 1] - 2 * data[j]) * 24 * dt;

        for (let j = 0; j <= COUNT; j++) {
          values[j] += data[j] * dt;
          if (Math.abs(to[j] - values[j]) > 0.0006 || Math.abs(data[j]) > 0.02) busy = true;
        }
      }
    }

    otherSpring.v += ((otherSpring.to - otherSpring.x) * 640 - otherSpring.v * 44) * dt;
    otherSpring.x += otherSpring.v * dt;
    if (Math.abs(otherSpring.to - otherSpring.x) > 0.0002) busy = true;
    off.vx += (-off.x * 170 - off.vx * 24) * dt;
    off.vy += (-off.y * 170 - off.vy * 21) * dt;
    off.x += off.vx * dt;
    off.y += off.vy * dt;
    if (Math.abs(off.x) + Math.abs(off.y) > 0.05 || Math.abs(off.vx) + Math.abs(off.vy) > 1) busy = true;
    pull(grown, dt, 420, 30);
    if (Math.abs(grown.to - grown.x) > 0.004) busy = true;
    if (begun === 1) {
      lag += dt;
      busy = true;
      if (lag >= 0.72) begun = 2;
    } else if (begun === 2) {
      busy = true;
      drawn = Math.min(1, drawn + dt * (0.35 + 1.5 * Math.sin(Math.PI * clamp(drawn, 0.04, 0.94))));
      if (drawn === 1) begun = 3;
    }

    return busy;
  };

  const frame = (ms: number) => {
    raf = 0;
    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;
    let more = dt < 1e-5;
    for (; dt > 1e-6; dt -= 0.005) more = step(Math.min(dt, 0.005));
    if (!more) land();
    paint();

    if (more) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const land = () => {
    for (const tile of tiles) {
      [...tile.r, tile.k].forEach((nextSpring) => {
        nextSpring.x = nextSpring.to;
        nextSpring.v = 0;
      });

      tile.y.set(tile.goal);
      tile.o.set(tile.ogoal);
      tile.v.fill(0);
      tile.ov.fill(0);
    }

    otherSpring.x = otherSpring.to;
    otherSpring.v = 0;
    off.x = off.y = off.vx = off.vy = 0;
    grown.x = grown.to;
    grown.v = 0;
  };

  const go = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    set(otherGoal: Goal, how: 'glide' | 'now' | 'still') {
      hair = stage.querySelector<HTMLElement>('[data-hair]');
      const was = goal;
      const els = [...stage.querySelectorAll<HTMLElement>('[data-tile]')];

      const fresh =
        !was ||
        tiles.length !== els.length ||
        tiles.some((tile, i) => tile.el !== els[i]) ||
        was.rtl !== otherGoal.rtl;

      let old = { x: 0, y: 0 };
      const jump = was && !fresh && was.at !== otherGoal.at;

      if (jump) {
        const point = seat(was, was.at, clamp(Math.min(otherSpring.x, drawn)));
        old = { x: point.x + off.x, y: point.y + off.y };
      }

      if (fresh)
        tiles = els.map((element) => {
          element.style.left = element.style.right = '';

          return {
            el: element,
            line: element.querySelector('[data-line]')!,
            old: element.querySelector('[data-old]')!,
            hatch: element.querySelector('[data-hatch]')!,
            dot: element.querySelector('circle')!,
            r: Array.from({ length: 8 }, () => spring(0)),
            k: spring(0),
            y: new Float64Array(COUNT + 1),
            v: new Float64Array(COUNT + 1),
            goal: new Float64Array(COUNT + 1),
            o: new Float64Array(COUNT + 1),
            ov: new Float64Array(COUNT + 1),
            ogoal: new Float64Array(COUNT + 1),
          };
        });

      if (was && was.numbers !== otherGoal.numbers) t = 0;
      goal = otherGoal;
      otherSpring.to = otherGoal.moment;
      grown.to = begun ? (otherGoal.held ? 1.25 : BIG) : 0;

      tiles.forEach((tile, i) => {
        [...otherGoal.places.boxes[i], ...otherGoal.places.plots[i]].forEach((count, j) => {
          tile.r[j].to = count;
        });

        tile.k.to = i === otherGoal.at ? 1 : 0;
        tile.goal = curve(otherGoal.numbers[i].now, COUNT);
        tile.ogoal = curve(otherGoal.numbers[i].before ?? otherGoal.numbers[i].now, COUNT);
      });

      if (fresh || how !== 'glide') {
        const d = otherSpring.x;
        land();
        if (how === 'now' && !fresh) otherSpring.x = d;
        if (how === 'still') {
          drawn = 1;
          begun = 3;
          grown.x = grown.to = 1;
        }

        paint();
        if (how === 'still') return;
      } else if (jump) {
        const point = seat(otherGoal, otherGoal.at, clamp(Math.min(otherSpring.x, drawn)));
        off.x = old.x - point.x;
        off.y = old.y - point.y;
        off.vy = -260;
      }

      go();
    },

    /** The point comes from there, falls to the beginning of the line, and draws it as far as today. */
    begin(still: boolean) {
      if (begun) return;
      if (still) {
        drawn = 1;
        begun = 3;
        grown.x = grown.to = 1;
        otherSpring.x = otherSpring.to;
        paint();
        return;
      }

      const point = from();

      if (point && goal) {
        start = point;
        begun = 1;
        lag = 0;
      } else begun = 2;

      grown.to = 1;
      go();
    },

    get begun() {
      return begun > 0;
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

export type Board = ReturnType<typeof createBoard>;
