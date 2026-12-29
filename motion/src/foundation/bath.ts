/**
 * Ink that floats on water. A drop that falls in takes the room that it needs, and pushes everything else
 * aside. A comb pulls it along.
 */
export type Blot = {
  /** Where its edge is, x and y in turn. */
  home: Float32Array;
  /** How far the hand has moved each of these. It goes back. */
  off: Float32Array;
  n: number;
  ink: number;
  /** left, top, right, bottom */
  box: [number, number, number, number];
};

export type Comb = {
  /** Which way it is pulled. `round` is a needle that turns on the spot, in many places. */
  way: 'down' | 'up' | 'right' | 'left' | 'round';
  /** Between its teeth. */
  gap: number;
  /** How far it takes the ink along. */
  far: number;
  /** Where its first tooth is. */
  at?: number;
  /** It is pulled in waves this wide, and this long. */
  wave?: [number, number];
};

/** Numbers that are always the same for the same word. */
export function dice(seed: string) {
  let a = 2166136261;
  for (const letter of seed) a = Math.imul(a ^ letter.charCodeAt(0), 16777619);

  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The longest and the shortest that a piece of an edge can be, in pixels. */
const LONG = 7;
const SHORT = 1.6;
const MOST = 60000;

export function createBath() {
  const blots: Blot[] = [];

  const measure = (blot: Blot) => {
    let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];

    for (let i = 0; i < blot.n * 2; i += 2) {
      const x = blot.home[i];
      const y = blot.home[i + 1];
      if (x < a) a = x;
      if (x > c) c = x;
      if (y < b) b = y;
      if (y > d) d = y;
    }

    blot.box = [a, b, c, d];
  };

  const bath = {
    blots,

    /** A drop, still so small that nobody sees it. */
    add(x: number, y: number, ink: number) {
      const n = 40;

      const blot: Blot = {
        home: new Float32Array(n * 2),
        off: new Float32Array(n * 2),
        n,
        ink,
        box: [x, y, x, y],
      };

      for (let i = 0; i < n; i++) {
        blot.home[i * 2] = x + Math.cos((i / n) * 2 * Math.PI) * 0.01;
        blot.home[i * 2 + 1] = y + Math.sin((i / n) * 2 * Math.PI) * 0.01;
      }

      blots.push(blot);
      return blot;
    },

    /** Some of them get this much more room, in square pixels by pi. All others go out of their way. */
    grow(list: { x: number; y: number; more: number }[]) {
      const many = list.length;
      const at = new Float64Array(many * 3);

      for (let j = 0; j < many; j++) {
        at[j * 3] = list[j].x;
        at[j * 3 + 1] = list[j].y;
        at[j * 3 + 2] = list[j].more;
      }

      for (const blot of blots) {
        const { home } = blot;
        const end = blot.n * 2;
        let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];

        for (let i = 0; i < end; i += 2) {
          let x = home[i];
          let y = home[i + 1];

          for (let j = 0; j < many * 3; j += 3) {
            const dx = x - at[j];
            const dy = y - at[j + 1];
            const far = dx * dx + dy * dy;
            const k = Math.sqrt(1 + at[j + 2] / (far > 1e-6 ? far : 1e-6));
            x = at[j] + dx * k;
            y = at[j + 1] + dy * k;
          }

          home[i] = x;
          home[i + 1] = y;
          if (x < a) a = x;
          if (x > c) c = x;
          if (y < b) b = y;
          if (y > d) d = y;
        }

        blot.box = [a, b, c, d];
      }
    },

    /** A needle goes from one place to the next, and takes the ink with it. What is near follows the most. */
    draw(x0: number, y0: number, x1: number, y1: number, wide: number, much = 1) {
      const dx = (x1 - x0) * much;
      const dy = (y1 - y0) * much;
      const long = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1e-6;

      for (const blot of blots) {
        const { home, box } = blot;
        const room = wide * 4;
        if (
          box[0] > Math.max(x0, x1) + room ||
          box[2] < Math.min(x0, x1) - room ||
          box[1] > Math.max(y0, y1) + room ||
          box[3] < Math.min(y0, y1) - room
        )
          continue;

        for (let i = 0; i < blot.n * 2; i += 2) {
          const t = Math.max(
            0,
            Math.min(1, ((home[i] - x0) * (x1 - x0) + (home[i + 1] - y0) * (y1 - y0)) / long),
          );

          const far = Math.hypot(home[i] - x0 - (x1 - x0) * t, home[i + 1] - y0 - (y1 - y0) * t);
          const k = Math.exp(-far / wide);
          home[i] += dx * k;
          home[i + 1] += dy * k;
        }

        measure(blot);
      }
    },

    /** Between two moments of a comb on its way: `from` and `to` are 0 at the beginning, and 1 when it has left. */
    comb(comb: Comb, w: number, h: number, from: number, to: number) {
      if (comb.way === 'round') {
        bath.curl(comb.gap, comb.far * (to - from));
        return;
      }

      const down = comb.way === 'down' || comb.way === 'up';
      const back = comb.way === 'up' || comb.way === 'left' ? -1 : 1;
      const long = down ? h : w;
      const [a, b] = down ? [1, 0] : [0, 1];
      /* In front of the teeth the ink piles up over this length, so that it never overtakes itself. */
      const soft = comb.far * 2.6;
      const room = comb.far * 2;
      const front = (t: number) => -room - soft + (long + room * 2 + soft * 2) * t;
      const [f0, f1] = [front(from), front(to)];

      const pull = (at: number, line: number) => {
        const t = Math.max(0, Math.min(1, (line - at) / soft + 0.5));
        return t * t * (3 - 2 * t);
      };

      for (const blot of blots) {
        const { home } = blot;

        for (let i = 0; i < blot.n * 2; i += 2) {
          const at = back > 0 ? home[i + a] : long - home[i + a];
          const k = pull(at, f1) - pull(at, f0);
          if (k <= 0) continue;
          let cross = home[i + b] - (comb.at ?? 0);
          if (comb.wave) cross += Math.sin((home[i + a] / comb.wave[1]) * 2 * Math.PI) * comb.wave[0];
          const tooth = Math.abs((((cross % comb.gap) + comb.gap * 1.5) % comb.gap) - comb.gap / 2);
          /* Round at the tooth itself, as a real one is. */
          home[i + a] +=
            back * comb.far * k * Math.exp(-(Math.hypot(tooth, comb.gap * 0.07) / comb.gap) * 5.2);
        }

        measure(blot);
      }
    },

    /** Everything turns around the middle of its own field, the most in the middle, and not at all at the edge. */
    curl(gap: number, turn: number) {
      const high = gap * 0.8;

      for (const blot of blots) {
        const { home } = blot;

        for (let i = 0; i < blot.n * 2; i += 2) {
          const row = Math.round(home[i + 1] / high);
          const push = row % 2 ? gap / 2 : 0;
          const x = Math.round((home[i] - push) / gap) * gap + push;
          const y = row * high;
          const dx = home[i] - x;
          const dy = home[i + 1] - y;
          const far = Math.hypot(dx, dy) / (gap * 0.4);
          if (far >= 1) continue;
          const angle = turn * (1 - far * far) ** 2;
          const [c, s] = [Math.cos(angle), Math.sin(angle)];
          home[i] = x + dx * c - dy * s;
          home[i + 1] = y + dx * s + dy * c;
        }

        measure(blot);
      }
    },

    /** Edges that have been pulled long get more corners, and those that were pushed together get fewer. */
    tidy(w: number, h: number) {
      let all = 0;
      for (const blot of blots) all += blot.n;
      const long = all > MOST ? LONG * 3 : LONG;

      for (let at = blots.length - 1; at >= 0; at--) {
        const blot = blots[at];
        const { home, off, n, box } = blot;

        /* Pushed so far out that it never comes back. */
        if (box[2] < -w || box[0] > w * 2 || box[3] < -h || box[1] > h * 2) {
          blots.splice(at, 1);
          continue;
        }

        const next: number[] = [];
        const nextOff: number[] = [];
        let lastX = home[(n - 1) * 2];
        let lastY = home[(n - 1) * 2 + 1];
        let changed = false;

        for (let i = 0; i < n; i++) {
          const x = home[i * 2];
          const y = home[i * 2 + 1];
          const far = Math.hypot(x - lastX, y - lastY);

          if (far < SHORT && n > 40 && i % 2) {
            changed = true;
            continue;
          }

          if (far > long && x > -80 && x < w + 80 && y > -80 && y < h + 80) {
            const j = (i + n - 1) % n;
            const h0 = (i + n - 2) % n;
            const k = (i + 1) % n;
            const p = [home[h0 * 2], home[h0 * 2 + 1]];
            const q = [home[k * 2], home[k * 2 + 1]];
            const many = Math.min(8, Math.ceil(far / long));
            changed = true;

            for (let m = 1; m < many; m++) {
              const t = m / many;
              const [u, uu] = [t * t, t * t * t];
              /* A round line through its neighbours. */
              const on = (p0: number, p1: number, p2: number, p3: number) =>
                p1 +
                0.5 *
                  ((p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u + (3 * p1 - p0 - 3 * p2 + p3) * uu);
              next.push(on(p[0], home[j * 2], x, q[0]), on(p[1], home[j * 2 + 1], y, q[1]));
              nextOff.push(
                off[j * 2] + (off[i * 2] - off[j * 2]) * t,
                off[j * 2 + 1] + (off[i * 2 + 1] - off[j * 2 + 1]) * t,
              );
            }
          }

          next.push(x, y);
          nextOff.push(off[i * 2], off[i * 2 + 1]);
          lastX = x;
          lastY = y;
        }

        if (changed) {
          blot.home = Float32Array.from(next);
          blot.off = Float32Array.from(nextOff);
          blot.n = next.length / 2;
        }
      }
    },

    /** Puts its edge into a path. */
    trace(to: CanvasRenderingContext2D, blot: Blot) {
      const { home, off, n } = blot;
      const X = (i: number) => home[i * 2] + off[i * 2];
      const Y = (i: number) => home[i * 2 + 1] + off[i * 2 + 1];
      let [px, py] = [X(0), Y(0)];
      to.beginPath();
      to.moveTo((X(n - 1) + px) / 2, (Y(n - 1) + py) / 2);

      for (let i = 1; i <= n; i++) {
        const x = X(i % n);
        const y = Y(i % n);
        to.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        px = x;
        py = y;
      }

      to.closePath();
    },

    paint(to: CanvasRenderingContext2D, w: number, h: number, inks: string[], vein?: string) {
      for (const blot of blots) {
        const { box } = blot;
        if (box[0] > w + 60 || box[2] < -60 || box[1] > h + 60 || box[3] < -60) continue;
        bath.trace(to, blot);
        to.fillStyle = inks[blot.ink % inks.length];
        to.fill();

        if (vein) {
          to.strokeStyle = vein;
          to.stroke();
        }
      }
    },
  };

  return bath;
}

export type Bath = ReturnType<typeof createBath>;

export type Pattern = 'stones' | 'combed' | 'waves' | 'curls';

/** What a comb does, one after the other. */
export const combs = (pattern: Pattern, size: number): Comb[] =>
  pattern === 'stones'
    ? []
    : [
        { way: 'right', gap: size * 3.4, far: size * 2.6 },
        { way: 'left', gap: size * 3.4, far: size * 2.6, at: size * 1.7 },
        ...(pattern === 'combed' ? [{ way: 'down', gap: size * 0.95, far: size * 1.5 } as Comb] : []),
        ...(pattern === 'waves'
          ? [{ way: 'down', gap: size * 2.3, far: size * 2, wave: [size * 1.1, size * 7] } as Comb]
          : []),
        ...(pattern === 'curls'
          ? [
              { way: 'down', gap: size * 0.95, far: size * 1.5 } as Comb,
              { way: 'round', gap: size * 6.4, far: 4.4 } as Comb,
            ]
          : []),
      ];

export type Fall = { x: number; y: number; r: number; ink: number };

/** Where drops fall, so that they cover it all. The first one is at the point. */
export function falls(
  w: number,
  h: number,
  size: number,
  inks: number,
  from: { x: number; y: number },
  random: () => number,
): Fall[] {
  const out: Fall[] = [{ x: from.x, y: from.y, r: size * 2.1, ink: 0 }];
  const count = Math.min(170, Math.round((w * h) / (size * size * 7.4)) + 10);

  for (let i = 1; i < count; i++) {
    let best = { x: 0, y: 0 };
    let most = -1;

    /* Of a few places it takes the one that is farthest from the last ones. */
    for (let j = 0; j < 5; j++) {
      const place = { x: random() * w * 1.1 - w * 0.05, y: random() * h * 1.1 - h * 0.05 };
      let near = Infinity;
      for (const fall of out.slice(-22))
        near = Math.min(near, Math.hypot(place.x - fall.x, place.y - fall.y));
      if (near > most) [most, best] = [near, place];
    }

    /* Few large ones and many small ones, the small ones last. */
    const r = size * (0.5 + 2.1 * random() ** 1.4) * (1.75 - (i / count) * 1.1);
    /* The ink whose own drops are the farthest away, so that no colour keeps to itself. */
    let ink = 0;
    most = -1;

    for (let j = 0; j < inks; j++) {
      let near = 4 * size * (1 + random());
      for (const fall of out)
        if (fall.ink === j)
          near = Math.min(near, Math.hypot(best.x - fall.x, best.y - fall.y) - fall.r * 0.5);
      near += random() * size;
      if (near > most) [most, ink] = [near, j];
    }

    out.push({ ...best, r, ink });
  }

  return out;
}
