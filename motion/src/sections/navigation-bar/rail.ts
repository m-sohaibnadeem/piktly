/** Everything here is counted from the side where reading starts, so it is the same from right to left. */
import { feel } from '../../foundation/springs';

export type Box = { x: number; y: number; w: number; h: number };

export type Rail = {
  d: string;
  long: number;
  /** The stretch of the line that belongs to each thing, from and to. */
  of: [number, number][];
};

const RADIUS = 11;

/**
 * One line that comes down out of a word, goes round the corner, and on under every row of a menu, there and back.
 * Upright, it goes down beside the rows instead.
 */
export function railOf(
  from: { x: number; y: number },
  boxes: Box[],
  { l, r, top, upright }: { l: number; r: number; top: number; upright?: boolean },
): Rail {
  let d = `M${from.x.toFixed(1)} ${from.y}`;
  let x = from.x;
  let y = from.y;
  let long = 0;
  const of: [number, number][] = [];

  const on = (nx: number, ny: number) => {
    long += Math.abs(nx - x) + Math.abs(ny - y);
    x = nx;
    y = ny;
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
  };

  const round = (nx: number, ny: number) => {
    const flat = y;
    const wide = down ? x : nx;
    d += `Q${wide.toFixed(1)} ${(down ? ny : flat).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
    long += RADIUS * 1.623;
    x = nx;
    y = ny;
  };

  let down = true;
  const reach = Math.max(from.x, l + RADIUS * 2 + 1);
  if (reach !== from.x) x = reach;
  d = `M${x.toFixed(1)} ${y}`;
  on(x, top - RADIUS);
  round(x - RADIUS, top);
  on(l + RADIUS, top);
  down = false;
  round(l, top + RADIUS);

  if (upright) {
    const start = y;
    const at0 = long;
    const end = Math.max(...boxes.map((box) => box.y + box.h)) - 14;
    on(l, end);

    for (const box of boxes)
      of.push([at0 + box.y + 10 - start, at0 + Math.min(end, box.y + box.h - 10) - start]);

    return { d, long, of };
  }

  const rows: number[] = [];

  for (const box of boxes) {
    const foot = box.y + box.h;
    if (!rows.some((row) => Math.abs(row - foot) < 4)) rows.push(foot);
  }

  let way = 1;

  for (const foot of rows) {
    const yy = foot + 5;
    down = true;
    on(x, yy - RADIUS);
    round(x + RADIUS * way, yy);
    const a = x;
    const at0 = long;
    const end = way > 0 ? r - RADIUS : l + RADIUS;
    on(end, yy);

    boxes.forEach((b, i) => {
      if (Math.abs(b.y + b.h - foot) >= 4) return;
      const values = way > 0 ? [b.x + 14, b.x + b.w - 14] : [b.x + b.w - 14, b.x + 14];
      const c = (q: number) => at0 + Math.max(0, Math.min(Math.abs(end - a), (q - a) * way));
      of[i] = [c(values[0]), c(values[1])];
    });

    if (foot !== rows[rows.length - 1]) {
      down = false;
      round(x + RADIUS * way, y + RADIUS);
    }

    way = -way;
  }

  return { d, long, of };
}

type Spring = { x: number; v: number; to: number; k: number; d: number };
const springAt = (x: number, k: number, d: number): Spring => ({ x, v: 0, to: x, k, d });

type Track = {
  line: SVGPathElement;
  part: SVGPathElement;
  rail: Rail | null;
  pen: Spring;
  a: Spring;
  b: Spring;
  wide: Spring;
};

export type LineState = {
  /** Where the line starts and ends, and how high it hangs. */
  a: number;
  b: number;
  y: number;
  /** The point. */
  x: number;
  at: number;
  r: number;
  /** Where a hand is under the line. */
  up: number | null;
  /** Only up to the point is it ink. */
  read: boolean;
  shown: boolean;
};

/** Moves the line, the point on it, and the lines of the menus. It stops when everything has come to rest. */
export function createLine(
  base: SVGPathElement,
  ink: SVGPathElement,
  bead: SVGCircleElement,
  moved: (x: number, y: number) => void,
) {
  const point = {
    a: springAt(0, 300, 32),
    b: springAt(0, 300, 32),
    x: springAt(0, 420, 34),
    y: springAt(44, 320, 30),
    r: springAt(0, 600, 30),
    hx: springAt(0, 420, 34),
    hk: springAt(0, 420, 22),
    show: springAt(0, 200, 28),
  };

  const tracks = new Map<string, Track>();
  let base_ = 44;
  let read = false;
  let raf = 0;
  let last = 0;
  let first = true;
  let calm = false;
  let dip = 0;

  const all = () => [
    ...Object.values(point),
    ...[...tracks.values()].flatMap((track) => [track.pen, track.a, track.b, track.wide]),
  ];

  const paint = () => {
    const { a: spring, b: otherSpring } = point;
    const wide = otherSpring.x - spring.x;
    const on = wide > 4 && point.show.x > 0.01;

    const lift = (x: number) => {
      const h = (x - point.hx.x) / 26;
      const p = (x - point.x.x) / 15;
      const ends = Math.min(1, (x - spring.x) / 10, (otherSpring.x - x) / 10);
      return base_ + (-point.hk.x * Math.exp(-h * h) + dip * Math.exp(-p * p)) * Math.max(0, ends);
    };

    const path = (from: number, to: number) => {
      let d = `M${from.toFixed(1)} ${lift(from).toFixed(2)}`;
      const n = Math.max(1, Math.round((to - from) / 4));

      for (let i = 1; i <= n; i++) {
        const x = from + ((to - from) * i) / n;
        d += `L${x.toFixed(1)} ${lift(x).toFixed(2)}`;
      }

      return d;
    };

    const mid = point.x.x;
    base.setAttribute('d', on ? path(spring.x, spring.x + wide * Math.min(1, point.show.x)) : '');

    ink.setAttribute(
      'd',
      on && read && mid - spring.x > 1 ? path(spring.x, Math.min(otherSpring.x, mid)) : '',
    );

    const y = Math.abs(point.y.x - base_) < 6 && on ? lift(mid) + (point.y.x - base_) : point.y.x;
    bead.setAttribute('cx', mid.toFixed(2));
    bead.setAttribute('cy', y.toFixed(2));
    bead.setAttribute('r', Math.max(0, point.r.x).toFixed(2));
    moved(mid, y);

    for (const track of tracks.values()) {
      if (!track.rail) continue;
      const far = Math.max(0, track.pen.x);
      track.line.style.strokeDasharray = `${far.toFixed(1)} 9999`;
      track.line.style.visibility = far > 0.5 ? 'visible' : 'hidden';
      const m = (track.a.x + track.b.x) / 2;
      const h = ((track.b.x - track.a.x) / 2) * Math.max(0, track.wide.x);
      const a0 = Math.max(0, m - h);
      const b0 = Math.min(far, m + h);
      track.part.style.strokeDasharray = `${Math.max(0, b0 - a0).toFixed(1)} 9999`;
      track.part.style.strokeDashoffset = (-a0).toFixed(1);
      track.part.style.visibility = b0 - a0 > 1 ? 'visible' : 'hidden';
    }
  };

  const frame = (ms: number) => {
    let dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.012);
    last = ms;
    const list = all();

    for (; dt > 0; dt -= 0.004) {
      const h = Math.min(dt, 0.004);

      for (const spring of list) {
        spring.v += ((spring.to - spring.x) * spring.k - spring.v * spring.d) * h;
        spring.x += spring.v * h;
      }

      dip +=
        (Math.min(2.4, 1.1 + Math.abs(point.x.v) / 420) * Math.min(1, point.r.x / 3) - dip) *
        Math.min(1, h * 14);
    }

    if (
      list.every((spring) => Math.abs(spring.to - spring.x) < 0.04 && Math.abs(spring.v) < 0.6) &&
      Math.abs(dip - 1.1 * Math.min(1, point.r.x / 3)) < 0.03
    ) {
      for (const spring of list) {
        spring.x = spring.to;
        spring.v = 0;
      }

      paint();
      raf = 0;
      last = 0;
      return;
    }

    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (calm || first) {
      for (const spring of all()) {
        spring.x = spring.to;
        spring.v = 0;
      }

      dip = 1.1;
      paint();
      return;
    }

    if (!raf) raf = requestAnimationFrame(frame);
  };

  return {
    set(lineState: LineState, still: boolean) {
      calm = still;
      base_ = lineState.y;
      read = lineState.read;
      point.a.to = lineState.a;
      point.b.to = lineState.b;
      point.x.to = lineState.x;
      point.y.to = lineState.at;
      point.r.to = lineState.r;
      point.show.to = lineState.shown ? 1 : 0;
      point.hk.to = lineState.up === null ? 0 : 5;

      if (lineState.up !== null) {
        point.hx.to = lineState.up;
        if (point.hk.x < 0.4) point.hx.x = lineState.up;
      }

      if (first && lineState.shown) {
        go();
        first = false;

        if (!still) {
          point.show.x = 0;
          point.r.x = 0;
          go();
        }

        return;
      }

      go();
    },

    /** The point is under a finger: no spring between them. */
    hold(x: number) {
      point.x.x = point.x.to = x;
      point.x.v = 0;
      go();
    },

    track(id: string, line: SVGPathElement | null, part: SVGPathElement | null) {
      if (line && part) {
        if (!tracks.has(id))
          tracks.set(id, {
            line,
            part,
            rail: null,
            pen: springAt(0, 90, 19),
            a: springAt(0, 300, 32),
            b: springAt(0, 300, 32),
            wide: springAt(0, 380, 34),
          });
        else Object.assign(tracks.get(id)!, { line, part });
      } else tracks.delete(id);
    },

    draw(id: string, rail: Rail | null, on: boolean, over: number | null) {
      const track = tracks.get(id);
      if (!track) return;
      if (rail) {
        track.rail = rail;
        track.line.setAttribute('d', rail.d);
        track.part.setAttribute('d', rail.d);
      }

      if (!track.rail) return;
      Object.assign(track.pen, { to: on ? track.rail.long : 0, k: on ? 62 : 260, d: on ? 15 : 34 });
      const seg = on && over !== null ? track.rail.of[over] : undefined;
      track.wide.to = seg ? 1 : 0;

      if (seg) {
        const [a, b] = seg[0] < seg[1] ? seg : [seg[1], seg[0]];
        track.a.to = a;
        track.b.to = b;

        if (track.wide.x < 0.05) {
          track.a.x = a;
          track.b.x = b;
          track.a.v = track.b.v = 0;
        }
      }

      go();
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
