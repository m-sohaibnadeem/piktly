/** Time goes on in steps of the same length on every screen. */
const STEP = 1 / 240;

export type Knot = { x: number; y: number; px: number; py: number };

/** A rope that hangs and swings, or a cable that lies on the floor. Knots that are `held` stay where they are put. */
export function createRope(
  count: number,
  long: number,
  {
    gravity = 1500,
    drag = 0.9,
    floor = Infinity,
    stiff = 0,
  }: { gravity?: number; drag?: number; floor?: number; stiff?: number } = {},
) {
  const knots: Knot[] = Array.from({ length: count + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const held = new Set<number>([0]);
  const gap = long / count;
  let spare = 0;

  const rope = {
    knots,
    held,
    gap,

    /** Puts a knot somewhere, without any speed. */
    put(i: number, x: number, y: number) {
      const knot = knots[i];
      knot.x = knot.px = x;
      knot.y = knot.py = y;
    },

    /** Moves one that is held, so that the others feel it. */
    move(i: number, x: number, y: number) {
      knots[i].x = x;
      knots[i].y = y;
    },

    /** In pixels a second. */
    kick(i: number, x: number, y: number) {
      knots[i].px -= x * STEP;
      knots[i].py -= y * STEP;
    },

    step() {
      const slow = Math.exp(-drag * STEP);

      knots.forEach((knot, i) => {
        if (held.has(i)) return;
        const vx = (knot.x - knot.px) * slow;
        const vy = (knot.y - knot.py) * slow;
        knot.px = knot.x;
        knot.py = knot.y;
        knot.x += vx;
        knot.y += vy + gravity * STEP * STEP;
      });

      for (let round = 0; round < 6; round++) {
        for (let i = 0; i < count; i++) pull(i, i + 1, gap, 1);
        /* It does not like to be bent. */
        if (stiff) for (let i = 0; i < count - 1; i++) pull(i, i + 2, gap * 2, stiff);
      }

      for (const [i, knot] of knots.entries()) {
        if (held.has(i) || knot.y <= floor) continue;
        knot.y = floor;
        knot.py = floor;
        /* It lies there, and does not slide for long. */
        knot.px = knot.x - (knot.x - knot.px) * 0.94;
      }
    },

    run(dt: number) {
      spare = Math.min(0.05, spare + dt);
      for (; spare >= STEP; spare -= STEP) rope.step();
    },

    /** How fast the fastest knot is, in pixels a second. */
    get speed() {
      let most = 0;
      for (const [i, { x, y, px, py }] of knots.entries())
        if (!held.has(i)) most = Math.max(most, Math.hypot(x - px, y - py));
      return most / STEP;
    },
  };

  function pull(a: number, b: number, far: number, by: number) {
    const [one, two] = [knots[a], knots[b]];
    const x = two.x - one.x;
    const y = two.y - one.y;
    const now = Math.hypot(x, y) || 1e-6;
    /* When it is only stiff it pushes, and never pulls. */
    if (by < 1 && now >= far) return;
    const free = +!held.has(a) + +!held.has(b);
    if (!free) return;
    const part = (((now - far) / now) * by) / free;

    if (!held.has(a)) {
      one.x += x * part;
      one.y += y * part;
    }

    if (!held.has(b)) {
      two.x -= x * part;
      two.y -= y * part;
    }
  }

  return rope;
}

export type Rope = ReturnType<typeof createRope>;

/** A soft line through all of its knots. */
export function pathOf(knots: { x: number; y: number }[]) {
  const n = knots.length - 1;
  const f = (value: number) => +value.toFixed(2);
  let d = `M${f(knots[0].x)} ${f(knots[0].y)}`;

  for (let i = 1; i < n; i++) {
    const [a, b] = [knots[i], knots[i + 1]];
    const end = i === n - 1 ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    d += `Q${f(a.x)} ${f(a.y)} ${f(end.x)} ${f(end.y)}`;
  }

  return d;
}
