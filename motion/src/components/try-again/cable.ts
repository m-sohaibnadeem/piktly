import { clamp } from '../../foundation/base';
import { createEye } from '../../foundation/eye';
import { widthOf, write } from '../../foundation/hand';
import { flatten } from '../../foundation/path';
import { createRope, pathOf } from '../../foundation/rope';
import { feel } from '../../foundation/springs';
import { PICTURES } from '../one-line/pictures';

/** Where everything lies, in pixels from the top. */
export const FLOOR = 150;
const KNOTS = 16;
/** How long the plug is, from the cable to where it touches the socket. */
const PLUG = 30;
/** So near, and it goes in by itself. */
const NEAR = 34;

export type Plan = {
  /** The word that the cable writes, up to where it is loose. */
  word: string;
  from: { x: number; y: number };
  /** Where the plug goes in. */
  socket: { x: number; y: number };
  /** From the socket to the lamp, and through it. */
  rest: string;
  lamp: { x: number; y: number };
  long: number;
  /** Where the plug lies when it is out. */
  out: { x: number; y: number };
};

const text = (dots: number[]) =>
  dots.reduce((all, value, i) => all + (i % 2 ? ' ' : i ? 'L' : 'M') + +value.toFixed(2), '');

/** Puts everything on a line as wide as there is room. */
export function plan(width: number, word: string): Plan {
  const small = width < 560;
  const y = FLOOR - 1;
  const socket = { x: width * (small ? 0.62 : 0.66), y: y - 11 };
  const size = word ? Math.min(small ? 20 : 30, (width * (small ? 0.32 : 0.36)) / widthOf(word)) : 0;
  const dots = [0, y];

  if (word) {
    const { line } = write(word, size, y - 1);
    const start = small ? 2 : Math.max(8, width * 0.04);
    line.forEach((value, i) => dots.push(i % 2 ? value : value + start));
  }

  const x = dots[dots.length - 2];
  const from = { x: x + (small ? 14 : 26), y };
  /* Softly down to the floor. */
  const last = dots[dots.length - 1];
  for (let i = 1; i <= 8; i++) {
    const k = i / 8;
    dots.push(x + (from.x - x) * k, last + (y - last) * k * k * (3 - 2 * k));
  }

  const scale = small ? 0.86 : 1.16;
  const lampX = small ? width - 120 * scale + 26 * scale : width - 120 * scale - Math.max(0, width * 0.02);
  const bulb = flatten(PICTURES.bulb).map((value, i) =>
    i % 2 ? y - (84 - value) * scale : lampX + value * scale,
  );
  /* The cable leaves the socket behind, and what is left of the ground after the lamp is not needed. */
  let end = bulb.length;
  while (bulb[end - 1] >= y - 0.01 && bulb[end - 2] > lampX + 67 * scale) end -= 2;
  const gone = small ? 0 : width;
  const tail = gone > lampX + 70 * scale ? [gone, y] : [];
  const rest = [
    socket.x + 30,
    socket.y,
    socket.x + 36,
    socket.y + 1,
    socket.x + 42,
    socket.y + 5,
    socket.x + 48,
    socket.y + 9.5,
    socket.x + 55,
    y,
    ...bulb.slice(2, end + 2),
    ...tail,
  ];

  const far = socket.x - PLUG - from.x;

  return {
    word: text(dots),
    from,
    socket,
    rest: text(rest),
    lamp: { x: lampX + 60 * scale, y: y - 45 * scale },
    long: Math.max(60, far * 1.16),
    out: { x: from.x + far * 0.66, y: y - 9 },
  };
}

export type CableState = 'loose' | 'trying' | 'works';

/** The loose part of the cable, with the plug at its end. */
export function createCable(
  svg: SVGSVGElement,
  given: Plan,
  { onIn, first }: { onIn: () => void; first: CableState },
) {
  const part = (name: string) => svg.querySelector<SVGElement>(`[data-plug="${name}"]`)!;
  const eye = createEye(svg);
  let here = given;
  let rope = createRope(KNOTS, here.long, { floor: FLOOR - 1, stiff: 0.5, drag: 1.6 });
  /** The end of the cable where the plug begins, and how it is turned. */
  const plug = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 };
  let state: 'free' | 'held' | 'goes' | 'in' = 'free';
  let spot = { x: 0, y: 0 };
  let last = 0;
  let begun = 0;
  let start = { x: 0, y: 0, a: 0 };
  /** How far the current has come, from 0 to 1, and how far it may go. */
  let flow = 0;
  let to = 0;
  let quiet = 0;

  const inside = () => ({ x: here.socket.x - PLUG, y: here.socket.y });

  const lay = () => {
    rope = createRope(KNOTS, here.long, { floor: FLOOR - 1, stiff: 0.5, drag: 1.6 });
    rope.held.add(KNOTS);
    const end = state === 'in' ? inside() : here.out;
    Object.assign(plug, { ...end, a: state === 'in' ? 0 : 0.16, vx: 0, vy: 0, va: 0 });

    for (let i = 0; i <= KNOTS; i++) {
      const k = i / KNOTS;
      const x = here.from.x + (end.x - here.from.x) * k;
      /* What is too long stands up in a bow. */
      rope.put(i, x, here.from.y + (end.y - here.from.y) * k - Math.sin(k * Math.PI) * 34);
    }

    for (let i = 0; i < 500; i++) rope.step();
  };

  const set = () => {
    part('cable').setAttribute('d', pathOf(rope.knots));
    part('hold').setAttribute(
      'transform',
      `translate(${plug.x.toFixed(2)} ${plug.y.toFixed(2)}) rotate(${((plug.a * 180) / Math.PI).toFixed(2)})`,
    );

    /* The current goes through the word, the cable, and all the way to the lamp. */
    const dash = (name: string, a: number, b: number) => {
      const k = clamp((flow - a) / (b - a), 0, 1);
      part(name).style.strokeDasharray = `${k} 2`;
      part(name).style.opacity = k ? '1' : '0';
    };

    part('flowB').setAttribute('d', part('cable').getAttribute('d')!);
    dash('flowA', 0, 0.45);
    dash('flowB', 0.45, 0.65);
    dash('flowC', 0.65, 1);
  };

  const tick = (now: number) => {
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016) * feel().pace;
    last = now;
    const goal = inside();

    if (state === 'held') {
      const near = Math.hypot(spot.x - goal.x, spot.y - goal.y);
      const pull = clamp(1 - near / 90, 0, 1) * 0.5;
      const x = spot.x + (goal.x - spot.x) * pull;
      const y = spot.y + (goal.y - spot.y) * pull;
      const by = 1 - Math.exp(-26 * dt);
      const before = plug.x;
      plug.x += (x - plug.x) * by;
      plug.y += (y - plug.y) * by;
      const turn = clamp((plug.x - before) * 0.02 - (goal.y - plug.y) * -0.003, -0.7, 0.7) * (1 - pull * 1.6);
      plug.a += (turn - plug.a) * (1 - Math.exp(-12 * dt));
      plug.vx = plug.vy = plug.va = 0;
      if (near < NEAR) go();
    } else if (state === 'goes') {
      begun += dt / 0.42;
      const k = clamp(begun, 0, 1);
      const soft = k * k * (3 - 2 * k);
      /* Up in a bow, straight before the holes, and then in. */
      const far = goal.x - 18 - start.x;
      const first = clamp(k / 0.72, 0, 1);
      const one = first * first * (3 - 2 * first);
      const lift = Math.min(46, 12 + Math.abs(far) * 0.3);
      plug.x = start.x + far * one + 18 * clamp((k - 0.76) / 0.24, 0, 1) ** 2;
      plug.y = start.y + (goal.y - start.y) * soft - Math.sin(first * Math.PI) * lift;
      plug.a = start.a * (1 - one) - Math.sin(first * Math.PI) * 0.25;

      if (k === 1) {
        state = 'in';
        Object.assign(plug, { ...goal, a: 0 });
        rope.kick(KNOTS - 3, 0, 160);
        onIn();
      }
    } else if (state === 'free') {
      /* It falls, and lies on its side. */
      plug.vy += 1700 * dt;
      plug.vx *= Math.exp(-1.2 * dt);
      plug.x += plug.vx * dt;
      plug.y += plug.vy * dt;
      plug.a += plug.va * dt;
      const floor = FLOOR - 10;

      if (plug.y > floor) {
        plug.y = floor;
        plug.vy = plug.vy > 90 ? plug.vy * -0.32 : 0;
        plug.vx *= 0.7;
        plug.va = plug.va * 0.5 + (0.16 - plug.a) * 9;
      }

      /* It never lies on the word, and gets no further than its cable. */
      if (plug.x < here.from.x + 26) {
        plug.x = here.from.x + 26;
        plug.vx = Math.max(0, plug.vx);
      }

      const far = Math.hypot(plug.x - here.from.x, plug.y - here.from.y);

      if (far > here.long) {
        plug.x = here.from.x + ((plug.x - here.from.x) * here.long) / far;
        plug.y = here.from.y + ((plug.y - here.from.y) * here.long) / far;
        plug.vx *= -0.2;
      }
    }

    rope.move(0, here.from.x, here.from.y);
    rope.move(KNOTS, plug.x, plug.y);
    rope.run(dt);
    flow += clamp(to - flow, -dt * 6, dt * 1.5);
    set();

    const busy =
      state === 'held' ||
      state === 'goes' ||
      Math.abs(to - flow) > 0.001 ||
      rope.speed > 5 ||
      (state === 'free' && Math.abs(plug.vx) + Math.abs(plug.vy) + Math.abs(plug.va) * 40 > 30);

    quiet = busy ? 0 : quiet + dt;
    if (quiet < 0.4) eye.next(tick);
    else running = false;
  };

  let running = false;

  const wake = () => {
    quiet = 0;
    if (running) return;
    running = true;
    last = 0;
    eye.next(tick);
  };

  /** Nearer than the cable is long, and over the floor. */
  const reach = ({ x, y }: { x: number; y: number }) => {
    const [dx, dy] = [x - here.from.x, Math.min(y, FLOOR - 10) - here.from.y];
    const k = Math.min(1, here.long / Math.max(1, Math.hypot(dx, dy)));
    return { x: here.from.x + dx * k, y: here.from.y + dy * k };
  };

  function go() {
    if (state === 'goes' || state === 'in') return;
    state = 'goes';
    begun = 0;
    start = { x: plug.x, y: plug.y, a: plug.a };
    wake();
  }

  state = first === 'loose' ? 'free' : 'in';
  flow = to = first === 'works' ? 1 : 0;
  lay();
  set();

  return {
    /** The hand has it. */
    take(event: { clientX: number; clientY: number }) {
      if (state !== 'free' && state !== 'held') return;
      const box = svg.getBoundingClientRect();
      state = 'held';
      spot = reach({ x: event.clientX - box.left - 14, y: event.clientY - box.top });
      wake();
    },

    let() {
      if (state !== 'held') return;
      state = 'free';
      wake();
    },

    go,

    /** Current as far as the lamp, or none. */
    run(on: boolean) {
      to = on ? 1 : 0;
      wake();
    },

    /** It did not work: out it comes. */
    out() {
      to = 0;
      state = 'free';
      Object.assign(plug, { vx: -330, vy: -290, va: -3.4 });
      wake();
    },

    /** There is more room, or less. */
    resize(next: Plan) {
      here = next;
      lay();
      set();
    },

    end: eye.end,
  };
}
