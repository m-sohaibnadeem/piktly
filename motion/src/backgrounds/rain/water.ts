import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, whenBuilt } from '../../foundation/shader';

/** Rain on still water. Every drop falls to a place of its own, and where it lands a ring goes out. */
const PLANE = `
uniform vec2 uSize;
uniform vec3 uView;
/* where the water begins, how deep it is on the screen, and how far away that is */
const float V0 = .2;
float nearOf(float y) {
  return V0 + (1. - V0) * (y - uView.x) / uView.y;
}
vec2 world(vec2 p) {
  float v = max(nearOf(p.y), .02);
  return vec2((p.x - uSize.x * .5) / v, uView.z / v);
}
`;

const RING_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aRing;
in float aWarm;
out vec2 vP;
flat out vec4 vRing;
flat out float vWarm;
${PLANE}
void main() {
  float R = 92. * aRing.z + 70. * aRing.w + 20.;
  float z = aRing.y;
  float zn = max(z - R, uView.z * .8);
  float zf = z + R;
  float vn = uView.z / zn;
  float vf = uView.z / zf;
  float v = mix(vf, vn, aAt.y * .5 + .5);
  float x = uSize.x * .5 + (aRing.x + aAt.x * R) * (aAt.y > 0. ? vn : vf);
  float w = R * vn;
  x = uSize.x * .5 + aRing.x * v + aAt.x * w;
  float y = uView.x + (v - V0) / (1. - V0) * uView.y;
  vP = vec2(x, y);
  vRing = aRing;
  vWarm = aWarm;
  gl_Position = vec4(vP / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const RING_F = `#version 300 es
precision highp float;
in vec2 vP;
flat in vec4 vRing;
flat in float vWarm;
out vec4 o;
${PLANE}
void main() {
  vec2 d = world(vP) - vRing.xy;
  float r = length(d) + .001;
  float t = vRing.z;
  float big = vRing.w;
  float len = 26. + 20. * big;
  float u = r - 92. * t;
  float wide = len * (.6 + t * .8);
  float e = exp(-pow(u / (u > 0. ? len * .5 : wide), 2.));
  float k = 6.2832 / len;
  float a = big * e * exp(-t / (.3 + 1.05 * big)) * smoothstep(0., .08, t) / (1. + r * .006);
  float s = cos(k * u);
  float h = a * s;
  float dr = -a * k * sin(k * u) * len * .16;
  o = vec4(h, dr * d.x / r, dr * d.y / r, vWarm * a * 2.2);
}
`;

const LINE_V = `#version 300 es
precision highp float;
in vec2 aAt;
out vec2 vP;
uniform vec2 uSize;
void main() {
  vP = (aAt * .5 + .5) * uSize;
  gl_Position = vec4(aAt.x, -aAt.y, 0., 1.);
}
`;

const LINE_F = `#version 300 es
precision highp float;
in vec2 vP;
uniform sampler2D uRings;
uniform vec3 uInk, uGlow;
uniform float uDpr, uT;
uniform vec4 uGrow;
uniform vec4 uShade;
out vec4 o;
${PLANE}
float hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  float a = i.x + i.y * 57.;
  return mix(mix(hash(a), hash(a + 1.), f.x), mix(hash(a + 57.), hash(a + 58.), f.x), f.y);
}
void main() {
  float y = vP.y;
  if (y < uView.x - 1.) discard;
  float v = clamp(nearOf(y), V0, 1.2);
  vec4 q = texture(uRings, vec2(vP.x / uSize.x, 1. - y / uSize.y));
  vec2 g = world(vP);
  float K = uView.y / (1. - V0);
  float busy = clamp(length(q.yz) * 3. + abs(q.x) * 2., 0., 1.);
  /* Water that lies still: a few strokes, closer together the farther away they are. */
  const float A = 1.6;
  const float B = 15.;
  float sway = noise(vec2(g.x * .0022 + uT * .05, g.y * .004 - uT * .09)) * 5. * v + clamp(q.x, -1., 1.) * 4.
    * v * v;
  float n = K / B * log(A + B * clamp(nearOf(y + sway), .1, 1.3));
  float gap = A + B * v;
  float d = abs(fract(n) - .5) / (length(vec2(dFdx(n), dFdy(n))) + 1e-5) / uDpr;
  d = min(d, gap);
  float id = floor(n);
  float glint = noise(vec2(g.x * mix(.0016, .0042, v) + hash(id) * 40. + uT * .11, id * .73 + uT * .05));
  float still = mix(.55, 1.15, v)
    * smoothstep(.5, .74, glint + .16 * (1. - smoothstep(.0, .5, (y - uView.x) / uView.y))) * (1. - busy);
  float a = clamp((still * .5 - d) * uDpr + .5, 0., 1.) * min(1., still * uDpr * 1.4);
  /* Where it moves: the lines of equal height, thicker on the side that is turned to you. */
  float slope = length(vec2(dFdx(q.x), dFdy(q.x))) * uDpr + 1e-5;
  float turn = q.z / (length(q.yz) + 1e-4);
  float strong = smoothstep(.11, .42, length(vec2(q.x, length(q.yz) * .8)));
  float e = abs(q.x - .09) / slope;
  float wide = mix(.7, 2., v) * strong * (.62 + .55 * turn) * smoothstep(.0, .02, slope);
  float ringed = clamp((wide * .5 - e) * uDpr + .5, 0., 1.) * min(1., wide * uDpr * 1.3);
  float own = ringed / (ringed + a + 1e-4);
  a = max(a, ringed);
  a *= smoothstep(0., .3, uGrow.w - length((g - uGrow.xy) * vec2(1., .6)) / uGrow.z)
    * smoothstep(-.5, 5., y - uView.x);
  if (uShade.z > 1.) {
    vec2 s = (vP - uShade.xy) / uShade.zw;
    if (s.y < 0. && dot(s, s) < 1.) a = 0.;
  }
  vec3 c = mix(uInk, uGlow, smoothstep(.03, .2, abs(q.w)) * own);
  o = vec4(c * a, a);
}
`;

const FALL_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aRing;
in vec2 aWarm;
uniform vec2 uSize;
uniform float uDpr;
out float vD;
out float vW;
out float vT;
out float vWarm;
void main() {
  vec2 a = aRing.xy;
  vec2 b = aRing.zw;
  vec2 d = normalize(b - a + vec2(0., .001));
  float w = aWarm.x * .5 + 1. / uDpr;
  vec2 p = mix(a - d * w, b + d * w, aAt.y * .5 + .5) + vec2(-d.y, d.x) * aAt.x * w;
  vD = aAt.x * w;
  vW = aWarm.x;
  vT = aAt.y * .5 + .5;
  vWarm = aWarm.y;
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const FALL_F = `#version 300 es
precision highp float;
in float vD;
in float vW;
in float vT;
in float vWarm;
uniform vec3 uInk, uGlow;
uniform float uDpr;
out vec4 o;
void main() {
  float w = vW * mix(.25, 1., vT);
  float a = clamp((w * .5 - abs(vD)) * uDpr + .5, 0., 1.) * min(1., w * uDpr);
  o = vec4(mix(uInk, uGlow, vWarm) * a, a);
}
`;

export type RainOptions = {
  /** Where the water begins, from 0 to 1. */
  level: number;
  /** How hard it rains. 1 is as it comes, 0 is dry. */
  amount: number;
  /** How far the drops lean. */
  wind: number;
  /** Whether a drop of another colour falls now and then. */
  one: boolean;
  /** Whether an umbrella opens over the hand. */
  umbrella: boolean;
};

export type Box = { x: number; y: number; w: number; h: number };
export type Place = { x: number; y: number; r: number };

export type RainScene = Scene<RainOptions> & {
  /** What it lands on, and the words it is not drawn over. */
  roofs: (() => Box[]) | null;
  words: (() => Box[]) | null;
  ring: (x: number, y: number | undefined, by: number, warm: boolean) => void;
  drop: (from: Place, there?: () => void) => void;
  rise: (to: () => Place, there: () => void) => void;
};

type Fall = {
  x: number;
  y: number;
  ly: number;
  v: number;
  s: number;
  size: number;
  warm: number;
  roof: number;
};

type Bit = { x: number; y: number; vx: number; vy: number; end: number; w: number; warm: number };
type Ring = { x: number; z: number; age: number; size: number; warm: number };
const V0 = 0.2;
const LIFE = 3.4;
const MOST = 420;
const RADIUS = 60;
const TALL = 46;
const STICK = 64;
const G = 1500;
const round = (count: number) => +count.toFixed(1);

const chance = (count: number) => {
  const s = Math.sin(count * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * The umbrella, open from 0 to 1: the canopy with its ribs, and the stick with its handle. 0,0 is the middle
 * of the lower edge.
 */
export const umbrella = (o: number) => {
  const r = RADIUS * (0.1 + 0.9 * o);
  const h = TALL + 10 * (1 - o);
  const e = 9 * o;
  const values = [-1, -0.52, 0, 0.52, 1].map((k) => k * r);
  let d = `M${round(-r)} 0C${round(-r * 0.94)} ${round(-h * 0.66)} ${round(-r * 0.5)} ${-h} 0 ${-h}C${round(r * 0.5)} ${-h} ${round(r * 0.94)} ${round(-h * 0.66)} ${round(r)} 0`;

  for (let i = 4; i > 0; i--)
    d += `Q${round((values[i] + values[i - 1]) / 2)} ${round(-e)} ${round(values[i - 1])} 0`;

  return `${d}M0 ${-h}Q${round(-r * 0.5)} ${round(-h * 0.72)} ${round(values[1])} 0M0 ${-h}Q${round(r * 0.5)} ${round(-h * 0.72)} ${round(values[3])} 0M0 ${-h - 7}V${STICK - 9}q0 8 -7 8t-7 -7`;
};

export function createRain(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: RainOptions,
): RainScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });

  if (!gl || !(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float')))
    return null;

  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [build(gl, RING_V, RING_F), build(gl, LINE_V, LINE_F), build(gl, FALL_V, FALL_F)];
  };

  type Prog = {
    p: WebGLProgram;
    at: Record<string, WebGLUniformLocation | null>;
    vao: WebGLVertexArrayObject;
    data: WebGLBuffer;
  };

  let ringP: Prog;
  let lineP: Prog;
  let fallP: Prog;
  let tex: WebGLTexture;
  let frameB: WebGLFramebuffer;
  let tw = 0;
  let th = 0;

  const make = (one: number, warm: number): Prog | null => {
    const program = built[one];
    if (!holds(gl, program)) return null;
    const at: Prog['at'] = {};

    for (const key of ['uSize', 'uView', 'uRings', 'uInk', 'uGlow', 'uDpr', 'uT', 'uGrow', 'uShade'])
      at[key] = gl.getUniformLocation(program, key);

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const attribLocation = gl.getAttribLocation(program, 'aAt');
    gl.enableVertexAttribArray(attribLocation);
    gl.vertexAttribPointer(attribLocation, 2, gl.FLOAT, false, 0, 0);
    const data = gl.createBuffer()!;

    if (warm) {
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      const st = 16 + warm * 4;
      const r = gl.getAttribLocation(program, 'aRing');
      gl.enableVertexAttribArray(r);
      gl.vertexAttribPointer(r, 4, gl.FLOAT, false, st, 0);
      gl.vertexAttribDivisor(r, 1);
      const q = gl.getAttribLocation(program, 'aWarm');
      gl.enableVertexAttribArray(q);
      gl.vertexAttribPointer(q, warm, gl.FLOAT, false, st, 16);
      gl.vertexAttribDivisor(q, 1);
    }

    gl.bindVertexArray(null);
    return { p: program, at, vao, data };
  };

  const setup = () => {
    const a = make(0, 1);
    const b = make(1, 0);
    const c = make(2, 2);
    if (!a || !b || !c) return false;
    ringP = a;
    lineP = b;
    fallP = c;
    tex = gl.createTexture()!;
    frameB = gl.createFramebuffer()!;
    tw = th = 0;
    gl.enable(gl.BLEND);
    return true;
  };

  let opt = options;
  let w = 0;
  let h = 0;
  let t = 0;
  let raf = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let begun = false;
  let ready = false;
  let due = 0;
  let oneAt = 4;
  let grow = 0;
  const seed = { x: 0, z: 400 };
  const level = { x: options.level, v: 0 };
  let amount = 0;
  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  let falls: Fall[] = [];
  let bits: Bit[] = [];
  let rings: Ring[] = [];
  let later: { at: number; f: () => void }[] = [];
  let roofs: Box[] = [];
  let words: Box[] = [];
  const hand = { x: 0, y: 0, on: false, till: 0 };
  const spot = { x: 0, y: 0, vx: 0, vy: 0, o: 0, vo: 0, tilt: 0, vt: 0, drip: 0, here: false };

  const place = {
    on: false,
    up: false,
    x: 0,
    y: 0,
    vy: 0,
    r: 4,
    to: null as (() => Place) | null,
    end: 0,
    done: undefined as (() => void) | undefined,
  };

  const point = canvas.nextElementSibling instanceof HTMLElement ? canvas.nextElementSibling : null;
  const brolly = canvas.parentElement?.querySelector<SVGElement>(':scope > svg[data-brolly]') ?? null;
  const H = () => h * level.x;
  const deep = () => Math.max(40, h - H());
  const far = () => deep() / (1 - V0) / 0.46;
  const near = (y: number) => V0 + ((1 - V0) * (y - H())) / deep();
  const yOf = (value: number) => H() + ((value - V0) / (1 - V0)) * deep();

  const addRing = (x: number, y: number, size: number, warm = 0) => {
    const v = Math.max(V0, near(y));
    if (rings.length >= MOST) rings.shift();
    rings.push({ x: (x - w / 2) / v, z: far() / v, age: 0, size, warm });
  };

  const splash = (x: number, y: number, count: number, up: number, warm = 0, lean = 0) => {
    if (bits.length > 260) return;

    for (let i = 0; i < count; i++) {
      const a = (i + 0.2 + Math.random() * 0.6) / count;

      bits.push({
        x,
        y,
        vx: (a - 0.5) * up * 1.05 + lean,
        vy: -up * (0.55 + 0.45 * Math.random()),
        end: y + 1,
        w: 1 + Math.random() * 0.9,
        warm,
      });
    }
  };

  const born = (): Fall => {
    const v = V0 + (1 - V0) * Math.random() ** 1.15;
    const ly = yOf(v);
    const y = -80 - Math.random() * 120;
    const lx = (Math.random() * 1.16 - 0.08) * w;

    const fall: Fall = {
      x: lx - opt.wind * (ly - y),
      y,
      ly,
      v,
      s: 520 + 1050 * v,
      size: 0.34 + 0.95 * Math.random() ** 4,
      warm: 0,
      roof: Infinity,
    };

    if (v > 0.55)
      for (const roof of roofs) {
        const x = fall.x + opt.wind * (roof.y - fall.y);

        if (x > roof.x + 8 && x < roof.x + roof.w - 8 && roof.y > 0 && roof.y < ly)
          fall.roof = Math.min(fall.roof, roof.y);
      }

    return fall;
  };

  /** The edge of the umbrella over a place. */
  const dome = (x: number) => {
    const r = RADIUS * spot.o;
    const d = (x - spot.x) / r;
    return Math.abs(d) < 1 ? spot.y - TALL * Math.sqrt(1 - d * d) : Infinity;
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    const a = Math.max(1, Math.round(w * Math.min(1, f * 0.62)));
    const b = Math.max(1, Math.round(h * Math.min(1, f * 0.62)));

    if (a !== tw || b !== th) {
      tw = a;
      th = b;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, a, b, 0, gl.RGBA, gl.HALF_FLOAT, null);

      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ] as const)
        gl.texParameteri(gl.TEXTURE_2D, k, v);

      gl.bindFramebuffer(gl.FRAMEBUFFER, frameB);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }

    const bind = (q: Prog) => {
      gl.useProgram(q.p);
      gl.bindVertexArray(q.vao);
      gl.uniform2f(q.at.uSize, w, h);
      gl.uniform3f(q.at.uView, H(), deep(), far());
      gl.uniform1f(q.at.uDpr, f);
      gl.uniform1f(q.at.uT, t);
      gl.uniform3fv(q.at.uInk, ink);
      gl.uniform3fv(q.at.uGlow, glow);
    };

    gl.clearColor(0, 0, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameB);
    gl.viewport(0, 0, tw, th);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (rings.length) {
      bind(ringP);
      const values = new Float32Array(rings.length * 5);
      rings.forEach((ring, i) => values.set([ring.x, ring.z, ring.age, ring.size, ring.warm], i * 5));
      gl.bindBuffer(gl.ARRAY_BUFFER, ringP.data);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STREAM_DRAW);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rings.length);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, T);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    bind(lineP);
    gl.uniform1i(lineP.at.uRings, 0);
    gl.uniform4f(lineP.at.uGrow, seed.x, seed.z, Math.max(500, w * 0.75), grow);
    gl.uniform4f(lineP.at.uShade, spot.x, spot.y, spot.here ? RADIUS * spot.o : 0, TALL);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, W, Math.max(0, Math.ceil((h - H() + 2) * f)));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST);
    const list: number[] = [];

    const thin = (x: number, y: number) => {
      let k = 1;

      for (const word of words) {
        const e = Math.max(word.x - x, x - word.x - word.w, word.y - y, y - word.y - word.h);
        k = Math.min(k, Math.max(0, Math.min(1, e / 26)));
      }

      return k;
    };

    for (const fall of falls) {
      const long = fall.s * 0.036;
      const top = fall.y - long;
      if (fall.y < 0) continue;
      const x0 = fall.x - opt.wind * long;
      const k = Math.min(thin(fall.x, fall.y), thin((fall.x + x0) / 2, (fall.y + top) / 2), thin(x0, top));

      if (k > 0.05)
        list.push(x0, top, fall.x, fall.y, (0.7 + 1.2 * fall.v) * k * (fall.warm ? 2.4 : 1), fall.warm);
    }

    for (const bit of bits) {
      const k = thin(bit.x, bit.y);

      if (k > 0.05)
        list.push(bit.x - bit.vx * 0.012, bit.y - bit.vy * 0.012, bit.x, bit.y, bit.w * k, bit.warm);
    }

    if (list.length) {
      bind(fallP);
      gl.bindBuffer(gl.ARRAY_BUFFER, fallP.data);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 6);
    }

    gl.bindVertexArray(null);

    if (point) {
      point.style.display = place.on ? '' : 'none';

      if (place.on) {
        const s = Math.min(0.45, Math.abs(place.vy) / 2600);
        point.style.transform = `translate(${round(place.x)}px, ${round(place.y)}px) scale(${(place.r * (1 - s * 0.45)).toFixed(2)}, ${(place.r * (1 + s * 1.5)).toFixed(2)})`;
      }
    }

    if (brolly) {
      brolly.style.display = spot.here ? '' : 'none';

      if (spot.here) {
        const o = Math.max(0, spot.o);
        brolly.style.transform = `translate(${round(spot.x)}px, ${round(spot.y)}px) rotate(${spot.tilt.toFixed(3)}rad) scale(${Math.min(1, o * 2.4).toFixed(3)})`;
        brolly.firstElementChild!.setAttribute('d', umbrella(Math.max(0, Math.min(1.1, (o - 0.25) / 0.75))));
      }
    }
  };

  const step = (dt: number) => {
    t += dt;
    level.v += ((opt.level - level.x) * 34 - level.v * 11.5) * dt;
    const was = level.x;
    level.x += level.v * dt;

    if (Math.abs(level.x - was) > 1e-6 && Math.abs(opt.level - level.x) < 1e-5 && Math.abs(level.v) < 1e-5) {
      level.x = opt.level;
      level.v = 0;
    }

    grow = Math.min(3, grow + dt * (0.35 + grow * 0.9));
    const can = grow > 0.4;
    amount += ((can ? opt.amount : 0) - amount) * (1 - Math.exp(-dt * (opt.amount < amount ? 2.6 : 0.9)));
    const k = 1 - Math.exp(-dt * 6);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k;
      glow[i] += (glowTo[i] - glow[i]) * k;
    }

    due += amount * w * 0.075 * dt;

    while (due > 1) {
      due--;
      if (falls.length < 260) falls.push(born());
    }

    if (opt.one && amount > 0.3 && (oneAt -= dt) < 0) {
      oneAt = 5 + Math.random() * 4;
      const fall = born();
      const v = 0.45 + Math.random() * 0.3;
      fall.x = (0.15 + Math.random() * 0.7) * w;
      fall.v = v;
      fall.ly = yOf(v);
      fall.warm = 1;
      fall.size = 1.25;
      fall.roof = Infinity;
      falls.push(fall);
    }

    if (later.length) {
      const list = later.filter((item) => item.at <= t);

      if (list.length) {
        later = later.filter((item) => item.at > t);
        list.forEach((item) => item.f());
      }
    }

    const wet = spot.here && spot.o > 0.5;

    falls = falls.filter((fall) => {
      const y0 = fall.y;
      fall.y += fall.s * dt;
      fall.x += opt.wind * fall.s * dt;

      if (fall.y >= fall.roof) {
        splash(fall.x, fall.roof, 3, 90 + 70 * fall.v, fall.warm);
        return false;
      }

      if (wet) {
        const e = dome(fall.x);

        if (y0 < e && fall.y >= e && e < fall.ly) {
          const side = (fall.x - spot.x) / RADIUS;
          splash(fall.x, e, 2, 70 + 40 * fall.v, fall.warm, side * 130);
          return false;
        }
      }

      if (fall.y >= fall.ly) {
        addRing(fall.x, fall.ly, fall.size, fall.warm);

        if (fall.v > 0.42)
          splash(fall.x, fall.ly, fall.warm ? 5 : 2, (60 + 90 * fall.v) * (fall.warm ? 1.4 : 1), fall.warm);

        return false;
      }

      return true;
    });

    bits = bits.filter((bit) => {
      bit.vy += G * 0.62 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      return bit.vy < 0 || bit.y < bit.end;
    });

    for (const ring of rings) ring.age += dt;
    rings = rings.filter((ring) => ring.age < LIFE * (0.35 + 0.65 * Math.min(1, ring.size)));

    /* The umbrella: it opens out of the hand, and leans the way it is carried. */
    if (hand.till && t > hand.till) {
      hand.till = 0;
      hand.on = false;
    }

    const under = roofs
      .concat(words)
      .some(
        (roof) =>
          hand.x > roof.x - 6 &&
          hand.x < roof.x + roof.w + 6 &&
          hand.y > roof.y - 6 &&
          hand.y < roof.y + roof.h + 6,
      );

    const want =
      opt.umbrella &&
      hand.on &&
      !under &&
      /* There is room for it. */
      hand.y > STICK + TALL + 20 &&
      amount > 0.12
        ? 1
        : 0;

    if (want && !spot.here) {
      spot.here = true;
      spot.x = hand.x;
      spot.y = hand.y - STICK * 0.8;
      spot.vx = spot.vy = spot.o = spot.vo = spot.tilt = spot.vt = 0;
    }

    if (spot.here) {
      spot.vo += ((want ? 1 : 0) - spot.o) * (want ? 190 : 260) * dt - spot.vo * (want ? 15 : 28) * dt;
      spot.o += spot.vo * dt;
      const tx = hand.x + (want ? 0 : 0);
      const ty = hand.y - STICK * 0.8;
      spot.vx += ((tx - spot.x) * 240 - spot.vx * 24) * dt;
      spot.vy += ((ty - spot.y) * 240 - spot.vy * 24) * dt;
      spot.x += spot.vx * dt;
      spot.y += spot.vy * dt;
      const lean = Math.max(-0.5, Math.min(0.5, spot.vx * 0.0009)) - opt.wind * 0.6;
      spot.vt += ((lean - spot.tilt) * 150 - spot.vt * 11) * dt;
      spot.tilt += spot.vt * dt;

      if (!want && spot.o < 0.02) {
        spot.here = false;
        spot.o = 0;
      }

      if (want && spot.o > 0.8 && (spot.drip -= dt * amount) < 0) {
        spot.drip = 0.16 + Math.random() * 0.3;
        const s = [-1, -0.52, 0.52, 1][Math.floor(Math.random() * 4)];
        const v = Math.max(near(spot.y + 30), V0 + 0.1 + Math.random() * 0.5);

        if (v < 1.1)
          falls.push({
            x: spot.x + s * RADIUS,
            y: spot.y + 4,
            ly: Math.max(yOf(v), spot.y + 24),
            v,
            s: 420,
            size: 0.55,
            warm: 0,
            roof: Infinity,
          });
      }
    }

    if (place.on) {
      place.vy += (place.up ? G : 2300) * dt;
      place.y += place.vy * dt;

      if (place.up) {
        const otherPlace = place.to!();
        place.x += (otherPlace.x - place.x) * Math.min(1, dt * 8);
        place.r += (otherPlace.r - place.r) * Math.min(1, dt * 7);

        if (place.vy >= 0 || place.y <= otherPlace.y) {
          place.on = false;
          place.done?.();
          place.done = undefined;
        }
      } else if (place.y >= place.end) {
        place.on = false;
        big(place.x, place.end);
        place.done?.();
        place.done = undefined;
      }
    }
  };

  /** A drop that matters: a crown, and three rings after each other. */
  const big = (x: number, y: number) => {
    splash(x, y, 9, 250, 1);
    addRing(x, y, 1.9, 1);

    later.push(
      {
        at: t + 0.22,
        f: () => {
          splash(x, y, 3, 150, 1);
          addRing(x, y, 1.35, 1);
        },
      },
      { at: t + 0.5, f: () => addRing(x, y, 0.9, 1) },
    );
  };

  const ask = () => {
    roofs = api.roofs?.() ?? [];
    words = api.words?.() ?? [];
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);

    if (!real) {
      raf = requestAnimationFrame(frame);
      return;
    }

    let dt = Math.min(0.05, real);
    ask();
    for (; dt > 1e-6; dt -= 0.008) step(Math.min(dt, 0.008));
    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && ready && on && !calm && !dead && begun) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  /** One moment of it, for people who asked for less movement. */
  const rest = () => {
    ask();
    ink = [...inkTo];
    glow = [...glowTo];
    level.x = opt.level;
    level.v = 0;
    grow = 3;
    amount = opt.amount;
    spot.here = false;
    bits = [];
    falls = [];
    rings = [];
    later = [];
    const wetter = Math.min(1.5, opt.amount);
    const many = Math.round(Math.min(26, 8 + w / 60) * wetter);

    for (let i = 0; i < many; i++) {
      const v = V0 + (1 - V0) * chance(i + 0.3);

      addRing(
        (0.04 + 0.92 * chance(i + 0.6)) * w,
        yOf(v),
        0.55 + 0.8 * chance(i + 0.9),
        i === 1 && opt.one ? 1 : 0,
      );

      rings[i].age = 0.35 + 1.3 * chance(i + 0.15);
    }

    for (let i = 0; i < (w / 11) * wetter; i++) {
      const fall = born();
      fall.v = V0 + (1 - V0) * chance(i + 0.21);
      fall.s = 520 + 1050 * fall.v;
      fall.x = chance(i + 0.47) * w;
      fall.y = chance(i + 0.77) * yOf(fall.v);
      falls.push(fall);
    }

    if (place.on) {
      place.on = false;
      place.done?.();
      place.done = undefined;
    }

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
    gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('EXT_color_buffer_float');
    start();

    if (setup()) {
      ready = true;
      paint();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: RainScene = {
    roofs: null,
    words: null,
    size(a, b) {
      if (a === w && b === h) return;
      w = a;
      h = b;

      if (calm && begun) rest();
      else paint();
    },

    begin() {
      begun = true;

      if (calm) {
        rest();
        return;
      }

      const x = w * 0.5;
      const y = yOf(0.55);
      seed.x = 0;
      seed.z = far() / 0.55;
      grow = 0;

      falls.push({
        x: x - opt.wind * y,
        y: -20,
        ly: y,
        v: 0.55,
        s: 1000,
        size: 1.5,
        warm: opt.one ? 1 : 0,
        roof: Infinity,
      });

      paint();
      go();
    },

    ring(x, y, by, warm) {
      if (calm || !on || !begun) return;
      addRing(x, y ?? yOf(0.35 + 0.5 * Math.random()), by, warm ? 1 : 0);
      go();
    },

    drop(from, there) {
      if (calm || !on || !begun || !point) {
        there?.();
        return;
      }

      place.done?.();

      Object.assign(place, {
        on: true,
        up: false,
        x: from.x,
        y: from.y,
        r: from.r,
        vy: -120,
        to: null,
        end: Math.max(yOf(0.5), from.y + 20),
        done: there,
      });

      go();
    },

    rise(to, there) {
      if (calm || !on || !begun || !point) {
        there();
        return;
      }

      place.done = undefined;
      const otherPlace = to();
      const y = Math.max(yOf(0.5), otherPlace.y + 30);
      splash(otherPlace.x, y, 7, 190, 1);
      addRing(otherPlace.x, y, 1.5, 1);

      Object.assign(place, {
        on: true,
        up: true,
        x: otherPlace.x,
        y,
        r: 3.4,
        vy: -Math.sqrt(2 * G * (y - otherPlace.y)),
        to,
        done: there,
      });

      go();
    },

    colours() {
      const otherLook = look();

      rgb(otherLook.ink).forEach((count, i) => {
        inkTo[i] = count;
      });

      rgb(otherLook.glow).forEach((count, i) => {
        glowTo[i] = count;
      });

      if (!begun || calm) {
        ink = [...inkTo];
        glow = [...glowTo];
        paint();
      }
    },

    options(rainOptions) {
      opt = rainOptions;

      if (calm && begun) rest();
      else go();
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

    move(x, y) {
      hand.x = x;
      hand.y = y;
      hand.on = true;
      hand.till = 0;
    },

    leave() {
      if (!hand.till) hand.on = false;
    },

    press(x, y) {
      if (calm || !begun) return;
      if (y > H()) {
        splash(x, y, 7, 210);
        addRing(x, y, 1.6);
      }

      if (!hand.on || hand.till) {
        hand.x = x;
        hand.y = y;
        hand.on = true;
        hand.till = t + 3.5;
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

  return api;
}
