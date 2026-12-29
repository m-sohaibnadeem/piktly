import { createEye } from '../../foundation/eye';
import { createString } from '../../foundation/string';
import { feel } from '../../foundation/springs';

/**
 * A rope between two points. What is left hangs as slack, so it is deep when there is plenty and tight
 * when it is all used. The coloured part is what is used.
 */
export type RopeShape = {
  ax: number;
  bx: number;
  y: number;
  /** How deep it hangs when nothing is used. */
  deep: number;
  /** Weight of the drawing: 0 in the button, 1 when it is open. */
  open: number;
};

export type RopeUse = {
  /** 0 to 1, or null when nobody knows. */
  used: number | null;
  /** Where one part ends and the next begins, as shares of what is used. */
  parts: number[];
  /** Without a limit there is no end to get to. */
  endless?: boolean;
};

type Spring = { x: number; v: number; to: number; k: number; d: number };

export function createRope(svg: SVGSVGElement, calm: () => boolean) {
  const rest = svg.querySelector<SVGPathElement>('[data-rest]')!;

  const lines = [...svg.querySelectorAll<SVGPathElement>('[data-part]')].sort(
    (a, b) => +a.dataset.part! - +b.dataset.part!,
  );

  const bead = svg.querySelector<SVGCircleElement>('circle')!;
  const str = createString(36, { speed: 260, damp: 6 });
  const s = (k: number, d: number): Spring => ({ x: 0, v: 0, to: 0, k, d });

  const item = {
    ax: s(420, 36),
    bx: s(420, 36),
    y: s(420, 36),
    deep: s(420, 36),
    open: s(420, 36),
    used: s(210, 28),
    slack: s(105, 7.4),
    sway: s(38, 3.4),
  };

  let parts: number[] = [1];
  const cuts: Spring[] = lines.map(() => s(260, 32));
  let lit = -1;
  let unknown = false;
  let endless = false;
  let raf = 0;
  const eye = createEye(svg);
  let last = 0;
  let t = 0;
  let dead = false;
  let placed = false;
  let was = 0;
  let spare = 0;

  const point = (index: number): [number, number] => {
    const w = item.bx.x - item.ax.x;
    const hang = 4 * index * (1 - index);

    return [
      item.ax.x + w * index + item.sway.x * hang * (w / 320),
      item.y.x + item.deep.x * item.slack.x * hang + str.at(index) * Math.min(1, w / 200),
    ];
  };

  const draw = (a: number, b: number) => {
    if (b - a < 0.002) return '';
    const n = Math.max(2, Math.ceil((b - a) * 40));
    let d = '';

    for (let i = 0; i <= n; i++) {
      const spot = point(a + ((b - a) * i) / n);
      d += (i ? 'L' : 'M') + spot[0].toFixed(2) + ' ' + spot[1].toFixed(2);
    }

    return d;
  };

  const paint = () => {
    const u = Math.max(0, Math.min(1, item.used.x));
    const o = item.open.x;
    const w = Math.max(1, item.bx.x - item.ax.x);
    rest.setAttribute('d', draw(u, 1));
    rest.style.strokeWidth = (1.7 + 0.5 * o).toFixed(2);
    let from = 0;
    const gap = (5 * o) / w;

    lines.forEach((line, i) => {
      const to = Math.min(u, cuts[i].x * u);
      const last1 = i >= parts.length - 1;
      const a = from + (i && to - from > gap * 1.5 ? gap / 2 : 0);
      const b = last1 ? Math.max(a, to) : to - (to - from > gap * 1.5 ? gap / 2 : 0);
      line.setAttribute('d', i < parts.length || to > from ? draw(a, b) : '');
      line.style.strokeWidth = (2.2 + (lit === i ? 4.6 : 2.4) * o).toFixed(2);
      from = Math.max(from, to);
    });

    const spot = point(u);
    bead.setAttribute('cx', spot[0].toFixed(2));
    bead.setAttribute('cy', spot[1].toFixed(2));
    bead.setAttribute('r', (unknown || endless ? 0 : 3.2 + 3.6 * o).toFixed(2));
  };

  const all = () => [...Object.values(item), ...cuts];

  const step = (h: number) => {
    for (const spring of all()) {
      spring.v += ((spring.to - spring.x) * spring.k - spring.v * spring.d) * h;
      spring.x += spring.v * h;
    }

    if (item.slack.x < 0) {
      item.slack.x = 0;
      item.slack.v *= -0.35;
    }

    str.step(h);
  };

  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.034, last ? ((now - last) / 1000) * feel().pace : 0.016);
    last = now;
    t += dt;

    if (unknown) {
      item.slack.to = 0.7 + 0.2 * Math.sin(t * 2.6);
      item.sway.to = 10 * Math.sin(t * 1.3);
    }

    for (spare += dt; spare >= 0.002; spare -= 0.002) step(0.002);
    paint();

    if (
      unknown ||
      !str.still ||
      all().some(
        (spring) =>
          Math.abs(spring.to - spring.x) > 0.0015 * Math.max(1, Math.abs(spring.to)) ||
          Math.abs(spring.v) > 0.01 * Math.max(1, Math.abs(spring.to)),
      )
    )
      raf = unknown ? eye.next(frame) : requestAnimationFrame(frame);
    else {
      for (const spring of all()) {
        spring.x = spring.to;
        spring.v = 0;
      }

      str.rest();
      paint();
      last = 0;
    }
  };

  const go = () => {
    if (dead) return;
    if (calm() || !placed) {
      for (const spring of all()) {
        spring.x = spring.to;
        spring.v = 0;
      }

      str.rest();
      paint();

      if (!placed) {
        placed = true;
        if (!calm() && unknown) raf = requestAnimationFrame(frame);
      }
    } else if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    shape(ropeShape: RopeShape, now = false) {
      item.ax.to = ropeShape.ax;
      item.bx.to = ropeShape.bx;
      item.y.to = ropeShape.y;
      item.deep.to = ropeShape.deep;
      item.open.to = ropeShape.open;

      if (now)
        for (const spring of [item.ax, item.bx, item.y, item.deep, item.open]) {
          spring.x = spring.to;
          spring.v = 0;
        }

      go();
    },

    use(ropeUse: RopeUse) {
      unknown = ropeUse.used === null;
      endless = !!ropeUse.endless;
      const u = Math.max(0, Math.min(1, ropeUse.used ?? 0));
      item.used.to = endless ? 0 : u;

      if (!unknown) {
        item.slack.to = endless ? 1 : 1 - u;
        item.sway.to = 0;
      }

      parts = ropeUse.parts.length ? ropeUse.parts : [1];
      let sum = 0;

      cuts.forEach((cut, i) => {
        sum += parts[i] ?? 0;
        cut.to = i < parts.length ? (i === parts.length - 1 ? 1 : sum) : 1;
      });

      if (placed && !calm() && Math.abs(u - was) > 0.0005) {
        const by = u - was;
        str.kick(Math.max(0.1, Math.min(0.9, u)), Math.max(-260, Math.min(260, -by * 1500)));
        item.sway.v += Math.max(-130, Math.min(130, by * 500));
      }

      was = u;
      go();
    },

    light(i: number) {
      if (lit === i) return;
      lit = i;
      if (!raf) paint();
    },

    /** Something brushed it at `x`, `y`. Says how far along the rope that is, or null when it was missed. */
    brush(x: number, y: number, vx: number, vy: number): number | null {
      const k = (x - item.ax.x) / Math.max(1, item.bx.x - item.ax.x);
      if (k < 0 || k > 1) return null;
      const near = Math.abs(point(k)[1] - y);
      if (near > 16) return null;
      if (!calm() && near < 9) {
        str.kick(k, Math.max(-70, Math.min(70, vy * 0.25)));
        item.sway.v += Math.max(-14, Math.min(14, vx * 0.02));
        go();
      }

      return k;
    },

    /** For looking at it from outside. */
    at: point,
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      eye.end();
      raf = 0;
    },
  };
}

export type Rope = ReturnType<typeof createRope>;
