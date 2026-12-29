import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, whenBuilt } from '../../foundation/shader';
import { createString } from '../../foundation/string';

/** How near things are: at 0 they are as large as they are, further back they shrink towards the middle. */
const F = 900;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uBig;
uniform vec3 uInk, uGlow;
uniform float uHalo;
vec4 put(vec2 q, float z) {
  return vec4(q.x / uSize.x * 2. - 1., 1. - q.y / uSize.y * 2., clamp((z + 300.) / 3400., 0., .98) * 2. - 1.,
    1.);
}
vec3 see(vec3 p) {
  float s = ${F}. / max(60., ${F}. + p.z);
  vec2 c = uSize * vec2(.5, .42);
  return vec3(c + (p.xy - c) * s, s);
}
`;

/* A bird: a body from the tail to the beak, always as round as it is, and two wings that beat, bend and
   fold. */
const BIRD_V = `${HEAD}
in vec3 aV;
in vec4 aA;
in vec4 aB;
in vec4 aC;
out vec4 vC;
float body(float s) {
  return s < .3 ? mix(.075, .055, s / .3) + .09 * smoothstep(.12, .3, s) : s < .82 ? .145
    + .055 * sin((s - .3) / .52 * 3.14159) : s < .92 ? mix(.145, .125, (s - .82) / .1)
    : .125 * (1. - (s - .92) / .08);
}
/* Sitting it is rounder below, with a neck, a head and a beak. */
float seated(float s) {
  return s < .34 ? .06 + .05 * smoothstep(.1, .34, s) : s < .74 ? mix(.11, .15, smoothstep(.34, .74, s))
    + .1 * sin((s - .34) / .4 * 3.14159) : s < .93 ? .135 + .03 * sin((s - .74) / .19 * 3.14159)
    : mix(.075, 0., (s - .93) / .07);
}
void main() {
  float sit = aA.w;
  vec3 f = normalize(aB.xyz);
  vec3 u = normalize(aC.xyz - f * dot(f, aC.xyz));
  vec3 r = cross(f, u);
  float glow = step(.5, abs(aC.w));
  float big = uBig * (1. + glow * .28) ;
  vec3 p;
  float s;
  float deep = aA.z + uHalo * .6;
  float cut = uHalo / max(1., big * ${F}. / max(60., ${F}. + aA.z));
  if (aV.x < .5) {
    s = aV.y;
    float tail = s < .3 ? (1. - s / .3) * .1 * aV.z : 0.;
    p = f * ((s - .52) * (1.12 + cut * 2.)) - u * sit * max(0., s - .74) * .95
      + u * sit * .1 * sin(clamp((s - .3) / .5, 0., 1.) * 3.14159) * -.6;
    vec3 way = f - u * sit * smoothstep(.72, .84, s) * .85;
    vec3 a = see(aA.xyz);
    vec3 b = see(aA.xyz + way * 6.);
    vec2 d = b.xy - a.xy;
    float l = length(d);
    vec2 n = l > .4 ? vec2(-d.y, d.x) / l : vec2(1., 0.);
    vec3 q = see(aA.xyz + p * big);
    float wide = max(mix(body(s) + abs(tail) * .4, seated(s), sit), 0.) * big * q.z + uHalo;
    vec2 e = q.xy + n * aV.z * max(wide, s > .97 ? 0. : .5);
    gl_Position = put(e, deep);
  } else {
    float side = aV.x < 1.5 ? 1. : -1.;
    float t = aV.y;
    float back = aV.z;
    float beat = aB.w;
    float angle = beat * (.35 + .75 * t) - .16 * t;
    float span = .98 * (t - .1 * t * t);
    float chord = .34 * pow(max(0., 1. - t), .62) * (1. + .25 * sin(t * 3.1));
    vec3 open = f * (.17 + .2 * sin(t * 2.5) - .42 * t * t - chord * back) + r * side * span * cos(angle)
      + u * (span * sin(angle) + .045 * (.5 - back) * (1. - t));
    vec3 shut = f * (.2 - .74 * t - .1 * back) + u * (.05 - .1 * back) * (1. - t) + r * side * .05;
    p = mix(open, shut, smoothstep(0., 1., sit))
      + (f * (1. - 2. * back) + r * side * t * cos(angle) + u * t * sin(angle)) * cut;
    vec3 q = see(aA.xyz + p * big);
    gl_Position = put(q.xy, deep);
  }
  float near = clamp((${F}. / (${F}. + aA.z) - .42) / .5, 0., 1.);
  float a = mix(.5, 1., near);
  vec3 c = mix(uInk, uGlow, glow);
  vC = vec4(c, 1.) * mix(a, 1., glow);
}
`;

const WIRE_V = `${HEAD}
in vec4 aW;
out vec4 vC;
void main() {
  gl_Position = put(aW.xy, 1800.);
  vC = vec4(uInk, 1.) * aW.z;
}
`;

const PLAIN_F = `#version 300 es
precision highp float;
in vec4 vC;
out vec4 o;
void main() {
  o = vC;
}
`;

export type FlockOptions = {
  /** Whether one of them has another colour. */
  one: boolean;
  /** Where the wires hang, from 0 to 1. */
  level: number;
  /** How many wires. With none, nobody comes down. */
  wires: number;
  /** How many birds. 1 is as it comes. */
  birds: number;
  /** How large they are. */
  size: number;
  /** How many of them sit, from 0 to 1. */
  rest: number;
};

export type Place = { x: number; y: number; r: number };

export type FlockScene = Scene<FlockOptions> & {
  /** Frightens those near a place, or all of them. */
  startle: (at?: { x: number; y: number }, wide?: number) => void;
  /** Plucks the wires. */
  pluck: (x: number, by?: number) => void;
  /** A point opens its wings and flies out of the picture. */
  send: (from: Place, gone?: () => void) => void;
  /** It comes back and becomes a point again. Asked again and again, for the place may move. */
  call: (to: () => Place, there: () => void) => void;
  /** Something they like to sit on, and what they fly around. Asked on every frame. */
  perch: (() => { x: number; y: number; w: number } | null) | null;
  around: (() => { x: number; y: number; w: number; h: number }[]) | null;
};

type Seat = { wire: number; at: number; s: number; bird: number; ledge?: boolean };

/**
 * Position, speed, up; then: beat, its place in the beat, how much it sits, state (0 flies, 1 comes down, 2
 * sits), since when, which way it looks.
 */
const COUNT = 16;

const enum B {
  X,
  Y,
  Z,
  VX,
  VY,
  VZ,
  UX,
  UY,
  UZ,
  Phase,
  Sit,
  State,
  Since,
  Face,
  Lag,
  Look,
}

const chance = (count: number) => {
  const s = Math.sin(count * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

const STEP = 1 / 60;

/**
 * The one bird, from the side: a point with everything drawn in, or with its wings out. Body, tail and two
 * wings.
 */
export function outline(r: number, open: number, beat: number) {
  const o = Math.max(0, Math.min(1, open));
  const L = r * (1 + 1.15 * o);
  const H = r * (1 - 0.32 * o);
  const k = 0.5523;
  const n = (...values: number[]) => values.map((x) => x.toFixed(2)).join(' ');
  const out: string[] = [];
  let d = `M${n(-L, 0)}C${n(-L, -H * k, -L * k, -H, 0, -H)}C${n(L * k, -H, L, -H * k, L, 0)}C${n(L, H * k, L * k, H, 0, H)}C${n(-L * k, H, -L, H * k, -L, 0)}Z`;
  if (o < 0.02) return [d];

  out.push(
    `M${n(-L * 0.55, -H * 0.55 * o)}L${n(-L * 0.6 - r * 2.7 * o, -r * 0.42 * o)}L${n(-L * 0.6 - r * 2 * o, r * 0.02)}L${n(-L * 0.6 - r * 2.7 * o, r * 0.44 * o)}L${n(-L * 0.55, H * 0.6 * o)}Z`,
  );

  d += `M${n(L * 0.82, -H * 0.42 * o)}L${n(L + r * 0.72 * o, r * 0.06)}L${n(L * 0.82, H * 0.45 * o)}Z`;

  for (const [far, w] of [
    [0.82, 0.92],
    [1, 1],
  ]) {
    const up = -beat * far;
    const s = r * 4.9 * o * w;
    const x = r * 0.62;
    const tx = x - s * 0.52 - (1 - far) * r;
    const ty = up * s;

    out.push(
      `M${n(x, -H * 0.35)}Q${n(x + s * 0.2, ty * 0.62, tx, ty)}Q${n(x - s * 0.42, ty * 0.42, x - r * 1.75 * o, H * 0.1)}Z`,
    );
  }

  return [d, ...out];
}

export function createFlock(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: FlockOptions,
): FlockScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });

  if (!gl) return null;
  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [build(gl, BIRD_V, PLAIN_F), build(gl, WIRE_V, PLAIN_F)];
  };

  type Prog = {
    p: WebGLProgram;
    at: Record<string, WebGLUniformLocation | null>;
    vao: WebGLVertexArrayObject;
    data: WebGLBuffer;
  };

  let bird: Prog;
  let line: Prog;
  let verts = 0;

  const make = (one: number, build: (p: WebGLProgram, data: WebGLBuffer) => void): Prog | null => {
    const program = built[one];
    if (!holds(gl, program)) return null;
    const at: Prog['at'] = {};

    for (const name of ['uSize', 'uBig', 'uInk', 'uGlow', 'uHalo'])
      at[name] = gl.getUniformLocation(program, name);

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const data = gl.createBuffer()!;
    build(program, data);
    gl.bindVertexArray(null);
    return { p: program, at, vao, data };
  };

  const setup = () => {
    const values: number[] = [];

    const strip = (kind: number, n: number, a: number, b: number) => {
      for (let i = 0; i < n; i++) {
        const s = i / n;
        const e = (i + 1) / n;
        values.push(kind, s, a, kind, s, b, kind, e, a, kind, e, a, kind, s, b, kind, e, b);
      }
    };

    strip(0, 20, -1, 1);
    strip(1, 6, 0, 1);
    strip(2, 6, 0, 1);
    verts = values.length / 3;

    const b = make(0, (program, data) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      const attribLocation = gl.getAttribLocation(program, 'aV');
      gl.enableVertexAttribArray(attribLocation);
      gl.vertexAttribPointer(attribLocation, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, data);

      ['aA', 'aB', 'aC'].forEach((name, i) => {
        const l = gl.getAttribLocation(program, name);
        if (l < 0) return;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16);
        gl.vertexAttribDivisor(l, 1);
      });
    });

    const l = make(1, (program, data) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      const attribLocation = gl.getAttribLocation(program, 'aW');
      gl.enableVertexAttribArray(attribLocation);
      gl.vertexAttribPointer(attribLocation, 4, gl.FLOAT, false, 0, 0);
    });

    if (!b || !l) return false;
    bird = b;
    line = l;
    gl.enable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  };

  let opt = options;
  let w = 0;
  let h = 0;
  let t = 0;
  let raf = 0;
  let spare = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let begun = false;
  let ready = false;
  let tick = 0;
  let drawn = 0;
  let alarm = 0;
  let turn = 0;
  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  let n = 0;
  let numbers = new Float32Array(0);
  let out = new Float32Array(0);
  let seatOf = new Int32Array(0);
  let seats: Seat[] = [];
  let strings: ReturnType<typeof createString>[] = [];
  let ledge: { x: number; y: number; w: number } | null = null;
  let boxes: { x: number; y: number; w: number; h: number }[] = [];
  let ledgeW = -1;
  const hand = { x: 0, y: 0, vx: 0, vy: 0, at: 0, on: false };
  const element = canvas.nextElementSibling instanceof SVGElement ? canvas.nextElementSibling : null;

  const one = {
    on: false,
    home: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 4,
    open: 0,
    age: 0,
    beat: 0,
    a: 0,
    flip: 1,
    to: null as (() => Place) | null,
    done: undefined as (() => void) | undefined,
  };

  const big = () => 17 * opt.size * Math.min(1.12, Math.max(0.86, w / 1100));
  const cx = () => w * 0.5;
  const cy = () => h * 0.42;
  const slim = () => Math.min(1, Math.max(0.55, w / 1000));

  /** The wires come from the left, close by, and go away to the right. */
  const wireS = (u: number) => 1.12 - 0.5 * u;

  const wireY = (k: number, u: number) => {
    const s = wireS(u);
    const gap = Math.min(46, h * 0.055) * slim() ** 0.5;

    return (
      h * opt.level +
      (k - (opt.wires - 1) / 2) * gap * s * 1.05 +
      (0.5 - u) * h * 0.05 +
      4 * u * (1 - u) * Math.min(64, w * 0.05) * (0.7 + 0.18 * k) * s
    );
  };

  const place = (otherSeat: Seat) => {
    if (otherSeat.ledge) {
      if (!ledge) return null;
      return { x: ledge.x + otherSeat.at * ledge.w, y: ledge.y, s: otherSeat.s };
    }

    const item = strings[otherSeat.wire];

    return {
      x: otherSeat.at * w,
      y: wireY(otherSeat.wire, otherSeat.at) + item.at(otherSeat.at),
      s: otherSeat.s,
    };
  };

  /** From the picture back into the room. */
  const room = (x: number, y: number, s: number) => ({
    x: cx() + (x - cx()) / s,
    y: cy() + (y - cy()) / s,
    z: F / s - F,
  });

  const seen = (i: number) => {
    const k = F / (F + numbers[i + B.Z]);
    return { x: cx() + (numbers[i] - cx()) * k, y: cy() + (numbers[i + 1] - cy()) * k };
  };

  const arrange = () => {
    const made: Seat[] = [];

    for (let k = 0; k < opt.wires; k++) {
      let j = 0;

      for (let x = 8; x < w - 8; j++) {
        const u = x / w;
        const s = wireS(u);
        const crowd = Math.sin(x * 0.011 + k * 2.1 + 0.6) + Math.sin(x * 0.027 + k * 4.4) * 0.7;
        const free = crowd > -0.15 || chance(k * 57 + j) > 0.9;
        if (free) made.push({ wire: k, at: u, s, bird: -1 });
        x += big() * 0.86 * s * (0.86 + 0.9 * chance(k * 31 + j * 1.3) ** 2);
      }
    }

    if (ledge) {
      const m = Math.floor(ledge.w / (big() * 1.9));

      for (let j = 0; j < m; j++)
        if (chance(j * 3.3 + 0.4) > 0.3)
          made.push({
            wire: -1,
            ledge: true,
            at: (j + 0.5 + (chance(j + 0.2) - 0.5) * 0.7) / m,
            s: 1.2,
            bird: -1,
          });
    }

    return made;
  };

  const reseat = () => {
    const old = seats;
    seats = arrange();

    for (let i = 0; i < n; i++) {
      if (seatOf[i] < 0) continue;
      const was = old[seatOf[i]];
      seatOf[i] = -1;
      let best = -1;
      let far = 1e9;

      if (was)
        seats.forEach((otherSeat, j) => {
          if (otherSeat.bird < 0 && otherSeat.wire === was.wire) {
            const d = Math.abs(otherSeat.at - was.at);

            if (d < far) {
              far = d;
              best = j;
            }
          }
        });

      if (best >= 0) {
        seats[best].bird = i;
        seatOf[i] = best;
        if (numbers[i * COUNT + B.State] === 2) stick(i);
      } else leave(i, 0.3);
    }
  };

  const count = () => (w && h ? Math.round(Math.max(150, Math.min(880, (w * h) / 1500)) * opt.birds) : 0);

  const birth = () => {
    n = count();
    numbers = new Float32Array(n * COUNT);
    out = new Float32Array(n * 12);
    seatOf = new Int32Array(n).fill(-1);

    for (let i = 0; i < n; i++) {
      const k = i * COUNT;
      numbers[k + B.UY] = -1;
      numbers[k + B.Phase] = chance(i + 0.2) * 6.283;
      numbers[k + B.Lag] = chance(i + 0.7);
      numbers[k + B.Face] = chance(i + 0.9) > 0.42 ? 1 : -1;
      numbers[k + B.Look] = numbers[k + B.Face];
    }
  };

  /** Where the flock is going: a slow knot in the sky. */
  const lead = (time: number) => {
    const a = time * 0.42;
    const m = h * Math.min(opt.wires ? opt.level : 0.9, 0.9);

    return {
      x: cx() + (Math.sin(a) * 0.31 + Math.sin(a * 2.3 + 1) * 0.09) * w * (0.8 + 0.2 * slim()),
      y: m * 0.46 + Math.sin(a * 1.7 + 0.8) * m * 0.27 + Math.cos(a * 0.9) * m * 0.07,
      z: 260 + Math.cos(a * 1.31) * 300,
    };
  };

  const stick = (i: number) => {
    const s = seats[seatOf[i]];
    const point = s && place(s);
    if (!point) return;
    const spot = room(point.x, point.y, point.s);
    const index = i * COUNT;
    const face = numbers[index + B.Look];
    numbers[index] = spot.x - face * big() * 0.06;
    numbers[index + 1] = spot.y - big() * 0.24;
    numbers[index + 2] = spot.z;
  };

  const leave = (i: number, hard = 1) => {
    const k = i * COUNT;
    if (numbers[k + B.State] === 0) return;
    const s = seats[seatOf[i]];

    if (s) {
      s.bird = -1;
      if (s.wire >= 0 && numbers[k + B.State] === 2) strings[s.wire].kick(s.at, 26 * s.s * hard);
    }

    seatOf[i] = -1;
    numbers[k + B.State] = 0;
    numbers[k + B.Since] = 0;
    const a = chance(i + t) - 0.5;
    numbers[k + 3] = numbers[k + B.Face] * (60 + 80 * chance(i * 1.7 + t)) + a * 60;
    numbers[k + 4] = -(150 + 120 * chance(i * 2.3 + t)) * (0.6 + 0.4 * hard);
    numbers[k + 5] = (chance(i * 3.1 + t) - 0.3) * 120;
  };

  const seat = (i: number) => {
    let best = -1;
    let far = 1e9;

    for (let q = 0; q < 14; q++) {
      const j = Math.floor(Math.random() * seats.length);
      const s = seats[j];
      if (!s || s.bird >= 0) continue;
      const point = place(s);
      if (!point || (hand.on && Math.hypot(point.x - hand.x, point.y - hand.y) < 130)) continue;
      const at = seen(i * COUNT);
      const friends = (seats[j - 1]?.bird >= 0 ? 0 : 60) + (s.ledge ? -160 : 0);
      const d = Math.hypot(at.x - point.x, at.y - point.y) + friends;

      if (d < far) {
        far = d;
        best = j;
      }
    }

    if (best < 0) return;
    seats[best].bird = i;
    seatOf[i] = best;
    numbers[i * COUNT + B.State] = 1;
    numbers[i * COUNT + B.Since] = 0;
  };

  const cells = new Map<number, number[]>();
  const CELL = 52;

  const step = (dt: number) => {
    t += dt;
    tick++;
    drawn = Math.min(1.3, drawn + dt / 1.5);
    alarm = Math.max(0, alarm - dt);
    const k6 = 1 - Math.exp(-dt * 6);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k6;
      glow[i] += (glowTo[i] - glow[i]) * k6;
    }

    hand.vx *= 1 - Math.min(1, dt * 6);
    hand.vy *= 1 - Math.min(1, dt * 6);

    /* Who sits, and who takes a turn in the air. */
    if (seats.length && t > 4.2 && alarm <= 0) {
      turn -= dt;

      if (turn <= 0) {
        let sitting = 0;
        for (let i = 0; i < n; i++) if (numbers[i * COUNT + B.State]) sitting++;
        const want = Math.min(seats.length * 0.86, n * opt.rest);

        if (sitting < want) {
          let tries = 0;

          while (tries++ < 20) {
            const i = Math.floor(Math.random() * n);

            if (!numbers[i * COUNT + B.State] && numbers[i * COUNT + B.Since] > 2.5) {
              seat(i);
              break;
            }
          }

          turn = 0.012 + 0.05 * Math.min(1, sitting / want) ** 3;
        } else {
          const i = Math.floor(Math.random() * n);
          if (numbers[i * COUNT + B.State] === 2 && numbers[i * COUNT + B.Since] > 4) leave(i, 0.6);
          turn = 0.5 + Math.random() * 0.9;
        }
      }
    }

    cells.clear();

    for (let i = 0; i < n; i++) {
      const index = i * COUNT;
      if (numbers[index + B.State] === 2) continue;
      const c = Math.floor(numbers[index] / CELL) * 4099 + Math.floor(numbers[index + 1] / CELL);
      const values = cells.get(c);

      if (values) values.push(i);
      else cells.set(c, [i]);
    }

    const S = 210;
    const pace = Math.min(1.1, Math.max(0.72, w / 1000));

    for (let i = 0; i < n; i++) {
      const index = i * COUNT;
      const state = numbers[index + B.State];
      numbers[index + B.Since] += dt;
      const sitTo = state === 2 ? 1 : 0;
      numbers[index + B.Sit] += (sitTo - numbers[index + B.Sit]) * Math.min(1, dt * (sitTo ? 13 : 17));

      if (state === 2) {
        stick(i);
        if (Math.random() < dt * 0.07) numbers[index + B.Face] *= -1;
        numbers[index + B.Look] += (numbers[index + B.Face] - numbers[index + B.Look]) * Math.min(1, dt * 14);

        if (hand.on) {
          const s = seats[seatOf[i]];
          const point = s && place(s);

          if (point && Math.hypot(point.x - hand.x, point.y - hand.y) < 64) {
            startle({ x: hand.x, y: hand.y }, 92);
          }
        }

        continue;
      }

      let push = 0;
      let ax = 0;
      let ay = 0;
      let az = 0;
      const x = numbers[index];
      const y = numbers[index + 1];
      const z = numbers[index + 2];
      let vx = numbers[index + 3];
      let vy = numbers[index + 4];
      let vz = numbers[index + 5];

      if (state === 1) {
        const s = seats[seatOf[i]];
        const point = s && place(s);

        if (!point || numbers[index + B.Since] > 9) {
          leave(i);
          continue;
        }

        const spot = room(point.x, point.y, point.s);
        const dx = spot.x - x;
        const dy = spot.y - big() * 0.24 - y;
        const dz = spot.z - z;
        const d = Math.hypot(dx, dy, dz);
        const go = Math.min(S * 1.05, 26 + d * 2.3);
        const lift = Math.min(46, d * 0.22);
        ax = ((dx / (d || 1)) * go - vx) * 5.2;
        ay = (((dy - lift) / (d || 1)) * go - vy) * 5.2;
        az = ((dz / (d || 1)) * go - vz) * 5.2;

        if (d < 7) {
          numbers[index + B.State] = 2;
          numbers[index + B.Since] = 0;
          numbers[index + B.Face] = vx < 0 ? -1 : 1;
          numbers[index + B.Look] = numbers[index + B.Face];
          if (s.wire >= 0) strings[s.wire].kick(s.at, 30 * s.s);
          stick(i);
          continue;
        }
      } else {
        const point = lead(t - numbers[index + B.Lag] * 2.1);
        const o = numbers[index + B.Phase] * 5;
        const gx = point.x + Math.sin(o) * w * 0.1;
        const gy = point.y + Math.cos(o * 1.7) * h * 0.075;
        const gz = point.z + Math.sin(o * 2.3) * 200;
        const dx = gx - x;
        const dy = gy - y;
        const dz = gz - z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const pull = Math.min(1, d / 260) * 250;
        ax += (dx / d) * pull;
        ay += (dy / d) * pull;
        az += (dz / d) * pull * (z > 700 ? 3 : 1);

        /* Its neighbours: not too near, the same way, and together. */
        let m = 0;

        let mx = 0;
        let my = 0;
        let mz = 0;
        let hx = 0;
        let hy = 0;
        let hz = 0;
        const cxx = Math.floor(x / CELL);
        const cyy = Math.floor(y / CELL);

        if ((i + tick) & 1) {
          for (let q = -1; q <= 1 && m < 14; q++)
            for (let r = -1; r <= 1 && m < 14; r++) {
              const values = cells.get((cxx + q) * 4099 + cyy + r);
              if (!values) continue;

              for (let e = (i * 7) % 3; e < values.length && m < 14; e += values.length > 18 ? 3 : 1) {
                const j = values[e];
                if (j === i) continue;
                const position = j * COUNT;
                const qx = numbers[position] - x;
                const qy = numbers[position + 1] - y;
                const qz = numbers[position + 2] - z;
                const d2 = qx * qx + qy * qy + qz * qz;
                if (d2 > 3400) continue;
                m++;
                const distance = Math.sqrt(d2) + 0.1;

                if (distance < 34) {
                  const f = ((34 - distance) / distance) * 44;
                  ax -= qx * f;
                  ay -= qy * f;
                  az -= qz * f;
                }

                mx += numbers[position + 3];
                my += numbers[position + 4];
                mz += numbers[position + 5];
                hx += qx;
                hy += qy;
                hz += qz;
              }
            }

          if (m) {
            ax += (mx / m - vx) * 4.4 + (hx / m) * 1.6;
            ay += (my / m - vy) * 4.4 + (hy / m) * 1.6;
            az += (mz / m - vz) * 4.4 + (hz / m) * 1.6;
          }
        }

        const spot = seen(index);

        if (hand.on) {
          const ex = spot.x - hand.x;
          const ey = spot.y - hand.y;
          const distance = Math.hypot(ex, ey) || 1;
          const reach = 120 + Math.min(90, Math.hypot(hand.vx, hand.vy) * 0.08);

          if (distance < reach) {
            const f = (1 - distance / reach) ** 1.3 * 2600;
            ax += (ex / distance) * f;
            ay += (ey / distance) * f;
            az += f * 0.35 * (chance(i) - 0.4);
          }
        }

        const kz = F / (F + z);

        for (const box of boxes) {
          const ex = (spot.x + vx * kz * 0.22 - box.x - box.w / 2) / (box.w / 2 + 44);
          const ey = (spot.y + vy * kz * 0.22 - box.y - box.h / 2) / (box.h / 2 + 36);
          const e = ex ** 4 + ey ** 4;

          if (e < 1.6) {
            const f = (1.6 - e) * 2600;
            push = Math.max(push, f);
            const is8 = Math.abs(ex) > Math.abs(ey) * 0.8;

            if (is8) ax += Math.sign(ex) * f;
            else ay += Math.sign(ey) * f;
            if (!is8) ax += Math.sign(vx || 1) * f * 0.2;
          }
        }

        const floor = opt.wires ? h * (opt.level - 0.09) : h * 0.94;
        if (spot.y > floor) ay -= (spot.y - floor) * 14 + 120;
        if (spot.y < 26) ay += (26 - spot.y) * 12;
        if (spot.x < 30) ax += (30 - spot.x) * 7;
        if (spot.x > w - 30) ax -= (spot.x - w + 30) * 7;
      }

      const am = Math.hypot(ax, ay, az);
      const lim = (state === 1 ? 1900 : 1500) + Math.min(2600, push);

      if (am > lim) {
        ax *= lim / am;
        ay *= lim / am;
        az *= lim / am;
      }

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;

      if (state === 0) {
        const distance = Math.hypot(vx, vy, vz) || 1;
        const hurry = (alarm > 0 ? 1.35 : 1) * pace;
        const to = Math.max(S * 0.62 * hurry, Math.min(z > 700 ? 1400 : S * 1.5 * hurry, distance));
        const f = 1 + (to / distance - 1) * Math.min(1, dt * 7);
        vx *= f;
        vy *= f;
        vz *= f;
      }

      numbers[index + 3] = vx;
      numbers[index + 4] = vy;
      numbers[index + 5] = vz;
      numbers[index] = x + vx * dt;
      numbers[index + 1] = y + vy * dt;
      numbers[index + 2] = Math.max(-260, z + vz * dt);
      const e = Math.min(1, dt * 7);
      numbers[index + B.UX] += (ax * 0.0011 - numbers[index + B.UX]) * e;
      numbers[index + B.UY] += (-1 + Math.max(-0.4, Math.min(0.4, ay * 0.0006)) - numbers[index + B.UY]) * e;
      numbers[index + B.UZ] += (az * 0.0011 - numbers[index + B.UZ]) * e;
      const climb = Math.max(0, Math.min(1, -vy / 160));
      numbers[index + B.Phase] += dt * (38 + 14 * climb + (state === 1 ? 14 : 0));
    }

    for (const item of strings) item.run(dt);
    if (one.on) fly(dt);
  };

  const startle = (at?: { x: number; y: number }, wide = 260) => {
    alarm = Math.max(alarm, at ? 1.2 : 3);

    for (let i = 0; i < n; i++) {
      const k = i * COUNT;
      if (!numbers[k + B.State]) continue;
      if (at) {
        const point = seen(k);
        const d = Math.hypot(point.x - at.x, point.y - at.y);
        if (d > wide * (0.7 + 0.6 * chance(i * 1.9))) continue;
        leave(i);
        numbers[k + 3] += ((point.x - at.x) / (d || 1)) * 150;
      } else leave(i);
    }
  };

  /** The one bird that is a point. */
  const fly = (dt: number) => {
    one.age += dt;
    let gx: number;
    let gy: number;
    let kk: number;
    let dd: number;
    let opened = 1;

    if (one.home) {
      const otherPlace = one.to!();
      const d = Math.hypot(otherPlace.x - one.x, otherPlace.y - one.y);
      const near = Math.max(0, 1 - d / 300);
      gx = otherPlace.x;
      gy = otherPlace.y - Math.min(70, d * 0.28);
      kk = 7 + 70 * near ** 3;
      dd = 3.4 + 15 * near ** 2;
      opened = Math.min(1, d / 40);
      const full = Math.max(otherPlace.r, 5.4 * opt.size);
      one.r += (otherPlace.r + (full - otherPlace.r) * Math.min(1, d / 90) - one.r) * Math.min(1, dt * 14);

      if ((d < 1.2 && Math.hypot(one.vx, one.vy) < 26) || one.age > 6) {
        one.on = false;
        const callback = one.done;
        one.done = undefined;
        callback?.();
        show();
        return;
      }
    } else {
      one.r += (Math.max(one.r, 5.4 * opt.size) - one.r) * Math.min(1, dt * 5);
      const a = one.age;
      opened = Math.min(1, Math.max(0, (a - 0.06) / 0.26));

      if (a < 0.2) {
        gx = one.x;
        gy = one.y + 5;
        kk = 40;
        dd = 12;
      } else {
        const q = Math.min(1, (a - 0.2) / 1.1);
        gx = one.x + 220 - 480 * Math.sin(q * 3.1416) * 0.5 + 700 * q * q;
        gy = one.y - 260 - 200 * q;
        kk = 3.4;
        dd = 2.2;
      }

      if (one.y < -50 || one.x > w + 60 || one.x < -60 || a > 7) {
        one.on = false;
        const callback = one.done;
        one.done = undefined;
        callback?.();
        show();
        return;
      }
    }

    one.vx += ((gx - one.x) * kk - one.vx * dd) * dt;
    one.vy += ((gy - one.y) * kk - one.vy * dd) * dt;
    one.x += one.vx * dt;
    one.y += one.vy * dt;
    one.open += (opened - one.open) * Math.min(1, dt * 16);
    one.beat += dt * (30 + Math.max(0, -one.vy) * 0.03);
    const distance = Math.hypot(one.vx, one.vy);
    if (Math.abs(one.vx) > 14) one.flip = one.vx < 0 ? -1 : 1;
    const aim = distance > 20 ? Math.atan2(one.vy, Math.abs(one.vx) + 30) * 0.8 * one.open : 0;
    one.a += (aim - one.a) * Math.min(1, dt * 11);
  };

  const show = () => {
    if (!element) return;
    element.style.display = one.on ? '' : 'none';
    if (!one.on) return;
    element.style.transform = `translate(${one.x.toFixed(1)}px, ${one.y.toFixed(1)}px) scale(${one.flip}, 1) rotate(${one.a.toFixed(3)}rad)`;
    const parts = outline(one.r, one.open, 0.35 + 0.75 * Math.sin(one.beat));
    [...element.children].forEach((target, i) => target.setAttribute('d', parts[i] ?? 'M0 0'));
  };

  const paint = () => {
    show();
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    gl.viewport(0, 0, W, T);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    for (const q of [line, bird]) {
      gl.useProgram(q.p);
      gl.uniform2f(q.at.uSize, w, h);
      gl.uniform1f(q.at.uBig, big());
      gl.uniform3fv(q.at.uInk, ink);
      gl.uniform3fv(q.at.uGlow, glow);
      gl.uniform1f(q.at.uHalo, 0);
    }

    if (opt.wires) {
      gl.useProgram(line.p);
      gl.bindVertexArray(line.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, line.data);
      const M = 90;
      const values = new Float32Array((M + 1) * 8);
      const e = 1 - (1 - Math.min(1, drawn)) ** 3;

      for (let index = 0; index < opt.wires; index++) {
        const reach = Math.max(0.0001, Math.min(1, e * 1.25 - index * 0.06));

        for (let i = 0; i <= M; i++) {
          const u = 0.62 + (i / M - 0.62) * reach;
          const s = wireS(u);
          const y = wireY(index, u) + strings[index].at(u);
          const thick = Math.max(1.05 / f, 0.74 * s);
          values.set([u * w, y - thick, 0.86, 0, u * w, y + thick, 0.86, 0], i * 8);
        }

        gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (M + 1) * 2);
      }
    }

    for (let i = 0; i < n; i++) {
      const index = i * COUNT;
      const j = i * 12;
      const sit = numbers[index + B.Sit];
      const distance = Math.hypot(numbers[index + 3], numbers[index + 4], numbers[index + 5]) || 1;
      const ph = numbers[index + B.Phase] % 6.28318;

      const eager =
        numbers[index + B.State] === 1
          ? 1
          : 0.35 + 0.65 * Math.min(1, Math.max(0, 0.5 + Math.sin(t * 1.4 + i * 2.4) * 1.1));

      const face = numbers[index + B.Look];
      const q = 1 - sit;
      const ahead = numbers[index + B.State] === 2 ? 0 : spare;
      out[j] = numbers[index] + numbers[index + 3] * ahead;
      out[j + 1] = numbers[index + 1] + numbers[index + 4] * ahead;
      out[j + 2] = numbers[index + 2] + numbers[index + 5] * ahead;
      out[j + 3] = sit;
      out[j + 4] = (numbers[index + 3] / distance) * q + face * 0.72 * sit + 0.0001;
      out[j + 5] = (numbers[index + 4] / distance) * q - 0.78 * sit;
      out[j + 6] = (numbers[index + 5] / distance) * q + (1 - Math.abs(face)) * sit;
      out[j + 7] = 0.22 + Math.sin(ph) * eager * 0.95;
      out[j + 8] = numbers[index + B.UX] * q + face * -0.72 * sit;
      out[j + 9] = numbers[index + B.UY] * q - 0.7 * sit;
      out[j + 10] = numbers[index + B.UZ] * q;
      out[j + 11] = i === 0 && !away && opt.one ? 1 : 0;
    }

    gl.useProgram(bird.p);
    gl.bindVertexArray(bird.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, bird.data);
    gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);

    /* Whoever is behind stops before the one in front, as in an engraving. */
    gl.uniform1f(bird.at.uHalo, 1.35);

    gl.colorMask(false, false, false, false);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, n);
    gl.colorMask(true, true, true, true);
    gl.uniform1f(bird.at.uHalo, 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, n);
    gl.bindVertexArray(null);
  };

  /** While the one bird is somewhere else, there is no second one in the flock. */
  let away = false;

  const ask = () => {
    const box = api.perch?.() ?? null;
    ledge = box;
    const width = box ? Math.round(box.w) : -1;

    if (width !== ledgeW) {
      ledgeW = width;
      reseat();
    }

    boxes = api.around?.() ?? [];
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);

    if (!real) {
      raf = requestAnimationFrame(frame);
      return;
    }

    spare = Math.min(0.05, spare + real);
    ask();
    for (; spare >= STEP * 0.98; spare -= STEP) step(STEP);
    if (spare < 0) spare = 0;
    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && ready && on && !calm && !dead && begun) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  /** Everybody is somewhere already. */
  const rest = () => {
    drawn = 1.3;
    ink = [...inkTo];
    glow = [...glowTo];
    ask();

    if (one.on) {
      one.on = false;
      const callback = one.done;
      one.done = undefined;
      callback?.();
    }

    if (n && t < 1) {
      t = 9;
      let index = 0;
      const free = seats.map((_, j) => j).sort((x, y) => chance(x) - chance(y));
      const want = Math.min(seats.length * 0.8, n * opt.rest);

      for (let i = 0; i < n; i++) {
        const position = i * COUNT;

        if (index < want) {
          seats[free[index]].bird = i;
          seatOf[i] = free[index++];
          numbers[position + B.State] = 2;
          numbers[position + B.Sit] = 1;
          stick(i);
        } else {
          const point = lead(t - numbers[position + B.Lag] * 2.1);
          const spot = lead(t - numbers[position + B.Lag] * 2.1 + 0.1);
          numbers[position] = point.x + (chance(i * 5) - 0.5) * 90;
          numbers[position + 1] = point.y + (chance(i * 6) - 0.5) * 70;
          numbers[position + 2] = point.z + (chance(i * 7) - 0.5) * 160;
          numbers[position + 3] = (spot.x - point.x) * 10;
          numbers[position + 4] = (spot.y - point.y) * 10;
          numbers[position + 5] = (spot.z - point.z) * 10;
        }
      }

      for (let i = 0; i < 40; i++) step(STEP);
    }

    for (const item of strings) item.rest();
    paint();
  };

  start();

  const stop = whenBuilt(gl, built, () => {
    if (!setup()) {
      canvas.parentElement?.setAttribute('data-plain', '');
      return;
    }

    ready = true;
    paint();
    go();
  });

  const lost = (event: Event) => {
    event.preventDefault();
    stop();
    cancelAnimationFrame(raf);
    raf = 0;
    ready = false;
  };

  const again = () => {
    start();

    if (setup()) {
      ready = true;
      paint();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: FlockScene = {
    perch: null,
    around: null,
    startle(at, wide) {
      if (calm || !begun) return;
      startle(at, wide);
      go();
    },

    pluck(x, by = 60) {
      if (calm || !begun) return;
      strings.forEach((item, index) => item.kick(Math.max(0, Math.min(1, x / w)), by * (1 - index * 0.12)));
    },

    size(a, c) {
      if (a === w && c === h) return;
      w = a;
      h = c;

      if (!strings.length)
        strings = Array.from({ length: opt.wires }, () => createString(60, { speed: 190, damp: 3.4 }));

      ask();

      if (count() !== n && (!n || Math.abs(count() - n) > n * 0.12)) {
        birth();
        seats = arrange();
        if (begun && !calm) scatter();
        if (calm) t = 0;
      } else reseat();

      if (calm && begun) rest();
      else paint();
    },

    begin() {
      begun = true;

      if (calm) {
        t = 0;
        rest();
        return;
      }

      t = 0;
      drawn = 0;
      scatter();
      paint();
      go();
    },

    send(from, gone) {
      away = true;

      if (calm || !on || !begun || !element) {
        gone?.();
        return;
      }

      Object.assign(one, {
        on: true,
        home: false,
        x: from.x,
        y: from.y,
        r: from.r,
        vx: 0,
        vy: 0,
        open: 0,
        age: 0,
        a: 0,
        flip: 1,
        to: null,
        done: gone,
      });

      startle({ x: from.x, y: from.y }, w * 0.3);
      go();
    },

    call(to, there) {
      const end = () => {
        there();
      };

      if (calm || !on || !begun || !element) {
        end();
        return;
      }

      const otherPlace = to();

      if (!one.on)
        Object.assign(one, {
          x: Math.min(w + 40, otherPlace.x + w * 0.5),
          y: Math.min(-30, otherPlace.y - h * 0.5),
          vx: -260,
          vy: 120,
          open: 1,
          r: 5.4 * opt.size,
        });

      Object.assign(one, { on: true, home: true, age: 0, to, done: end });
      go();
    },

    colours() {
      const otherLook = look();

      rgb(otherLook.ink).forEach((c, i) => {
        inkTo[i] = c;
      });

      rgb(otherLook.glow).forEach((c, i) => {
        glowTo[i] = c;
      });

      if (!begun || calm) {
        ink = [...inkTo];
        glow = [...glowTo];
        paint();
      }
    },

    options(flockOptions) {
      opt = flockOptions;
      if (!w) return;

      strings = Array.from(
        { length: flockOptions.wires },
        (_, index) => strings[index] ?? createString(60, { speed: 190, damp: 3.4 }),
      );

      if (Math.abs(count() - n) > n * 0.05) {
        birth();
        seats = arrange();
        if (begun) scatter();
      } else reseat();

      if (calm && begun) {
        t = 0;
        rest();
      } else paint();
    },

    calm(next) {
      calm = next;

      if (next) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (begun) rest();
      } else go();
    },

    far(next) {
      if (next) pace.drop();
      else paint();
    },

    awake(next) {
      on = next;

      if (next) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    move(x, y, ms) {
      const dt = Math.max(8, ms - hand.at) / 1000;

      if (hand.on && dt < 0.3) {
        hand.vx = hand.vx * 0.5 + ((x - hand.x) / dt) * 0.5;
        hand.vy = hand.vy * 0.5 + ((y - hand.y) / dt) * 0.5;

        if (begun && !calm)
          strings.forEach((item, index) => {
            const u = x / w;
            const at = wireY(index, u);
            if ((hand.y - at) * (y - at) < 0) item.kick(u, Math.max(-170, Math.min(170, hand.vy * 0.22)));
          });
      }

      hand.x = x;
      hand.y = y;
      hand.at = ms;
      hand.on = true;
    },

    leave() {
      hand.on = false;
      hand.vx = hand.vy = 0;
    },

    press(x, y) {
      if (calm || !begun) return;
      startle({ x, y }, 230);

      for (let i = 0; i < n; i++) {
        const k = i * COUNT;
        if (numbers[k + B.State]) continue;
        const point = seen(k);
        const d = Math.hypot(point.x - x, point.y - y);

        if (d < 260) {
          const f = (1 - d / 260) * 330;
          numbers[k + 3] += ((point.x - x) / (d || 1)) * f;
          numbers[k + 4] += ((point.y - y) / (d || 1)) * f;
        }
      }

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

  /** They come out of one point, far away. */
  const scatter = () => {
    t = 0;
    for (const otherSeat of seats) otherSeat.bird = -1;
    seatOf.fill(-1);

    for (let i = 0; i < n; i++) {
      const index = i * COUNT;
      const a = numbers[index + B.Lag];
      numbers[index + B.State] = 0;
      numbers[index + B.Sit] = 0;
      numbers[index + B.Since] = 0;
      const point = room(w * 0.64, h * opt.level * 0.5, 0.2);
      const back = a * 1700;
      numbers[index] = point.x + (chance(i) - 0.5) * 60;
      numbers[index + 1] = point.y + (chance(i + 0.1) - 0.5) * 60;
      numbers[index + 2] = 1500 + back;
      numbers[index + 3] = -40;
      numbers[index + 4] = 0;
      numbers[index + 5] = -1200;
    }
  };

  return api;
}
