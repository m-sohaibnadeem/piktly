import { createString } from '../../foundation/string';
import type { Picture } from './drawings';
import { along } from '../../foundation/path';
import { feel } from '../../foundation/springs';

/**
 * Moves the tiles, and the line in each of them. The line is always the same one: folded up it is the
 * icon, let loose it is the drawing.
 */
const COUNT = 560;

const ICON = 28;
type Spring = { x: number; v: number; to: number };

type Tile = {
  li: HTMLElement;
  plane: HTMLElement;
  pic: HTMLElement;
  path: SVGPathElement;
  picture: Picture;
  box: Record<'x' | 'y' | 'w' | 'h', Spring>;
  p: number;
  open: boolean;
  icon?: Float32Array;
  line?: Float32Array;
  side?: Float32Array;
  str: ReturnType<typeof createString>;
  live: boolean;
  moving: boolean;
  pw: number;
  ph: number;
};

const springAt = (): Spring => ({ x: 0, v: 0, to: 0 });

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
};

export function createUnfold(root: HTMLElement, pictures: Picture[]) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dot = root.querySelector<HTMLElement>('[data-dot]')!;
  let raf = 0;
  let last = 0;
  let ready = false;
  let rtl = false;
  let pad = 24;

  const tiles: Tile[] = [...root.querySelectorAll<HTMLElement>('[data-tile]')].map((element, i) => ({
    li: element,
    plane: element.firstElementChild as HTMLElement,
    pic: element.querySelector<HTMLElement>('[data-pic]')!,
    path: element.querySelector<SVGPathElement>('[data-live] path')!,
    picture: pictures[i],
    box: { x: springAt(), y: springAt(), w: springAt(), h: springAt() },
    p: 0,
    open: false,
    str: createString(120, { speed: 330, damp: 5.5 }),
    live: false,
    moving: false,
    pw: 0,
    ph: 0,
  }));

  const at = { x: 0, y: 0, vx: 0, vy: 0, s: 0, vs: 0, seen: false, landed: true };
  let shown = false;
  const sample = (d: string) => Float32Array.from(along(d, COUNT + 1));

  const load = (tile: Tile) => {
    if (tile.icon) return;
    tile.icon = sample(tile.picture.icon);

    tile.line = tile.picture.line
      ? sample(tile.picture.line)
      : tile.icon.map((value, i) => (i % 2 ? 48 + value * 5 : 100 + value * 5));

    const values = new Float32Array((COUNT + 1) * 2);

    for (let i = 0; i <= COUNT; i++) {
      const a = Math.max(0, i - 3) * 2;
      const b = Math.min(COUNT, i + 3) * 2;
      const x = tile.line[b] - tile.line[a];
      const y = tile.line[b + 1] - tile.line[a + 1];
      const distance = Math.hypot(x, y) || 1;
      values[i * 2] = -y / distance;
      values[i * 2 + 1] = x / distance;
    }

    tile.side = values;
  };

  /** How the drawing lies in its room: as large as it can be, with its ground at the bottom. */
  const fit = (tile: Tile) => {
    const s = Math.min(tile.pw / 326, (tile.ph - 6) / 186, 1.7);
    return { s, x: (tile.pw - 320 * s) / 2, y: tile.ph - 186 * s };
  };

  const paint = (tile: Tile) => {
    if (!tile.live) {
      tile.path.setAttribute('d', tile.picture.icon);

      tile.path.setAttribute(
        'transform',
        `translate(${rtl ? tile.pw - pad - ICON : pad} ${pad}) scale(${ICON / 24})`,
      );

      return;
    }

    load(tile);
    const point = fit(tile);
    const A = tile.icon!;
    const B = tile.line!;
    const S = tile.side!;
    const k = ICON / 24;
    const ix = rtl ? tile.pw - pad - ICON : pad;
    const e0 = smooth(tile.p * 1.7);
    let d = '';
    const amp = 0.35 + 0.65 * tile.p;

    if (tile.picture.line && e0 > 0)
      d = `M${((ix + A[0] * k) * (1 - e0)).toFixed(1)} ${(pad + A[1] * k + (point.y + B[1] * point.s - pad - A[1] * k) * e0).toFixed(1)}`;

    for (let i = 0; i <= COUNT; i++) {
      const u = i / COUNT;
      const e = smooth(tile.p * 1.7 - u * 0.7);
      const o = tile.str.at(u) * amp;
      const x0 = ix + A[i * 2] * k;
      const y0 = pad + A[i * 2 + 1] * k;
      const x = x0 + (point.x + B[i * 2] * point.s - x0) * e + S[i * 2] * o;
      const y = y0 + (point.y + B[i * 2 + 1] * point.s - y0) * e + S[i * 2 + 1] * o;
      d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }

    tile.path.removeAttribute('transform');
    tile.path.setAttribute('d', d);
  };

  const place = (tile: Tile) => {
    const style = tile.plane.style;
    const box = tile.box;

    if (!tile.moving) {
      style.left = style.top = style.width = style.height = '';
      return;
    }

    style.left = (box.x.x - box.x.to).toFixed(2) + 'px';
    style.top = (box.y.x - box.y.to).toFixed(2) + 'px';
    style.width = Math.max(40, box.w.x).toFixed(2) + 'px';
    style.height = Math.max(40, box.h.x).toFixed(2) + 'px';
  };

  const measure = (list: Tile[]) => {
    for (const tile of list) {
      tile.pw = tile.pic.offsetWidth;
      tile.ph = tile.pic.offsetHeight;
    }
  };

  /** Where the open drawing ends, from the corner of the grid. */
  const goal = () => {
    const tile = tiles.find((candidate) => candidate.open);
    if (!tile) return null;
    load(tile);
    const point = fit(tile);
    const B = tile.line!;

    return {
      x: tile.box.x.x + point.x + B[COUNT * 2] * point.s,
      y: tile.box.y.x + point.y + B[COUNT * 2 + 1] * point.s,
      r: Math.max(3.2, 4.4 * Math.min(1.35, point.s)),
      t: tile,
    };
  };

  const spot = () => {
    const point = goal();
    dot.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${Math.atan2(at.vy, at.vx).toFixed(2)}rad) scale(${(at.s * (point?.r ?? 4) * (1 + Math.min(0.5, Math.hypot(at.vx, at.vy) / 2600))).toFixed(3)}, ${(at.s * (point?.r ?? 4) * (1 - Math.min(0.3, Math.hypot(at.vx, at.vy) / 4400))).toFixed(3)})`;
  };

  const frame = (ms: number) => {
    raf = 0;
    const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    let busy = false;
    const steps = Math.max(1, Math.round(dt / 0.004));
    const h = dt / steps;
    const touched: Tile[] = [];

    for (const tile of tiles) {
      if (tile.moving) {
        for (let i = 0; i < steps; i++)
          for (const spring of Object.values(tile.box)) {
            spring.v += ((spring.to - spring.x) * 300 - spring.v * 30) * h;
            spring.x += spring.v * h;
          }

        if (
          Object.values(tile.box).every(
            (spring) => Math.abs(spring.to - spring.x) < 0.3 && Math.abs(spring.v) < 3,
          )
        ) {
          for (const spring of Object.values(tile.box)) {
            spring.x = spring.to;
            spring.v = 0;
          }

          tile.moving = false;
          tile.li.style.zIndex = '';
        } else busy = true;

        place(tile);
        touched.push(tile);
      }

      const to = tile.open && shown ? 1 : 0;
      const was = tile.p;

      if (tile.p !== to) {
        tile.p = to ? Math.min(1, tile.p + dt / 0.95) : Math.max(0, tile.p - dt / 0.6);
        busy = true;
      }

      if (tile.live) {
        tile.str.run(dt);

        if (!tile.str.still) busy = true;
        else tile.str.rest();
        if (was !== tile.p || !tile.str.still || tile.moving) {
          if (!touched.includes(tile)) touched.push(tile);
        }
        if (tile.p === 0 && !tile.open && tile.str.still) tile.live = false;
        if (!touched.includes(tile)) touched.push(tile);
      }
    }

    measure(touched);
    for (const tile of touched) paint(tile);
    const point = goal();

    if (point && shown) {
      const wait = point.t.p < 0.32 && !at.seen;

      for (let i = 0; i < steps && !wait; i++) {
        if (!at.seen) {
          at.seen = true;
          at.x = point.x;
          at.y = point.y - 90;
          at.vy = 60;
          at.landed = false;
        }

        at.vx += ((point.x - at.x) * 130 - at.vx * 16) * h;
        at.vy += ((point.y - at.y) * 130 - at.vy * 16) * h;
        at.x += at.vx * h;
        at.y += at.vy * h;
        at.vs += ((1 - at.s) * 300 - at.vs * 24) * h;
        at.s += at.vs * h;
      }

      if (!at.landed && Math.hypot(point.x - at.x, point.y - at.y) < 5 && point.t.p > 0.8) {
        at.landed = true;
        point.t.str.kick(0.95, 330);
        busy = true;
      }

      if (
        Math.hypot(point.x - at.x, point.y - at.y) > 0.2 ||
        Math.hypot(at.vx, at.vy) > 3 ||
        Math.abs(1 - at.s) > 0.004 ||
        wait
      )
        busy = true;
      else {
        at.x = point.x;
        at.y = point.y;
        at.vx = at.vy = at.vs = 0;
        at.s = 1;
      }

      spot();
    }

    if (busy) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const go = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const land = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;

    for (const tile of tiles) {
      for (const spring of Object.values(tile.box)) {
        spring.x = spring.to;
        spring.v = 0;
      }

      tile.moving = false;
      tile.li.style.zIndex = '';
      place(tile);
      tile.p = tile.open && shown ? 1 : 0;
      tile.live = tile.open && shown;
      tile.str.rest();
    }

    measure(tiles);
    for (const tile of tiles) paint(tile);
    const point = goal();

    if (point && shown) {
      Object.assign(at, { x: point.x, y: point.y, vx: 0, vy: 0, vs: 0, s: 1, seen: true, landed: true });
    }

    spot();
  };

  return {
    /** Which one is open. The page has its new places already: from here on everything goes there. */
    set(open: number, jump = false) {
      rtl = getComputedStyle(root).direction === 'rtl';
      pad = parseFloat(getComputedStyle(root).getPropertyValue('--pad')) || 24;

      tiles.forEach((tile, i) => {
        const was = tile.open;
        tile.open = i === open;

        const to = {
          x: tile.li.offsetLeft,
          y: tile.li.offsetTop,
          w: tile.li.offsetWidth,
          h: tile.li.offsetHeight,
        };

        let far = false;

        for (const key of ['x', 'y', 'w', 'h'] as const) {
          tile.box[key].to = to[key];
          if (Math.abs(tile.box[key].x - to[key]) > 0.5) far = true;
        }

        if (ready && far) {
          tile.moving = true;
          if (tile.open || was) tile.li.style.zIndex = tile.open ? '2' : '1';
        }

        if (tile.open && shown) {
          tile.live = true;

          if (!was && ready && !jump && !calm.matches) {
            tile.str.kick(0.5, 260);
            at.landed = false;
            at.vy -= 420;
          }
        }
      });

      if (!ready || jump || calm.matches) {
        ready = true;
        land();
      } else {
        for (const tile of tiles) place(tile);
        go();
      }
    },

    /** People can see it now: the first drawing comes out of its icon. */
    show(now: boolean) {
      if (shown) return;
      shown = true;

      if (now || calm.matches) land();
      else {
        const tile = tiles.find((candidate) => candidate.open);

        if (tile) {
          tile.live = true;
          at.landed = false;
        }

        go();
      }
    },

    /** A hand goes over the line and plucks it. */
    touch(i: number, x: number, y: number, vx: number, vy: number) {
      const tile = tiles[i];
      if (!tile || calm.matches || !shown || tile.p < 1 || !tile.line) return;
      const point = fit(tile);
      let best = 16;
      let k = -1;

      for (let j = 0; j <= COUNT; j += 2) {
        const d = Math.hypot(
          point.x + tile.line[j * 2] * point.s - x,
          point.y + tile.line[j * 2 + 1] * point.s - y,
        );

        if (d < best) {
          best = d;
          k = j;
        }
      }

      if (k < 0) return;
      const by = (vx * tile.side![k * 2] + vy * tile.side![k * 2 + 1]) * 0.32;
      if (Math.abs(by) < 24) return;
      tile.str.kick(k / COUNT, Math.max(-300, Math.min(300, by)));
      go();
    },

    /** A small one answers when a hand comes near. */
    stir(i: number) {
      const tile = tiles[i];
      if (!tile || tile.open || calm.matches || !ready) return;
      load(tile);
      tile.live = true;
      tile.str.kick(0.35, 170);
      tile.str.kick(0.7, -130);
      go();
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
