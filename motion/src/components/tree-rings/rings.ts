/** A tree, cut through. Every ring is as wide as there is in it, and the oldest is in the middle. */
export type Ring = { id: string; size: number; big: boolean };

type Spot = { x: number; y: number };
export type RingsLook = { ink: string; pen: string; glow: string; paper: string };

export type RingsParts = {
  canvas: HTMLCanvasElement;
  look: () => RingsLook;
  /**
   * Where the words of the chosen ring begin, in pixels from the corner of the picture. Null when there are
   * none beside it.
   */
  goal: () => Spot | null;
};

type Spring = { v: number; s: number };

const pull = (spring: Spring, to: number, k: number, c: number, dt: number) => {
  spring.s += ((to - spring.v) * k - spring.s * c) * dt;
  spring.v += spring.s * dt;
};

const clamp = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const TAU = Math.PI * 2;
const TURNS = 168;

const noise = (count: number) => {
  const s = Math.sin(count * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function createRings({ canvas, look, goal: ask }: RingsParts) {
  /* Where the words are is asked once in a frame, and not again for every point of every ring. */
  let known: { goal: Spot | null; radius: number } | null = null;

  const place = () => (known ??= { goal: ask(), radius: 0 });
  const goal = () => place().goal;
  const context = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0;
  let H = 0;
  let band = false;
  let list: Ring[] = [];
  const outer: Spring[] = [];
  let to: number[] = [];
  let now = 0;
  let over = -1;
  let raf = 0;
  let last = 0;
  let dead = false;
  let begun = false;
  let col = context ? look() : null!;
  const bark: Spring = { v: 0, s: 0 };
  const all: Spring = { v: 0, s: 0 };
  const angle: Spring = { v: 0, s: 0 };
  const reach: Spring = { v: 0, s: 0 };
  const lit: number[] = [];
  const rise: number[] = [];
  let grown = 0;
  const wideWords = () => !!goal();

  /** Beside words there has to be room for the line. */
  const side = () => Math.min(W / 2 - 30, H / 2) + 2;

  const radius = () =>
    (place().radius ||= band
      ? Math.max(150, W * 0.56)
      : (wideWords() ? side() - 2 : Math.min(W, H) / 2) - 20);

  /** How wide each ring is, for what is shown. */
  const plan = () => {
    const R = radius();
    const values = list.map((ring) => 0.55 + Math.sqrt(Math.max(0, ring.size)) * 0.85 + (ring.big ? 0.5 : 0));
    const sum = values.reduce((total, b) => total + b, 0) || 1;
    let r = 0;
    to = values.map((x) => (r += (x / sum) * R));
    while (outer.length < to.length) outer.push({ v: to[outer.length], s: 0 });
    outer.length = to.length;

    while (rise.length < to.length) {
      rise.push(0);
      lit.push(0);
    }
  };

  /** Trees aren't round. What bends one ring bends all those that come after it. */
  let knots: (readonly [number, number])[] = [];

  const bend = (a: number, r: number) => {
    const R = radius();
    const k = r / R;

    let q =
      1 +
      0.03 * Math.sin(a * 2 + 0.7) +
      0.021 * Math.sin(a * 3 + 2.1 + k * 0.7) +
      0.008 * Math.sin(a * 7 + k * 3) +
      0.004 * Math.sin(a * 13 + k * 9);

    for (const [i, side] of knots) {
      const from = (i ? outer[i - 1].v : 0) / R;
      if (k <= from) continue;
      let d = (a - side) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      const s = k - from;
      q += 0.085 * Math.exp(-(d * d) / (0.02 + s * 0.05)) * Math.min(1, s * 14) * Math.exp(-s * 2.4);
    }

    return q;
  };

  /** On which side of it a branch grew. */
  const spot = (i: number) => 1.9 + noise(i + 3) * 3.1;

  const middle = (): Spot =>
    band
      ? { x: W / 2, y: 46 + bark.v * bend(-Math.PI / 2, bark.v) }
      : { x: wideWords() ? (goal()!.x < W / 2 ? W - side() : side()) : W / 2, y: H / 2 };

  const at = (a: number, r: number): Spot => {
    const otherSpot = middle();
    const q = r * bend(a, r);
    return { x: otherSpot.x + Math.cos(a) * q, y: otherSpot.y + Math.sin(a) * q };
  };

  const loop = (r: number, rough = 0) => {
    for (let i = 0; i <= TURNS; i++) {
      const a = (i / TURNS) * TAU;
      const otherSpot = at(a, r + (rough ? (noise(i % TURNS) - 0.5) * rough : 0));

      if (i) context!.lineTo(otherSpot.x, otherSpot.y);
      else context!.moveTo(otherSpot.x, otherSpot.y);
    }
  };

  const paint = () => {
    if (!context || !W || !H || !list.length) return;
    const d = Math.min(devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
      canvas.width = Math.round(W * d);
      canvas.height = Math.round(H * d);
    }

    context.setTransform(d, 0, 0, d, 0, 0);
    context.clearRect(0, 0, W, H);
    context.lineCap = context.lineJoin = 'round';
    const otherSpot = middle();
    const R = bark.v;
    if (all.v < 0.004) return;

    for (const [i] of list.entries()) {
      const a = i ? outer[i - 1].v : 0;
      const b = outer[i].v;
      const wide = b - a;
      const n = clamp(Math.round(wide / (band ? 4.6 : 3.4)), 1, 7);

      for (let j = 1; j <= n; j++) {
        const r = a + wide * Math.pow(j / n, 0.72);
        const inside = clamp((R - r) / 5 + 1, 0, 1);
        const near = Math.max(lit[i], i === over ? 1 : 0);
        const edge = j === n;
        const faint = (edge ? 0.2 : 0.1) * grown;
        const full = edge ? 0.86 : 0.44;
        const alpha = Math.max(mix(faint, mix(full, 1, near), inside), i === over ? 0.7 : 0);
        if (alpha < 0.015) continue;
        context.globalAlpha = alpha;
        context.strokeStyle = near > 0.5 ? col.pen : col.ink;
        context.lineWidth = (edge ? 1.25 : 0.8) + near * (edge ? 0.7 : 0.35);
        context.beginPath();
        loop(r);
        context.stroke();
      }
    }

    /* The heart, one crack that came with drying, and the knots of the big ones. */
    context.strokeStyle = context.fillStyle = col.ink;

    context.globalAlpha = 0.9;

    if (R > 6) {
      context.beginPath();
      context.arc(otherSpot.x, otherSpot.y, 1.7, 0, 7);
      context.fill();
      context.lineWidth = 1;
      context.beginPath();
      const long = R * 0.62;

      for (const side of [0, 1]) {
        const nextSpot = at(0.98, 2);
        context.moveTo(nextSpot.x, nextSpot.y);

        for (let i = 1; i <= 9; i++) {
          const k = i / 9;
          const thisSpot = at(0.98 + (noise(i * 3) - 0.5) * 0.05 + side * (1 - k) * 0.045, long * k);
          context.lineTo(thisSpot.x, thisSpot.y);
        }
      }

      context.globalAlpha = 0.6;
      context.stroke();
    }

    list.forEach((ring, i) => {
      if (!ring.big) return;
      const from = i ? outer[i - 1].v : 0;
      const k = clamp((R - from) / 12, 0, 1);
      if (k <= 0) return;
      const a = spot(i);
      const nextSpot = at(a, mix(from, outer[i].v, 0.55));
      context.save();
      context.translate(nextSpot.x, nextSpot.y);
      context.rotate(a);
      context.globalAlpha = 1;
      context.fillStyle = col.paper;
      const s = clamp((outer[i].v - from) * 0.42, 3.4, 9) * k;
      context.beginPath();
      context.ellipse(0, 0, s * 1.35, s, 0, 0, 7);
      context.fill();
      context.strokeStyle = lit[i] > 0.5 ? col.pen : col.ink;
      context.lineWidth = 1.15;
      context.stroke();

      for (const q of [0.62, 0.26]) {
        context.beginPath();
        context.ellipse(0, 0, s * 1.35 * q, s * q, 0, 0, 7);
        context.stroke();
      }

      context.restore();
    });

    /* The bark. It goes to where the tree ended then. */
    if (R > 3) {
      context.strokeStyle = col.ink;
      const thick = band ? 9 : 8;
      context.globalAlpha = 1;
      context.lineWidth = 1.7;
      context.beginPath();
      loop(R + 2.4);
      context.stroke();
      context.lineWidth = 1.3;
      context.beginPath();
      loop(R + 2.4 + thick, 3.4);
      context.stroke();
      context.lineWidth = 1;
      context.beginPath();
      const many = Math.round(clamp(R * 1.25, 26, band ? 420 : 250));

      for (let i = 0; i < many; i++) {
        const a = ((i + noise(i) * 0.7) / many) * TAU;
        const l = noise(i + 40);
        const nextSpot = at(a, R + 3.4 + l * 2);
        const thisSpot = at(a + (noise(i + 9) - 0.5) * 0.02, R + 3.4 + thick * (0.45 + 0.5 * noise(i + 77)));
        context.moveTo(nextSpot.x, nextSpot.y);
        context.lineTo(thisSpot.x, thisSpot.y);
      }

      context.globalAlpha = 0.75;
      context.stroke();
    }

    const r = clamp(bark.v, 0, 1e4);
    const p = at(angle.v, r);
    const g = goal();

    if (g && reach.v > 0.01) {
      /* One line goes from the ring to its words. */
      const x = mix(p.x, g.x, Math.min(1, reach.v));

      const y = mix(p.y, g.y, clamp(reach.v, 0, 1));
      context.globalAlpha = 1;
      context.strokeStyle = col.pen;
      context.lineWidth = 1.8;
      context.beginPath();
      context.moveTo(p.x, p.y);
      const h = (g.x - p.x) * 0.5;
      context.bezierCurveTo(p.x + h * Math.min(1, reach.v), p.y, x - h * 0.6, y, x, y);
      context.stroke();
    }

    context.globalAlpha = 1;
    context.fillStyle = col.paper;
    context.beginPath();
    context.arc(p.x, p.y, 7.6, 0, 7);
    context.fill();
    context.fillStyle = col.glow;
    context.beginPath();
    context.arc(p.x, p.y, 5.2 * Math.min(1, all.v * 3), 0, 7);
    context.fill();
  };

  const aim = () => {
    if (band) return -Math.PI / 2;
    const otherSpot = goal();
    if (!otherSpot || bark.v < 4) return -0.62;
    const nextSpot = middle();
    const a = Math.asin(clamp((otherSpot.y - nextSpot.y) / (bark.v * 1.03), -0.9, 0.9));
    return otherSpot.x < nextSpot.x ? Math.PI - a : a;
  };

  const end = () => (list.length ? (to[now] ?? 0) : 0);
  let moving = 0;

  const step = (dt: number) => {
    outer.forEach((spring, i) => pull(spring, to[i], 150, 23, dt));
    pull(all, begun ? 1 : 0, 60, 15, dt);

    /* It grows slowly at first, then keeps up with the reader. */
    const k = grown > 0.98 ? 130 : 17;

    pull(bark, begun ? end() : 0, k, grown > 0.98 ? 21 : 7.6, dt);
    if (begun && bark.v > end() * 0.94) grown = Math.min(1, grown + dt * 2.2);
    pull(angle, aim(), 210, 28, dt);
    pull(reach, begun && grown > 0.3 ? 1 : 0, 70, 15, dt);

    lit.forEach((value, i) => {
      lit[i] =
        value + ((i === now && bark.v > (i ? outer[i - 1].v : 0) ? 1 : 0) - value) * Math.min(1, dt * 11);
    });
  };

  const jump = () => {
    outer.forEach((spring, i) => {
      spring.v = to[i];
      spring.s = 0;
    });

    all.v = begun ? 1 : 0;
    grown = begun ? 1 : 0;
    bark.v = begun ? end() : 0;
    bark.s = 0;
    reach.v = begun ? 1 : 0;

    lit.forEach((_, i) => {
      lit[i] = i === now ? 1 : 0;
    });

    angle.v = aim();
    angle.s = 0;
  };

  const quiet = () =>
    begun &&
    grown >= 1 &&
    Math.abs(bark.v - end()) < 0.05 &&
    Math.abs(bark.s) < 0.5 &&
    Math.abs(angle.v - aim()) < 0.001 &&
    Math.abs(angle.s) < 0.01 &&
    Math.abs(reach.v - 1) < 0.002 &&
    outer.every((spring, i) => Math.abs(spring.v - to[i]) < 0.05 && Math.abs(spring.s) < 0.5) &&
    lit.every((value, i) => Math.abs(value - (i === now ? 1 : 0)) < 0.01);

  const frame = (ms: number) => {
    raf = 0;
    if (dead) return;
    known = null;

    if (still.matches) {
      jump();
      paint();
      return;
    }

    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;
    for (; dt > 0; dt -= 0.006) step(Math.min(0.006, dt));
    paint();

    if ((quiet() || !begun) && ms > moving) {
      last = 0;
      return;
    }

    raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (!raf && !dead && context) raf = requestAnimationFrame(frame);
  };

  return {
    ok: !!context,
    size(w: number, h: number, strip: boolean) {
      if (w === W && h === H && strip === band) return;
      const first = !W;
      W = w;
      H = h;
      band = strip;
      known = null;

      if (context) {
        plan();

        outer.forEach((spring, i) => {
          spring.v = to[i];
          spring.s = 0;
        });

        if (!first && begun && grown >= 1) {
          bark.v = end();
          bark.s = 0;
        }

        paint();
        wake();
      }
    },

    colours() {
      if (!context) return;
      known = null;
      col = look();
      paint();
    },

    rings(rings: Ring[]) {
      known = null;
      list = rings;
      knots = rings.flatMap((ring, i) => (ring.big ? [[i, spot(i)] as const] : []));

      if (W && context) {
        plan();
        wake();
      }
    },

    read(i: number) {
      if (i === now) return;
      now = i;
      wake();
    },

    begin(at_once: boolean) {
      if (begun) return;
      known = null;
      begun = true;
      if (at_once) jump();
      wake();
    },

    /** The page is being scrolled. */
    moved() {
      moving = performance.now() + 120;
      wake();
    },

    /** Which ring is there? */
    find(x: number, y: number) {
      known = null;
      const otherSpot = middle();
      const a = Math.atan2(y - otherSpot.y, x - otherSpot.x);
      const distance = Math.hypot(x - otherSpot.x, y - otherSpot.y);
      for (let i = 0; i < outer.length; i++) if (distance <= outer[i].v * bend(a, outer[i].v)) return i;
      return -1;
    },

    over(i: number) {
      if (i === over) return;
      known = null;
      over = i;
      paint();
    },

    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}
