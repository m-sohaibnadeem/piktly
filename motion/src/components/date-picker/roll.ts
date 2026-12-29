/**
 * The weeks are one long roll, and the pen draws one line around the days that are chosen. When the end moves, the line
 * runs over all the days in between, down to the next week and on.
 */
import { corner, feel } from '../../foundation/springs';

export const ROW = 40;
const HIGH = 36;
const ROUND = 18;
type Spring = { x: number; v: number; to: number; k: number; d: number };
const spring = (k: number, d: number): Spring => ({ x: 0, v: 0, to: 0, k, d });
type Point = [number, number];

function round(points: Point[], r: number): string {
  let text = '';
  const count = points.length;
  const short = (value: number) => value.toFixed(2);

  for (let i = 0; i < count; i++) {
    const [x, y] = points[i];
    const [ax, ay] = points[(i + count - 1) % count];
    const [bx, by] = points[(i + 1) % count];
    const distance = Math.hypot(ax - x, ay - y);
    const lb = Math.hypot(bx - x, by - y);
    const q = Math.min(r, distance / 2, lb / 2);
    const c = q * 0.448;

    const u = (px: number, py: number, l: number, k: number): string =>
      `${short(x + ((px - x) / (l || 1)) * k)} ${short(y + ((py - y) / (l || 1)) * k)}`;

    text += `${i ? 'L' : 'M'}${u(ax, ay, distance, q)}C${u(ax, ay, distance, c)} ${u(bx, by, lb, c)} ${u(bx, by, lb, q)}`;
  }

  return text + 'Z';
}

/**
 * Around the days from `a` up to `e`, which are counted in days from the first row and may lie between two
 * days.
 */
export function around(a: number, e: number, cell: number, dx = 0, dy = 0, small = 0): string {
  const px = (cell - HIGH) / 2 + small;
  const py = (ROW - HIGH) / 2 + small;
  const ra = Math.floor(a / 7 + 1e-6);
  const rb = Math.max(ra, Math.ceil(e / 7 - 1e-6) - 1);
  const xs = (a - ra * 7) * cell + px + dx;
  const xe = (e - rb * 7) * cell - px + dx;
  const l = px + dx;
  const w = 7 * cell - px + dx;
  const top = (r: number) => r * ROW + py + dy;
  const end = (r: number) => (r + 1) * ROW - py + dy;

  const box = (x0: number, x1: number, r: number): Point[] => [
    [x0, top(r)],
    [Math.max(x0, x1), top(r)],
    [Math.max(x0, x1), end(r)],
    [x0, end(r)],
  ];

  if (ra === rb) return round(box(xs, xe, ra), corner(ROUND));
  if (rb === ra + 1 && xe <= xs + 1)
    return round(box(xs, w, ra), corner(ROUND)) + (xe > l ? round(box(l, xe, rb), corner(ROUND)) : '');

  const points: Point[] = [
    [xs, top(ra)],
    [w, top(ra)],
    [w, end(rb - 1)],
    [Math.max(l, xe), end(rb - 1)],
    [Math.max(l, xe), end(rb)],
    [l, end(rb)],
    [l, top(ra + 1)],
    [xs, top(ra + 1)],
  ];

  return round(
    points.filter((point, i) => {
      const previousPoint = points[(i + points.length - 1) % points.length];
      return Math.hypot(point[0] - previousPoint[0], point[1] - previousPoint[1]) > 0.5;
    }),
    corner(ROUND),
  );
}

export type Look = {
  /** The first week that is seen. */
  top: number;
  /** The first and the last day, counted from the first day of week 0. */
  from: number;
  to: number;
  on: boolean;
  cell: number;
};

export function createRoll(
  strip: HTMLElement,
  line: SVGPathElement,
  wash: SVGPathElement,
  onRest: () => void,
) {
  const point = {
    top: spring(250, 31),
    a: spring(330, 31),
    b: spring(330, 31),
    x: spring(330, 29),
    y: spring(330, 29),
  };

  const all = Object.values(point);
  let raf = 0;
  let last = 0;
  let base = 0;
  let cell = 44;
  let shown = false;
  let pull = 0;
  let begun = false;

  const paint = () => {
    const t = point.top.x - pull;
    strip.style.transform = `translateY(${((base - t) * ROW).toFixed(2)}px)`;
    if (!begun) return;
    const first = Math.floor(point.a.x / 7) - 1;
    const fast = Math.min(4, Math.hypot(point.x.v, point.y.v) / 260);

    const d = around(
      point.a.x - first * 7,
      Math.max(point.a.x, point.b.x) + 1 - first * 7,
      cell,
      point.x.x,
      point.y.x + (first - t) * ROW,
      fast,
    );

    line.setAttribute('d', d);
    wash.setAttribute('d', d);
  };

  const land = () => {
    for (const otherSpring of all) {
      otherSpring.x = otherSpring.to;
      otherSpring.v = 0;
    }

    last = 0;
    paint();
    onRest();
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

    if (
      all.some(
        (otherSpring) => Math.abs(otherSpring.to - otherSpring.x) > 0.004 || Math.abs(otherSpring.v) > 0.05,
      )
    ) {
      paint();
      raf = requestAnimationFrame(frame);
    } else land();
  };

  return {
    get top() {
      return point.top.x - pull;
    },

    /** Which week lies at the top of the strip, after it has been rendered again. */
    from(row: number) {
      base = row;
      paint();
    },

    /** The finger holds the roll. In rows. */
    hold(rows: number) {
      pull = rows;
      paint();
    },

    letGo() {
      point.top.x -= pull;
      pull = 0;
    },

    leap(top: number) {
      point.top.x = top;
      point.top.v = 0;
    },

    go(look: Look, now: boolean) {
      cell = look.cell;
      point.top.to = look.top;

      const single =
        look.from === look.to && point.a.to === point.b.to && Math.abs(point.a.x - point.b.x) < 0.02;

      if (look.on) {
        if (!shown || !begun) {
          point.a.x = point.a.to = look.from;
          point.b.x = point.b.to = look.to;
          point.x.x = point.y.x = point.a.v = point.b.v = point.x.v = point.y.v = 0;
        } else if (single && look.from !== point.a.to) {
          const row = (d: number) => Math.floor(d / 7);
          point.x.x += (point.a.to - row(point.a.to) * 7 - (look.from - row(look.from) * 7)) * cell;
          point.y.x += (row(point.a.to) - row(look.from)) * ROW;
          point.a.x = point.a.to = point.b.x = point.b.to = look.from;
          point.a.v = point.b.v = 0;
        } else {
          point.a.to = look.from;
          point.b.to = look.to;
        }

        begun = true;
      }

      shown = look.on;

      if (now) {
        cancelAnimationFrame(raf);
        raf = 0;
        land();
      } else if (!raf) raf = requestAnimationFrame(frame);
    },

    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    },
  };
}

export type Roll = ReturnType<typeof createRoll>;
