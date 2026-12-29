/** The pen that writes in a text. */
import { feel } from './springs';

export type Spot = { x: number; y: number };
export type Row = { a: number; b: number; y: number };

export type Stroke = {
  id: string;
  look: 'scope' | 'wait' | 'strike' | 'under' | 'loop' | 'soft';
  rows: Row[];
  /** Drawn from its end to its start. */
  back?: boolean;
};

export type PenOptions = {
  rtl?: boolean;
  /** In place at once, as when the page gets another width. */
  jump?: boolean;
  /** Where strokes go that are no longer needed. Without it they are pulled out. */
  home?: () => Spot;
  /** Where the nib is: at a place, at the tip of a stroke, or at home. */
  nib?: Spot | string | null;
};

type Spring = { v: number; s: number };
type Line = { a: Spring; b: Spring; y: Spring };

type Drawn = {
  path: SVGPathElement;
  look: Stroke['look'];
  back: boolean;
  rows: Row[];
  lines: Line[];
  drawn: Spring;
  loop: Spring;
  wave: Spring;
  ring: number;
  since: number;
  gone: boolean;
  fly: boolean;
  wrong: boolean;
  tip: Spot;
  /** Waits for the nib, and then pours out of it. */
  held: boolean;
};

const pull = (spring: Spring, to: number, stiffness: number, damping: number, dt: number) => {
  spring.s += ((to - spring.v) * stiffness - spring.s * damping) * dt;
  spring.v += spring.s * dt;
};

const still = (a: Spring, to: number) => Math.abs(a.v - to) < 0.08 && Math.abs(a.s) < 1.5;
const at = (value: number): Spring => ({ v: value, s: 0 });

/**
 * The lines of text that these words stand on, in pixels from `box`. `at` says where a word belongs, if it
 * is on its way.
 */
export function rowsOf<T extends { getClientRects(): DOMRectList }>(
  words: Iterable<T>,
  box: HTMLElement,
  high: number | ((el: T) => number) = 0.95,
  place?: (el: T) => Spot | undefined,
): Row[] {
  const rect = box.getBoundingClientRect();
  const rows: (Row & { top: number })[] = [];

  for (const value of words) {
    const bits = [...value.getClientRects()];
    if (!bits.length) continue;
    const spot = place?.(value);
    const left = Math.min(...bits.map((bit) => bit.left));
    const dx = spot ? spot.x - left : -rect.left;
    const dy = spot ? spot.y - bits[0].top : -rect.top;
    const h = typeof high === 'number' ? high : high(value);

    for (const bit of bits) {
      const top = bit.top + dy;
      const l = bit.left + dx;
      const right = l + bit.width;
      const last = rows.at(-1);

      if (last && Math.abs(last.top - top) < 8) {
        last.a = Math.min(last.a, l);
        last.b = Math.max(last.b, right);
      } else rows.push({ top, a: l, b: right, y: top + bit.height * h });
    }
  }

  return rows.filter((row) => row.b > row.a);
}

export function createPen(box: SVGSVGElement, name = 'pkm-pen') {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const all = new Map<string, Drawn>();
  let raf = 0;
  let last = 0;
  let t = 0;
  let right = false;
  let home: (() => Spot) | undefined;

  const svg = (tag: string, cls: string) => {
    const elementNS = document.createElementNS('http://www.w3.org/2000/svg', tag);
    elementNS.setAttribute('class', cls);
    box.append(elementNS);
    return elementNS;
  };

  const drop = svg('ellipse', name + '-nib') as SVGEllipseElement;
  const nib = { x: at(0), y: at(0), r: at(0), goal: null as Spot | string | null };

  const paint = (drawn: Drawn) => {
    const total = drawn.rows.reduce((sum, row) => sum + Math.abs(row.b - row.a), 0) || 1;
    let left = Math.max(0, Math.min(1.02, drawn.drawn.v)) * total;
    let out = '';
    const ring = drawn.ring * Math.exp(-drawn.since * 6) * Math.cos(drawn.since * 46);
    const flip = right !== drawn.back;

    const order = drawn.back
      ? drawn.lines.map((_, index) => drawn.lines.length - 1 - index)
      : drawn.lines.map((_, index) => index);

    for (const index of order) {
      const line = drawn.lines[index];
      const full = Math.abs(drawn.rows[index].b - drawn.rows[index].a) || 1;
      const part = Math.max(0, Math.min(1, left / full));
      left -= full;
      if (part <= 0) continue;
      let [a, b] = flip ? [line.b.v, line.a.v] : [line.a.v, line.b.v];

      if (drawn.gone && !drawn.fly && !drawn.back) a = b + (a - b) * part;
      else b = a + (b - a) * part;

      drawn.tip = { x: b, y: line.y.v };
      const w = b - a;

      const count =
        drawn.wave.v > 0.02 ? Math.max(4, Math.ceil(Math.abs(w) / 5)) : drawn.loop.v > 0.02 ? 24 : 10;

      for (let i = 0; i <= count; i++) {
        const along = i / count;
        const angle = along * 2 * Math.PI;
        const x = a + w * along + drawn.loop.v * 7.2 * Math.sin(angle) * Math.sign(w || 1);

        const y =
          line.y.v +
          Math.sin(Math.PI * along) *
            (Math.min(1.1, Math.abs(w) / 90) + ring * Math.min(1, Math.abs(w) / 40)) -
          drawn.loop.v * 4.4 * (1 - Math.cos(angle)) +
          drawn.wave.v * 1.9 * Math.sin(x * 0.12 - t * 6 + index) * Math.min(1, along * 6, (1 - along) * 6);

        out += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
    }

    drawn.path.setAttribute('d', out);
  };

  const step = (drawn: Drawn, dt: number, spot?: Spot) => {
    drawn.since += dt;

    if (drawn.held) {
      const row = drawn.rows[0];

      if (drawn.since > 0.7 || !row || Math.hypot(nib.x.v - (right ? row.b : row.a), nib.y.v - row.y) < 34)
        drawn.held = false;
      else return;
    }

    const fly = drawn.gone && drawn.fly && spot;
    pull(drawn.drawn, drawn.gone && !fly ? 0 : 1, drawn.gone ? 190 : 230, drawn.gone ? 27 : 30, dt);
    pull(drawn.loop, drawn.look === 'loop' && !drawn.gone ? 1 : 0, 260, 22, dt);
    pull(drawn.wave, drawn.look === 'wait' && !drawn.gone && !calm.matches ? 1 : 0, 120, 22, dt);

    drawn.lines.forEach((line, index) => {
      const row = fly ? { a: spot.x, b: spot.x, y: spot.y } : drawn.rows[index];
      const stiffness = fly ? 170 : 360;
      const damping = fly ? 23 : 31;
      pull(line.a, row.a, stiffness, damping, dt);
      pull(line.b, row.b, fly ? 120 : stiffness, fly ? 20 : damping, dt);
      pull(line.y, row.y, fly ? 150 : 420, fly ? 21 : 27, dt);
    });
  };

  const aim = (spot?: Spot): Spot | undefined =>
    typeof nib.goal === 'string' ? (all.get(nib.goal)?.tip ?? spot) : (nib.goal ?? spot);

  const frame = (ms: number) => {
    let dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    t += dt;
    let busy = false;

    const moving =
      nib.r.v > 0.01 || nib.goal !== null || [...all.values()].some((drawn) => drawn.gone && drawn.fly);

    const spot = moving ? home?.() : undefined;

    for (; dt > 0; dt -= 0.004) {
      const x = Math.min(dt, 0.004);
      for (const drawn of all.values()) step(drawn, x, spot);
      const to = aim(spot);

      if (to) {
        const back = nib.goal === null;
        pull(nib.x, to.x, back ? 150 : 210, back ? 21 : 25, x);
        pull(nib.y, to.y, back ? 190 : 210, back ? 25 : 25, x);
        const near = back && Math.hypot(nib.x.v - to.x, nib.y.v - to.y) < 16;
        pull(nib.r, back && near ? 0 : nib.goal === null && nib.r.v < 0.02 ? 0 : 1, 420, 34, x);
      }
    }

    for (const [id, drawn] of all) {
      const lost =
        drawn.gone &&
        (drawn.fly && spot
          ? (drawn.since > 0.12 &&
              drawn.lines.every((line) => Math.hypot(line.b.v - spot.x, line.y.v - spot.y) < 12)) ||
            drawn.since > 1
          : drawn.drawn.v < 0.02);

      if (lost) {
        drawn.path.remove();
        all.delete(id);
        continue;
      }

      const rest =
        !drawn.gone &&
        still({ v: drawn.drawn.v * 40, s: drawn.drawn.s }, 40) &&
        still({ v: drawn.loop.v * 9, s: drawn.loop.s * 9 }, drawn.look === 'loop' ? 9 : 0) &&
        drawn.look !== 'wait' &&
        drawn.wave.v < 0.02 &&
        (!drawn.ring || drawn.since > 0.9) &&
        drawn.lines.every(
          (line, index) =>
            still(line.a, drawn.rows[index].a) &&
            still(line.b, drawn.rows[index].b) &&
            still(line.y, drawn.rows[index].y),
        );

      if (rest) {
        if (drawn.wrong) {
          finish(drawn);
          paint(drawn);
          drawn.wrong = false;
        }

        continue;
      }

      busy = true;
      drawn.wrong = true;
      paint(drawn);
    }

    const to = aim(spot);
    const radius = Math.max(0, nib.r.v);
    const distance = Math.hypot(nib.x.s, nib.y.s);
    const long = Math.min(0.9, distance / 1500);
    drop.setAttribute('rx', (4.5 * radius * (1 + long)).toFixed(2));
    drop.setAttribute('ry', (4.5 * radius * (1 - long * 0.45)).toFixed(2));

    drop.setAttribute(
      'transform',
      `translate(${nib.x.v.toFixed(1)} ${nib.y.v.toFixed(1)}) rotate(${((Math.atan2(nib.y.s, nib.x.s) * 180) / Math.PI).toFixed(1)})`,
    );

    if (
      to &&
      (nib.goal === null
        ? radius > 0.01
        : !(still(nib.x, to.x) && still(nib.y, to.y) && still({ v: radius * 9, s: nib.r.s }, 9)))
    )
      busy = true;

    raf = busy ? requestAnimationFrame(frame) : 0;
    if (!busy) last = 0;
  };

  const finish = (drawn: Drawn) => {
    drawn.drawn = at(1);
    drawn.loop = at(drawn.look === 'loop' ? 1 : 0);
    drawn.wave = at(0);
    drawn.ring = 0;
    drawn.lines = drawn.rows.map((row) => ({ a: at(row.a), b: at(row.b), y: at(row.y) }));
  };

  const go = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  return {
    /** All the strokes there should be, and where the nib is. */
    set(strokes: Stroke[], penOptions: PenOptions = {}) {
      right = !!penOptions.rtl;
      home = penOptions.home;
      const here = new Set(strokes.map((stroke) => stroke.id));

      for (const [id, drawn] of all)
        if (!here.has(id) && !drawn.gone) {
          drawn.gone = true;
          drawn.fly = !!home;
          drawn.since = 0;

          if (calm.matches) {
            drawn.path.remove();
            all.delete(id);
          }
        }

      const goal = calm.matches ? null : (penOptions.nib ?? null);

      if (goal !== null && nib.goal === null && nib.r.v < 0.05) {
        const spot = home?.();

        if (spot) {
          nib.x = at(spot.x);
          nib.y = at(spot.y);
        }
      }

      nib.goal = goal;

      for (const stroke of strokes) {
        let drawn = all.get(stroke.id);
        const known = !!drawn && !drawn.gone;

        if (drawn?.gone) {
          drawn.path.remove();
          all.delete(stroke.id);
          drawn = undefined;
        }

        if (!drawn) {
          drawn = {
            path: svg('path', name) as SVGPathElement,
            look: stroke.look,
            back: !!stroke.back,
            rows: [],
            lines: [],
            drawn: at(0),
            loop: at(0),
            wave: at(0),
            ring: 0,
            since: 9,
            gone: false,
            fly: false,
            wrong: true,
            tip: { x: 0, y: 0 },
            held: stroke.look === 'wait' && !!penOptions.nib && !!home,
          };

          if (drawn.held) drawn.since = 0;
          box.append(drop);
          all.set(stroke.id, drawn);
          const row = stroke.back ? stroke.rows.at(-1) : stroke.rows[0];
          if (row) drawn.tip = { x: right !== drawn.back ? row.b : row.a, y: row.y };
        }

        if (drawn.look === 'strike' && (stroke.look === 'under' || stroke.look === 'loop')) {
          drawn.ring = 3.2;
          drawn.since = 0;
        }

        drawn.look = stroke.look;
        drawn.path.dataset.look = stroke.look;
        drawn.wrong = true;
        const edge = (row: Row) => (right ? row.b : row.a);
        const old = drawn.lines;

        drawn.lines = stroke.rows.map(
          (row, index) =>
            old[index] ?? {
              a: at(old.length ? edge(row) : row.a),
              b: at(old.length ? edge(row) : row.b),
              y: at(row.y),
            },
        );

        drawn.rows = stroke.rows;

        if ((penOptions.jump && known && !drawn.held) || calm.matches) {
          drawn.held = false;
          finish(drawn);
          paint(drawn);
        }
      }

      if (strokes.length || all.size || goal !== null || nib.r.v > 0.01) go();
    },

    /** Touch one, and it answers. */
    pluck(id: string) {
      const drawn = all.get(id);

      if (drawn && !calm.matches) {
        drawn.ring = 2.4;
        drawn.since = 0;
        go();
      }
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
      all.forEach((drawn) => drawn.path.remove());
      all.clear();
      drop.remove();
    },
  };
}
