import { createString } from '../../foundation/string';
import { curve, FIGURES, flat, SPACE } from './wire';
import { feel } from '../../foundation/springs';

/**
 * One wire for each row of numbers, bent into figures. Press a number and the wire of its row lets go and
 * runs through all the values it has had.
 */
export type Told = { run: string; values: number[] | null };

type Cell = { x: number; y: number; w: number; h: number; z: number; told: Told; i: number };

type Row = {
  path: SVGPathElement;
  cells: Cell[];
  y: number;
  z: number;
  n: number;
  s: Float32Array;
  ax: Float32Array;
  ay: Float32Array;
  bx: Float32Array;
  by: Float32Array;
  lx: Float32Array;
  ly: Float32Array;
  p: number;
  from: number;
  str: ReturnType<typeof createString>;
  tall: number;
};

const soft = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
};

const EDGE = 6;

/** Points in a straight piece. The wire needs them there once it is let go. */
const GAP = 30;

const GROUND = 22 / 24;

export function createBend(
  root: HTMLElement,
  svg: SVGSVGElement,
  dot: HTMLElement,
  tell: (
    x: number,
    y: number,
    tall: number,
    /** The highest and the lowest place of the wire between two others. */
    between: (a: number, b: number) => [number, number],
  ) => void,
) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let rows: Row[] = [];
  let w = 0;
  let told: Told[] = [];
  let raf = 0;
  let last = 0;
  let open = -1;
  let spot = 1;
  let front = 0;
  let shown = false;
  let hand: { x: number; y: number; at: number } | null = null;
  const at = { x: 0, y: 0, vx: 0, vy: 0, s: 1, vs: 0, k: 0, held: false };
  const rowOf = (i: number) => rows.find((row) => row.cells.some((cell) => cell.i === i));

  /** Where the wire of this row should lie. */
  const aim = (row: Row) => {
    const cell = row.cells.find((candidate) => candidate.i === open);

    if (cell?.told.values) {
      const values = cell.told.values;
      const low = Math.min(0, ...values);
      const high = Math.max(...values);
      const callback = curve(values);
      row.tall = Math.max(row.z * 0.9, 84);

      for (let i = 0; i < row.n; i++) {
        const u = row.s[i];
        row.bx[i] = u * (w - EDGE);
        row.by[i] = row.y - ((callback(u) - low) / (high - low || 1)) * row.tall * 0.94 - 2;
      }

      return;
    }

    let i = 0;

    const put = (x: number, y: number) => {
      row.bx[i] = x;
      row.by[i++] = y;
    };

    const level = (from: number, to: number) => {
      for (let k = 0; k < GAP; k++) put(from + ((to - from) * k) / (GAP - 1), row.y);
    };

    let from = 0;

    for (const otherCell of row.cells) {
      level(from, otherCell.x);
      const u = otherCell.z / 24;
      let x = otherCell.x;

      for (const value of otherCell.told.run) {
        const glyph = FIGURES[value] ?? FIGURES[' '];
        for (const [px, py] of flat(glyph.d)) put(x + px * u, row.y + (py - 22) * u);
        x += (glyph.w + SPACE) * u;
      }

      from = x - SPACE * u;
    }

    level(from, w - EDGE);
  };

  const build = () => {
    const old = rows;
    w = root.clientWidth;

    const cells: Cell[] = [...root.querySelectorAll<HTMLElement>('[data-run]')]
      .map((element, i) => {
        let x = 0;
        let y = 0;

        for (
          let target: HTMLElement | null = element;
          target && target !== root;
          target = target.offsetParent as HTMLElement | null
        ) {
          x += target.offsetLeft;
          y += target.offsetTop;
        }

        return {
          x,
          y,
          w: element.offsetWidth,
          h: element.offsetHeight,
          z: element.offsetHeight,
          told: told[i],
          i,
        };
      })
      .filter((box) => box.told);

    const by = new Map<number, Cell[]>();

    for (const cell of cells) {
      const list = by.get(cell.y);

      if (list) list.push(cell);
      else by.set(cell.y, [cell]);
    }

    rows = [...by.values()].map((list, index) => {
      list.sort((a, b) => a.x - b.x);

      const n = list.reduce(
        (total, cell) =>
          total +
          [...cell.told.run].reduce((q, value) => q + flat((FIGURES[value] ?? FIGURES[' ']).d).length, 0),
        GAP * (list.length + 1),
      );

      const f = () => new Float32Array(n);

      const row: Row = {
        path:
          (svg.children[index] as SVGPathElement) ??
          svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')),
        cells: list,
        y: list[0].y + list[0].h * GROUND,
        z: list[0].z,
        n,
        s: f(),
        ax: f(),
        ay: f(),
        bx: f(),
        by: f(),
        lx: f(),
        ly: f(),
        p: 1,
        from: 0.5,
        str: createString(120, { speed: 300, damp: 4.5 }),
        tall: list[0].z,
      };

      const was = open;
      open = -1;
      aim(row);
      open = was;
      let sum = 0;

      for (let i = 1; i < n; i++) {
        sum += Math.hypot(row.bx[i] - row.bx[i - 1], row.by[i] - row.by[i - 1]);
        row.s[i] = sum;
      }

      for (let i = 0; i < n; i++) row.s[i] /= sum || 1;
      aim(row);
      return row;
    });

    while (svg.children.length > rows.length) svg.lastChild!.remove();
    return old;
  };

  /** The place of the wire at a part of its length. */
  const along = (row: Row, u: number, X: Float32Array, Y: Float32Array) => {
    let a = 0;
    let b = row.n - 1;

    while (b - a > 1) {
      const index = (a + b) >> 1;

      if (row.s[index] <= u) a = index;
      else b = index;
    }

    const k = (u - row.s[a]) / (row.s[b] - row.s[a] || 1);
    return [X[a] + (X[b] - X[a]) * k, Y[a] + (Y[b] - Y[a]) * k];
  };

  const mine = () => (open >= 0 ? rowOf(open) : undefined) ?? rows[rows.length - 1];

  const live = (row: Row) => {
    const wide = Math.max(row.from, 1 - row.from);
    const index = rows.indexOf(row);
    const f = shown ? front * (1 + (rows.length - 1) * 0.35) - index * 0.35 : 0;
    let d = '';
    const until = Math.min(1, f * 1.02);

    for (let i = 0; i < row.n; i++) {
      const u = row.s[i];
      const e = row.p >= 1 ? 1 : soft(row.p * 1.55 - (Math.abs(u - row.from) / wide) * 0.55);
      let x = row.ax[i] + (row.bx[i] - row.ax[i]) * e;
      let y = row.ay[i] + (row.by[i] - row.ay[i]) * e;

      if (f < 1.3) {
        const up = soft((f - u) / 0.26);
        const fx = u * (w - EDGE);
        x = fx + (x - fx) * Math.min(1, up * 1.6);
        y = row.y + (y - row.y) * up * (1 + 0.16 * Math.sin(up * 3.14159));
      }

      row.lx[i] = x;
      row.ly[i] = y + row.str.at(u);
      if (u <= until || !i) d += (d ? 'L' : 'M') + row.lx[i].toFixed(1) + ' ' + row.ly[i].toFixed(1);
    }

    if (until < 1) {
      const [x, y] = along(row, Math.max(0, until), row.lx, row.ly);
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }

    row.path.setAttribute('d', d);
    return Math.max(0, until);
  };

  const paint = (dt: number) => {
    const row = mine();
    if (!row) return true;
    let end = 1;

    for (const otherRow of rows) {
      const u = live(otherRow);
      if (otherRow === row) end = u;
    }

    const goal = open >= 0 ? spot : 1;
    const steps = Math.max(1, Math.round(dt / 0.004));
    const h = dt / steps;

    for (let i = 0; i < steps; i++) {
      at.vs += ((goal - at.s) * 260 - at.vs * 31) * h;
      at.s += at.vs * h;
    }

    if (Math.abs(goal - at.s) < 0.0004 && Math.abs(at.vs) < 0.004) {
      at.s = goal;
      at.vs = 0;
    }

    at.s = Math.min(1.02, Math.max(-0.02, at.s));
    const [x, y] = along(row, Math.max(0, Math.min(1, at.s, end)), row.lx, row.ly);

    if (at.held || !dt) {
      at.vx = dt ? (x - at.x) / dt : 0;
      at.vy = dt ? (y - at.y) / dt : 0;
      at.x = x;
      at.y = y;
    } else {
      for (let i = 0; i < steps; i++) {
        at.vx += ((x - at.x) * 190 - at.vx * 20) * h;
        at.vy += ((y - at.y) * 190 - at.vy * 20) * h;
        at.x += at.vx * h;
        at.y += at.vy * h;
      }

      if (Math.hypot(x - at.x, y - at.y) < 1.2) {
        at.held = true;
        row.str.kick(Math.min(0.96, at.s), 120);
      }
    }

    at.k += ((shown && front > 0 ? 1 : 0) - at.k) * (dt ? Math.min(1, dt * 14) : 1);
    const v = Math.min(0.32, Math.hypot(at.vx, at.vy) / 5200);
    dot.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${Math.atan2(at.vy, at.vx).toFixed(2)}rad) scale(${(5 * at.k * (1 + v)).toFixed(2)}, ${(5 * at.k * (1 - v * 0.6)).toFixed(2)})`;

    if (open >= 0) {
      const values = along(row, Math.max(0, Math.min(1, at.s)), row.bx, row.by);

      tell(values[0], values[1], row.y - values[1], (a, b) => {
        let low = -1e9;
        let high = 1e9;

        for (let i = 0; i < row.n; i += 2)
          if (row.bx[i] >= a && row.bx[i] <= b) {
            low = Math.max(low, row.by[i]);
            high = Math.min(high, row.by[i]);
          }

        return [high, low];
      });
    }

    return at.held && at.s === goal && at.k > 0.995;
  };

  const frame = (ms: number) => {
    raf = 0;
    const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    let busy = false;

    if (shown && front < 1.4) {
      front += dt / 1.25;
      busy = true;
    }

    for (const row of rows) {
      if (row.p < 1) {
        row.p = Math.min(1, row.p + dt / 0.95);
        busy = true;
      }

      row.str.run(dt);

      if (row.str.still) row.str.rest();
      else busy = true;
    }

    if (!paint(dt)) busy = true;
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
    if (shown) front = 1.4;

    for (const row of rows) {
      row.p = 1;
      row.str.rest();
    }

    at.held = true;
    at.s = open >= 0 ? spot : 1;
    at.vs = 0;
    paint(0);
  };

  /** Everything goes from where it is now. */
  const turn = (row: Row, from: number) => {
    row.ax.set(row.lx);
    row.ay.set(row.ly);
    aim(row);
    row.p = 0;
    row.from = Math.max(0, Math.min(1, from));
  };

  return {
    /** Which numbers. They bend from the old ones into the new. */
    set(list: Told[], jump: boolean) {
      const same = told.length === list.length;
      told = list;
      const old = build();

      if (jump || calm.matches || !same || !shown || front < 1.3 || old.length !== rows.length) {
        if (front >= 1.3 || calm.matches) land();
        else {
          at.held = true;
          paint(0);
          go();
        }

        return;
      }

      rows.forEach((row, index) => {
        const otherRow = old[index];

        for (let i = 0; i < row.n; i++) {
          [row.ax[i], row.ay[i]] = along(otherRow, row.s[i], otherRow.lx, otherRow.ly);
        }

        row.p = 0;
        row.from = 0;
      });

      go();
    },

    fit(force = false) {
      if (!force && root.clientWidth === w) return;
      build();

      if (front >= 1.3) {
        land();
        const o = open;
        if (o >= 0) this.open(o, spot);
      } else paint(0);
    },

    show(now: boolean) {
      if (shown) return;
      shown = true;

      if (now || calm.matches) land();
      else {
        at.held = true;
        go();
      }
    },

    /** Lets the wire go, from the number that was pressed, or bends it back. */
    open(i: number, u: number) {
      const before = open;
      const away = mine();
      open = i;
      spot = u;
      const list = new Set([before, i].filter((k) => k >= 0).map(rowOf));

      for (const row of list) {
        if (!row) continue;
        const cell = row.cells.find((candidate) => candidate.i === (i >= 0 && rowOf(i) === row ? i : before));
        turn(row, cell ? (cell.x + cell.w / 2) / w : 0.5);
      }

      if (mine() !== away) {
        at.held = false;
        at.vy -= 260;
        at.s = u;
        at.vs = 0;
      }

      const past = root.querySelector<HTMLElement>('.pkm-nums-past');
      const otherRow = i >= 0 ? rowOf(i) : undefined;

      if (past && otherRow) {
        past.style.top = otherRow.y - otherRow.tall - 6 + 'px';
        past.style.height = otherRow.tall + 16 + 'px';
      }

      if (calm.matches || front < 1.3) land();
      else go();
    },

    /** Which of its values. */
    at(u: number) {
      spot = u;

      if (calm.matches) land();
      else go();
    },

    /** A hand goes over the wire. */
    touch(x: number, y: number, ms: number) {
      const was = hand;
      hand = { x, y, at: ms };
      if (!was || calm.matches || front < 1.3 || ms - was.at > 120 || ms <= was.at) return;
      const v = (y - was.y) / ((ms - was.at) / 1000);
      const row = rows.find((candidate) => y > candidate.y - candidate.z && y < candidate.y + 14);
      if (!row || Math.abs(v) + Math.abs(x - was.x) < 2) return;
      const u = x / w;
      row.str.kick(u, Math.max(-150, Math.min(150, v * 0.12 + (x - was.x) * 1.6)));
      go();
    },

    away() {
      hand = null;
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
