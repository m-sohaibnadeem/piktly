import type { Box } from './matter';
import { createPace, type Pace } from './pace';
import { rgb, type Look, type Scene } from './scene';
import { whenBuilt } from './shader';

/** What every drawn background shares: where it begins, how it feels the hand, and when it stops. */
export type Point = {
  x: number;
  y: number;
  z: number;
  /** It has been put down. */
  on: boolean;
};

export type Play<O> = {
  w: number;
  h: number;
  t: number;
  opt: O;
  gl: WebGL2RenderingContext;
  boxes: Box[];
  night: number;
  /** The two colours that it was given. */
  ink: number[];
  glow: number[];
  point: Point;
  hand: { x: number; y: number; on: boolean; k: number };
  dpr: number;
  calm: boolean;
};

export type PlayScene<O> = Scene<O> & {
  words: (() => Box[]) | null;
  start: (() => { x: number; y: number } | null) | null;
  left: (() => void) | null;
  read: () => void;
  wave: (x: number, y: number) => void;
};

export type Part<O> = {
  /** The first colour is what it lies on, not what it is drawn with. */
  sheet?: boolean;
  /** Begins with its shaders, and gives them back. */
  build: () => WebGLProgram[];
  /** They are ready. False when they can't be used. */
  setup: (play: Play<O>, built: WebGLProgram[]) => boolean;
  size?: (play: Play<O>) => void;
  /** The point has fallen in, and everything begins there. */
  begin: (play: Play<O>, from: { x: number; y: number }) => void;
  /** True as long as something moves. */
  step: (play: Play<O>, dt: number) => boolean;
  press: (play: Play<O>, x: number, y: number) => void;
  /** Everything in its place at once. */
  rest: (play: Play<O>) => void;
  /** `all` means that nothing of the last picture can be kept. True when it wants one more. */
  paint: (play: Play<O>, all: boolean, pace: Pace) => boolean | void;
};

export function createPlay<O>(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: O,
  part: Part<O>,
): PlayScene<O> {
  const play: Play<O> = {
    w: 0,
    h: 0,
    t: 0,
    opt: options,
    gl,
    boxes: [],
    night: 0,
    ink: [1, 1, 1],
    glow: [1, 0.4, 0.2],
    point: { x: 0, y: 0, z: 0, on: false },
    hand: { x: 0, y: 0, on: false, k: 0 },
    dpr: 1,
    calm: false,
  };

  const pace = createPace(canvas);
  let begunWith = part.build();
  let ready = false;
  let all = true;
  let more = false;
  let raf = 0;
  let on = false;
  let dead = false;
  let begun = false;
  let fall: { v: number } | null = null;
  let speed = 0;

  const setup = () => {
    if (!part.setup(play, begunWith)) return false;
    all = true;
    ready = true;
    if (play.w) part.size?.(play);
    return true;
  };

  const paint = () => {
    if (!ready || !begun || !play.w || gl.isContextLost()) return;
    const density = pace.fit(play.w, play.h);

    if (density !== play.dpr) {
      play.dpr = density;
      all = true;
    }

    more = !!part.paint(play, all, pace);
    all = false;
  };

  const go = () => {
    if (!raf && ready && on && !dead && begun && !play.calm) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  const step = (dt: number) => {
    play.t += dt;

    if (fall) {
      fall.v += 2400 * dt;
      play.point.z = Math.max(0, play.point.z - fall.v * dt);

      if (play.point.z <= 0) {
        fall = null;
        part.begin(play, play.point);
      }

      return true;
    }

    const to = play.hand.on ? 1 : 0;
    speed += ((to - play.hand.k) * 120 - speed * 19) * dt;
    play.hand.k += speed * dt;
    const busy = part.step(play, dt);
    return busy || Math.abs(to - play.hand.k) > 0.002 || Math.abs(speed) > 0.01;
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);
    let busy = !real;
    for (let dt = Math.min(0.05, real); dt > 1e-6; dt -= 0.008) busy = step(Math.min(0.008, dt)) || busy;
    if (real) paint();
    if (busy || more) raf = requestAnimationFrame(frame);
    else pace.rest();
  };

  const still = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    fall = null;
    play.point.z = 0;
    play.hand.on = false;
    play.hand.k = 0;
    part.rest(play);
    paint();
  };

  const fresh = () => {
    all = true;
    paint();
  };

  const stop = whenBuilt(gl, begunWith, () => {
    if (!setup()) {
      canvas.parentElement?.setAttribute('data-plain', '');
      return;
    }

    if (begun && play.calm) still();
    else {
      fresh();
      go();
    }
  });

  const lost = (event: Event) => {
    event.preventDefault();
    stop();
    cancelAnimationFrame(raf);
    raf = 0;
    ready = false;
  };

  const again = () => {
    begunWith = part.build();

    if (setup()) {
      fresh();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const inside = (x: number, y: number) =>
    play.boxes.some(
      (box) => x > box.x - 14 && x < box.x + box.w + 14 && y > box.y - 14 && y < box.y + box.h + 14,
    );

  const lay = () => {
    if (ready) part.size?.(play);
  };

  const api: PlayScene<O> = {
    words: null,
    start: null,
    left: null,
    size(w, h) {
      if (!w || !h) return;
      play.w = w;
      play.h = h;
      play.boxes = api.words?.() ?? play.boxes;
      lay();

      if (begun) {
        if (play.calm) part.rest(play);
        fresh();
        go();
      }
    },

    colours() {
      const colours = look();
      play.ink = rgb(colours.ink);
      play.glow = rgb(colours.glow);
      play.night = colours.night !== !!part.sheet ? 1 : 0;
      fresh();
    },

    options(o) {
      play.opt = o;
      all = true;

      if (begun) {
        if (play.calm) still();
        else {
          paint();
          go();
        }
      }
    },

    calm(next) {
      play.calm = next;

      if (next && begun) still();
      else go();
    },

    awake(next) {
      on = next;

      if (next) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    far(next) {
      if (next) {
        cancelAnimationFrame(raf);
        raf = 0;
        pace.drop();
      } else fresh();
    },

    read() {
      play.boxes = api.words?.() ?? [];

      if (begun) {
        lay();
        if (play.calm) part.rest(play);
        fresh();
        go();
      }
    },

    begin() {
      begun = true;
      play.boxes = api.words?.() ?? [];
      lay();
      const point = api.start?.() ?? null;
      const x = point?.x ?? play.w / 2;
      let y = (point?.y ?? play.h * 0.3) + 20;
      for (let i = 0; i < 90 && inside(x, y); i++) y += 10;
      play.point = { x, y, z: Math.max(40, (y - (point?.y ?? 0)) / 0.55), on: true };
      api.left?.();

      if (play.calm) {
        still();
        return;
      }

      fall = { v: 0 };
      fresh();
      go();
    },

    move(x, y) {
      if (play.calm) return;
      play.hand.x = x;
      play.hand.y = y;

      if (!play.hand.on) {
        play.hand.on = true;
      }

      go();
    },

    leave() {
      play.hand.on = false;
      go();
    },

    press(x, y) {
      if (!inside(x, y)) api.wave(x, y);
    },

    wave(x, y) {
      if (!begun || !ready || fall || play.calm) return;
      part.press(play, x, y);
      go();
    },

    end() {
      dead = true;
      stop();
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', again);
    },
  };

  return api;
}
