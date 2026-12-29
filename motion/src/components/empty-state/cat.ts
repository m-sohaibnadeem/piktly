import { clamp } from '../../foundation/base';
import { createEye } from '../../foundation/eye';
import { createRope, pathOf } from '../../foundation/rope';
import { feel } from '../../foundation/springs';

/** The edge of the box, where the thread hangs, and how long it is. */
export const EDGE = 168;
export const HOOK = { x: 226, y: -4 };
export const THREAD = 104;
const KNOTS = 6;

/** Where the paws lie when they do nothing. */
const PAWS = [
  { x: 137, y: EDGE + 5 },
  { x: 183, y: EDGE + 5 },
];

/** How far it can reach. */
const REACH = 104;

export type Look = {
  /** The middle of the head, and how far it leans. */
  x: number;
  y: number;
  lean: number;
  /** Where it looks, from -1 to 1. */
  eyeX: number;
  eyeY: number;
  /** How wide its pupils are, and how far its eyes are shut. */
  wide: number;
  shut: number;
  /** How far the ears are turned back. */
  ears: number;
  tail: number;
  paws: { x: number; y: number }[];
};

export const AWAKE: Look = {
  x: 160,
  y: 122,
  lean: 0,
  eyeX: 0.7,
  eyeY: -0.35,
  wide: 0.45,
  shut: 0,
  ears: 0,
  tail: 0,
  paws: PAWS,
};

/** Everything that is drawn, by its name. */
export type Drawn = Record<string, Record<string, string | number>>;

const f = (value: number) => +value.toFixed(2);

export function draw(look: Look): Drawn {
  const { x, y, lean, tail } = look;
  const eye = (side: number) => ({
    cx: f(side * 13.5 + look.eyeX * 0.8),
    cy: f(1 + look.eyeY * 0.6),
    rx: 8,
    ry: f(Math.max(0.01, 8 * (1 - look.shut))),
  });

  const pupil = (side: number) => ({
    cx: f(side * 13.5 + look.eyeX * 3.4),
    cy: f(1 + look.eyeY * 2.8),
    rx: f(1.7 + look.wide * 4.1),
    ry: f(Math.max(0.01, (5.6 + look.wide * 0.9) * (1 - look.shut))),
  });

  const paw = (i: number) => {
    const { x: px, y: py } = look.paws[i];
    const far = Math.hypot(px - PAWS[i].x, py - PAWS[i].y) / REACH;
    const from = PAWS[i].x + (i ? 1 : -1) * 2;
    return {
      d: `M${from} ${EDGE - 4}Q${f(from + (px - from) * 0.25 + (i ? 9 : -9) * far)} ${f(EDGE - 4 + (py - EDGE) * 0.7)} ${f(px)} ${f(py)}`,
    };
  };

  return {
    head: { transform: `translate(${f(x)} ${f(y)}) rotate(${f(lean)})` },
    earA: { transform: `rotate(${f(-look.ears * 24)} -18 -14)` },
    earB: { transform: `rotate(${f(look.ears * 24)} 18 -14)` },
    eyeA: eye(-1),
    eyeB: eye(1),
    pupilA: pupil(-1),
    pupilB: pupil(1),
    /* Two lines, when it sleeps. */
    lids: { opacity: look.shut > 0.9 ? 1 : 0 },
    body: {
      d: `M122 ${EDGE + 6}C124 ${EDGE - 18} ${f(x - 34)} ${f(y + 24)} ${f(x - 17)} ${f(y + 12)}L${f(x + 17)} ${f(y + 12)}C${f(x + 34)} ${f(y + 24)} 196 ${EDGE - 18} 198 ${EDGE + 6}Z`,
    },
    tail: {
      d: `M126 ${EDGE + 4}C${f(108 - tail * 4)} 150 ${f(84 - tail * 12)} 146 ${f(88 - tail * 18)} 120S${f(112 - tail * 30)} 104 ${f(100 - tail * 40)} ${f(84 + Math.abs(tail) * 8)}`,
    },
    pawA: paw(0),
    pawB: paw(1),
  };
}

/** The thread and the point, when they hang still. */
export const HANGING = `M${HOOK.x} ${HOOK.y}V${HOOK.y + THREAD}`;

/**
 * A cat in a box. It looks after the point, and after your hand when that is quicker. What comes near enough is hit, and
 * when nothing happens for long it falls asleep.
 */
export function createCat(svg: SVGSVGElement, { bored = 26 }: { bored?: number } = {}) {
  const part = (name: string) => svg.querySelector<SVGElement>(`[data-cat="${name}"]`)!;
  const parts = new Map<string, SVGElement>();
  const rope = createRope(KNOTS, THREAD, { gravity: 2400, drag: 0.6, stiff: 0.5 });
  rope.knots.forEach((_, i) => rope.put(i, HOOK.x, HOOK.y + (THREAD / KNOTS) * i));

  const look: Look = { ...AWAKE, paws: PAWS.map((paw) => ({ ...paw })) };
  const speed = { x: 0, y: 0, lean: 0, eyeX: 0, eyeY: 0, wide: 0, ears: 0 };
  const eye = createEye(svg);
  /** What the hand is at, and until when that is worth looking at. */
  const hand = { x: 0, y: 0, until: 0, fast: 0 };
  /** The blow that is on its way: which paw, and since when. */
  let blow: { paw: number; t: number; hit: boolean; x: number; y: number } | null = null;
  let held = false;
  let away = false;
  let last = 0;
  let clock = 0;
  let awake = 0;
  let next = 3.5;
  let blink = 2;
  let blinking = -1;
  let wag = 1.5;
  let wagging = 0;
  let going = false;
  let pause = 0;

  const set = () => {
    for (const [name, values] of Object.entries(draw(look))) {
      const element = parts.get(name) ?? part(name);
      parts.set(name, element);
      for (const [key, value] of Object.entries(values)) element.setAttribute(key, String(value));
    }

    const point = rope.knots[KNOTS];
    /* The rest of it follows the head down. */
    const gone = clamp((look.y - EDGE + 12) / 34, 0, 1);
    parts.get('tail')!.style.strokeDasharray = gone ? `${1 - gone} 2` : '';
    parts.get('tail')!.style.opacity = gone === 1 ? '0' : '';
    for (const paw of ['pawA', 'pawB'])
      parts.get(paw)!.style.strokeWidth = gone ? String(14 * (1 - gone)) : '';
    part('thread').setAttribute('d', pathOf(rope.knots));
    part('point').setAttribute('transform', `translate(${f(point.x)} ${f(point.y)})`);
  };

  const ease = (key: keyof typeof speed, to: number, stiff: number, damp: number, dt: number) => {
    speed[key] += ((to - look[key]) * stiff - speed[key] * damp) * dt;
    look[key] += speed[key] * dt;
  };

  const strike = () => {
    const { x, y } = rope.knots[KNOTS];
    const paw = x > 160 ? 1 : 0;
    if (Math.hypot(x - PAWS[paw].x, y - (EDGE - 4)) > REACH) return false;
    blow = { paw, t: 0, hit: false, x, y };
    return true;
  };

  const tick = (now: number) => {
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016) * feel().pace;
    last = now;
    clock += dt;
    const point = rope.knots[KNOTS];
    rope.run(dt);
    const pace = rope.speed;
    const asleep = clock - awake > bored && !held;
    if (held) awake = clock;

    /* It looks at what moves. */
    const other = clock < hand.until && hand.fast > pace * 1.3 && !held;
    const at = other ? hand : point;
    const dx = clamp((at.x - look.x) / 90, -1, 1);
    const dy = clamp((at.y - look.y) / 80, -1, 1);
    const near = clamp(1 - Math.hypot(point.x - 160, point.y - 122) / 150, 0, 1);
    const lively = clamp(pace / 260, 0, 1) * (0.5 + near * 0.5);

    if (away) {
      ease('x', 160, 90, 16, dt);
      ease('y', EDGE + 50, 120, 17, dt);
      ease('lean', 0, 90, 14, dt);
    } else if (asleep) {
      const breath = Math.sin(clock * 1.7) * 0.9;
      ease('x', 153, 26, 9, dt);
      ease('y', EDGE - 24 + breath, 26, 9, dt);
      ease('lean', -11, 24, 9, dt);
      ease('ears', 0.25, 40, 11, dt);
      ease('wide', 0.2, 40, 12, dt);
    } else {
      ease('x', 160 + dx * 15, 70, 13, dt);
      ease('y', 122 + dy * 9 + lively * 5, 70, 13, dt);
      ease('lean', dx * 9 + clamp(speed.x * 0.05, -6, 6), 60, 11, dt);
      ease('eyeX', dx, 260, 28, dt);
      ease('eyeY', dy, 260, 28, dt);
      ease('wide', 0.25 + lively * 0.75, 90, 15, dt);
      ease('ears', blow ? 0.8 : lively * 0.35, 160, 18, dt);
    }

    /* Its eyes. */
    if (clock > blink && blinking < 0 && !asleep) blinking = clock;
    const closing = blinking < 0 ? 0 : 1 - Math.abs(clamp((clock - blinking) / 0.17, 0, 1) * 2 - 1);

    if (blinking >= 0 && clock - blinking > 0.17) {
      blinking = -1;
      blink = clock + (Math.random() < 0.2 ? 0.16 : 2.4 + Math.random() * 4);
    }

    const shut = asleep ? 1 : closing;
    look.shut += (shut - look.shut) * Math.min(1, dt * (asleep ? 2.2 : 40));

    /* The end of its tail says what it thinks. */
    if (clock > wag) {
      wagging = asleep ? 0.25 : 1;
      wag = clock + 3 + Math.random() * 4;
    }

    wagging = Math.max(lively * 0.8, wagging - dt * 0.42);
    look.tail = Math.sin(clock * (4 + lively * 5)) * wagging * 0.55;

    /* Now and then it cannot help it. */
    if (!blow && !asleep && !away && clock > next) {
      next = clock + (held ? 0.55 : pace > 90 ? 0.8 : 5 + Math.random() * 5);
      if (!strike()) next = clock + 0.12;
    }

    look.paws.forEach((paw, i) => {
      const rest = PAWS[i];
      let to: { x: number; y: number } = rest;
      let quick = 11;

      if (blow?.paw === i) {
        const side = i ? 1 : -1;
        if (blow.t < 0.15) to = { x: PAWS[i].x + side * 4, y: EDGE - 30 };
        else if (blow.t < 0.3) to = { x: point.x + side * 3, y: point.y + 5 };
        quick = blow.t < 0.15 ? 22 : blow.t < 0.3 ? 34 : 9;
      }

      const by = 1 - Math.exp(-quick * dt);
      paw.x += (to.x - paw.x) * by;
      paw.y += (to.y - paw.y) * by;
    });

    if (blow) {
      blow.t += dt;
      const paw = look.paws[blow.paw];

      if (!blow.hit && blow.t > 0.15 && Math.hypot(paw.x - point.x, paw.y - point.y) < 13) {
        blow.hit = true;
        blow.t = Math.max(blow.t, 0.3);
        if (!held)
          rope.kick(KNOTS, (blow.paw ? 1 : -1) * (340 + Math.random() * 260), -90 - Math.random() * 90);
      }

      if (blow.t > 0.62) blow = null;
    }

    set();
    if (away && look.y > EDGE + 44) return;
    eye.next(tick);
  };

  const start = () => {
    if (going) return;
    going = true;
    last = 0;
    eye.next(tick);
  };

  const place = (event: { clientX: number; clientY: number }) => {
    const box = svg.getBoundingClientRect();
    const k = svg.viewBox.baseVal.width / box.width;
    return { x: (event.clientX - box.left) * k, y: (event.clientY - box.top) * k };
  };

  /** Not further than the thread is long. */
  const reach = ({ x, y }: { x: number; y: number }) => {
    const far = Math.hypot(x - HOOK.x, y - HOOK.y);
    const k = Math.min(1, THREAD / far);
    return { x: HOOK.x + (x - HOOK.x) * k, y: Math.min(HOOK.y + (y - HOOK.y) * k, EDGE + 30) };
  };

  return {
    start,

    /** The hand is somewhere on the page. */
    see(event: PointerEvent) {
      const spot = place(event);
      const now = performance.now();
      hand.fast = Math.min(
        900,
        (Math.hypot(spot.x - hand.x, spot.y - hand.y) / Math.max(8, now - pause)) * 1000,
      );
      pause = now;
      Object.assign(hand, spot);
      hand.until = clock + 1.6;
      if (Math.hypot(spot.x - 160, spot.y - 122) < 240) awake = clock;
    },

    take(event: { clientX: number; clientY: number }) {
      held = true;
      rope.held.add(KNOTS);
      const spot = reach(place(event));
      rope.move(KNOTS, spot.x, spot.y);
      next = Math.min(next, clock + 0.35);
    },

    let() {
      if (!held) return;
      held = false;
      rope.held.delete(KNOTS);
    },

    /** Somebody gives the point a push. */
    push(by: number) {
      awake = clock;
      rope.kick(KNOTS, by, -60);
      next = Math.min(next, clock + 0.5);
    },

    /** It goes down into the box, or comes back. */
    hide(now: boolean) {
      away = now;
      awake = clock;
      going = false;
      eye.stop();
      start();
    },

    end: eye.end,
  };
}
