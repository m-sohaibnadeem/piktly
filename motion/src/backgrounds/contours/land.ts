import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, whenBuilt } from '../../foundation/shader';

/**
 * A map in pen lines that stands up. Every line joins places of the same height, so when a hill rises, its
 * rings are born in one point at the top and move outwards.
 */
const G = 96;

const CELL = 44;
const SPAN = G * CELL;
const TOP = 390;
const STEP = 17;
const FAR = 1500;

const VIEW = `
uniform vec2 uSize, uMid, uAt;
uniform float uSin, uCos, uDist;
uniform highp sampler2D uLand;
uniform vec4 uBump[5];
uniform highp int uBumps;
uniform vec4 uRise;
uniform vec4 uBox[8];
uniform highp int uBoxes;
uniform float uFade, uDpr;
/* Every place of the texture knows its neighbours to the left and to the right, so three looks are enough for
   nine heights. */
vec3 near(float f) {
  float a = .5 - f;
  float b = .5 + f;
  return vec3(a * a * .5, .75 - f * f, b * b * .5);
}
float land(vec2 p) {
  vec2 q = p / ${CELL}. - .5;
  vec2 n = floor(q + .5);
  vec3 a = near(q.x - n.x);
  vec3 b = near(q.y - n.y);
  vec2 i = (n + .5) / ${G}.;
  const float s = 1. / ${G}.;
  return b.x * dot(a, texture(uLand, i - vec2(0., s)).xyz) + b.y * dot(a, texture(uLand, i).xyz)
    + b.z * dot(a, texture(uLand, i + vec2(0., s)).xyz);
}
float high(vec2 p) {
  float r = distance(p, uRise.xy);
  float up = smoothstep(0., 1., clamp((uRise.z - r) / 620., 0., 1.));
  float h = land(p) * ${TOP}. * up * uRise.w;
  for (int i = 0; i < uBumps; i++) {
    vec2 d = p - uBump[i].xy;
    h += uBump[i].z * exp(-dot(d, d) / uBump[i].w);
  }
  return h;
}
`;

const LAND_V = (seen: boolean) => `#version 300 es
precision highp float;
in vec2 aAt;
out vec2 vP;
out vec2 vS;
out float vD;
out float vK;
invariant gl_Position;
uniform vec2 uZ;
uniform float uHalf;
${VIEW}
void main() {
  float k = aAt.y;
  float z = mix(uZ.x, uZ.y, k * k * .45 + k * .55);
  float d0 = uDist + z * uCos;
  float x = aAt.x * uHalf * d0 / uDist;
  vec2 p = uAt + vec2(x, z);
  float h = high(p);
  float d = uDist - h * uSin + z * uCos;
  vec2 s = uMid + vec2(x, -(h * uCos + z * uSin)) * uDist / d;
  vP = p;
  ${seen ? 'const float e = 12.; vS = vec2(high(p + vec2(e, 0.)) - h, high(p + vec2(0., e)) - h) / e;' : ''}
  vD = d;
  vK = k;
  gl_Position = vec4((s / uSize * vec2(2., -2.) + vec2(-1., 1.)) * d, (d / 6000. * 2. - 1.) * d, d);
}
`;

const LAND_F = `#version 300 es
precision highp float;
in vec2 vP;
in vec2 vS;
in float vD;
in float vK;
uniform vec3 uInk;
uniform highp sampler2D uDeep;
uniform float uPen;
out vec4 o;
${VIEW}
float clear(vec2 p) {
  float k = 1.;
  for (int i = 0; i < 8; i++) {
    if (i >= uBoxes) break;
    vec4 b = uBox[i];
    vec2 d = max(b.xy - p, p - b.xy - b.zw);
    k = min(k, smoothstep(-4., 84., length(max(d, 0.))));
  }
  return k * (1. - smoothstep(uSize.y * (1. - uFade), uSize.y, p.y));
}
float stroke(float d, float w) {
  return clamp((w * .5 - d) * uDpr + .5, 0., 1.) * min(1., w * uDpr);
}
/* Lines that come too close to each other: every second one ends, then every second one of those. */
float keep(float i, float k) {
  float n = floor(k);
  float a = exp2(n);
  return step(abs(mod(i + .5, a) - .5), .25)
    * mix(1., step(abs(mod(i + .5, a * 2.) - .5), .25), smoothstep(0., 1., k - n));
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float lean = length(vec2(dFdx(vD), dFdy(vD)));
  /* What is behind a hill goes at the end: its neighbours still measure themselves against it. */
  float shown = step(vD, texelFetch(uDeep, c, 0).r * 6000. + 5. + lean * 1.5);
  float far = (vD - uDist) / ${FAR}.;
  float air = (1. - smoothstep(.3, 1., far)) * (1. - smoothstep(.7, .97, vK))
    * clear(gl_FragCoord.xy / uDpr * vec2(1., -1.) + vec2(0., uSize.y));
  if (air * shown < .004) discard;
  float h = high(vP);
  float g = max(length(vec2(dFdx(h), dFdy(h))) * uDpr, 1e-4);
  float q = h / ${STEP}.;
  float n = floor(q);
  float gap = ${STEP}. / g;
  float f = abs(q - n - .5) * gap;
  float strong = step(mod(n, 4.), .25);
  float k = clamp(log2(6.5 / gap), 0., 2.);
  float ink = stroke(f, mix(1., 1.75, strong)) * mix(.74, 1., strong) * keep(n, k) * smoothstep(.01, .04, g);
  /* The edge of a hill: beside it the ground is suddenly much further away. */
  int e = int(max(1., floor(uPen * .8 + .5)));
  ivec2 last = textureSize(uDeep, 0) - 1;
  float edge = 0.;
  const ivec2 side[8] = ivec2[8](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1), ivec2(1, 1),
    ivec2(-1, 1), ivec2(1, -1), ivec2(-1, -1));
  for (int i = 0; i < 8; i++) {
    /* Nothing beside it: then there is nothing at the corners either. */
    if (i == 4 && edge == 0.) break;
    edge += smoothstep(18., 56., texelFetch(uDeep, clamp(c + side[i] * e, ivec2(0), last), 0).r * 6000. - vD
      - lean * 2.5 * float(e));
  }
  ink = max(ink, clamp((edge - 1.1) / 1.7, 0., 1.));
  /* Light comes from the left. The other side is shaded with short strokes, as an engraver does it: always as
     close on the paper, however far the hill is. */
  float shade = smoothstep(.16, .95, dot(-vS, normalize(vec2(1., -.35))));
  if (shade > .01) {
    float u = (vP.x * .55 + vP.y) / 6.;
    float du = max(length(vec2(dFdx(u), dFdy(u))) * uDpr, 1e-4);
    float o2 = max(0., log2(du * 5.5));
    float line = floor(u);
    ink = max(ink, stroke(abs(fract(u) - .5) / du, .25 + 1.25 * shade) * keep(line, o2) * .8);
  }
  ink *= air * shown;
  if (ink < .004) discard;
  o = vec4(uInk * ink, ink);
}
`;

/** Only how far away it is, so that a hill hides what is behind it. */
const HIDE_F = `#version 300 es
precision lowp float;
out vec4 o;
void main() {
  o = vec4(0.);
}
`;

const LINE_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aStar;
in vec4 aMore;
in vec2 aDeep;
uniform vec2 uSize;
out float vD;
out vec2 vP;
out float vL;
out float vW;
out float vWarm;
out float vA;
void main() {
  vec2 a = aStar.xy;
  vec2 b = aStar.zw;
  vec2 d = b - a;
  float l = length(d);
  d = l < .001 ? vec2(1., 0.) : d / l;
  float w = aMore.x * .5 + 1.5;
  float x = mix(-w, l + w, aAt.x * .5 + .5);
  vP = vec2(x, aAt.y * w);
  vL = l;
  vW = aMore.x;
  vWarm = aMore.y;
  vA = aMore.z;
  vec2 p = a + d * x + vec2(-d.y, d.x) * vP.y;
  vD = mix(aDeep.x, aDeep.y, aAt.x * .5 + .5);
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const LINE_F = `#version 300 es
precision highp float;
in vec2 vP;
in float vL;
in float vW;
in float vWarm;
in float vA;
in float vD;
uniform highp sampler2D uDeep;
uniform vec3 uInk, uGlow;
uniform float uDpr;
out vec4 o;
void main() {
  float x = clamp(vP.x, 0., vL);
  float a = clamp((vW * .5 - length(vec2(vP.x - x, vP.y))) * uDpr + .5, 0., 1.) * vA;
  /* Behind a hill it is only faint. */
  a *= mix(1., .28, smoothstep(0., 30., vD - texelFetch(uDeep, ivec2(gl_FragCoord.xy), 0).r * 6000.));
  if (a < .004) discard;
  o = vec4(mix(uInk, uGlow, vWarm) * a, a);
}
`;

export type Box = { x: number; y: number; w: number; h: number };

export type LandOptions = {
  /** Where the middle of the land is, from 0 to 1. */
  level: number;
  /** 0: a map, seen from above. 1: it stands. */
  tilt: number;
  /** How high the hills are. */
  height: number;
  /** Somebody walks from summit to summit. */
  walk: boolean;
  one: boolean;
  fade: number;
};

export type LandScene = Scene<LandOptions> & {
  words: (() => Box[]) | null;
  /** Where the walker comes from. */
  start: (() => { x: number; y: number } | null) | null;
  /** It has set off. */
  left: (() => void) | null;
  lift: (x: number, y: number, much?: number) => void;
};

type P = [number, number];
type Step = { x: number; z: number; t: number };

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Hills that go on for ever: the right edge fits to the left one. */
const hills = () => {
  const rnd = dice(23);

  const layer = (count: number) => {
    const values = Array.from({ length: count * count }, rnd);

    return (x: number, y: number) => {
      const a = (x / G) * count;
      const b = (y / G) * count;
      const i = Math.floor(a);
      const j = Math.floor(b);
      const s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
      const u = s(a - i);
      const w = s(b - j);

      const at = (p: number, q: number) =>
        values[(((q % count) + count) % count) * count + (((p % count) + count) % count)];

      return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w
      );
    };
  };

  const run = layer(8);
  const call = layer(16);
  const c = layer(32);
  const out = new Float32Array(G * G);
  let lo = 1;
  let hi = 0;

  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      const n = run(x, y) * 0.66 + call(x, y) * 0.27 + c(x, y) * 0.07;
      out[y * G + x] = n;
      lo = Math.min(lo, n);
      hi = Math.max(hi, n);
    }

  for (let i = 0; i < out.length; i++) out[i] = ((out[i] - lo) / (hi - lo)) ** 1.9;
  return out;
};

let kept: Float32Array | null = null;

export function createLand(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: LandOptions,
): LandScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });

  if (!gl) return null;
  kept ??= hills();
  const map = kept;
  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [build(gl, LAND_V(true), LAND_F), build(gl, LAND_V(false), HIDE_F), build(gl, LINE_V, LINE_F)];
  };

  type Prog = {
    p: WebGLProgram;
    at: Record<string, WebGLUniformLocation | null>;
    vao: WebGLVertexArrayObject;
    data: WebGLBuffer | null;
  };

  let landP: Prog;
  let hideP: Prog;
  let lineP: Prog;
  let count = 0;
  let deep: WebGLTexture | null = null;
  let frame0: WebGLFramebuffer | null = null;
  let deepW = 0;
  let deepH = 0;
  const NX = 150;
  const NY = 130;

  const make = (one: number, shape: Float32Array, data: WebGLBuffer | null): Prog | null => {
    const program = built[one];
    if (!holds(gl, program)) return null;
    const at: Prog['at'] = {};

    for (const key of [
      'uSize',
      'uMid',
      'uAt',
      'uSin',
      'uCos',
      'uDist',
      'uLand',
      'uBump',
      'uBumps',
      'uRise',
      'uBox',
      'uBoxes',
      'uFade',
      'uDpr',
      'uZ',
      'uHalf',
      'uInk',
      'uGlow',
      'uDeep',
      'uPen',
    ])
      at[key] = gl.getUniformLocation(program, key);

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
    const attribLocation = gl.getAttribLocation(program, 'aAt');
    gl.enableVertexAttribArray(attribLocation);
    gl.vertexAttribPointer(attribLocation, 2, gl.FLOAT, false, 0, 0);

    if (data) {
      gl.bindBuffer(gl.ARRAY_BUFFER, data);

      for (const [key, off, n] of [
        ['aStar', 0, 4],
        ['aMore', 16, 4],
        ['aDeep', 32, 2],
      ] as const) {
        const l = gl.getAttribLocation(program, key);
        if (l < 0) continue;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, off);
        gl.vertexAttribDivisor(l, 1);
      }
    }

    return { p: program, at, vao, data };
  };

  const setup = () => {
    deepW = 0;
    frame0 = gl.createFramebuffer();
    deep = gl.createTexture();
    const grid = new Float32Array((NX + 1) * (NY + 1) * 2);

    for (let j = 0, k = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        grid[k++] = (i / NX) * 2 - 1;
        grid[k++] = j / NY;
      }

    const a = make(0, grid, null);
    if (!a) return false;
    const hide = make(1, grid, null);
    if (!hide) return false;
    const idx = new Uint32Array(NX * NY * 6);

    for (let j = 0, k = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const q = j * (NX + 1) + i;
        idx.set([q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1], k);
        k += 6;
      }

    count = idx.length;
    gl.bindVertexArray(null);
    const buffer = gl.createBuffer();

    for (const q of [a, hide]) {
      gl.bindVertexArray(q.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    }

    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const b = make(2, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.createBuffer());
    if (!b) return false;
    gl.bindVertexArray(null);
    landP = a;
    hideP = hide;
    lineP = b;
    const skin = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, skin);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const near = new Float32Array(G * G * 4);

    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++)
        for (const k of [0, 1, 2]) near[(j * G + i) * 4 + k] = map[j * G + ((i + k - 1 + G) % G)];

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, G, G, 0, gl.RGBA, gl.FLOAT, near);

    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.REPEAT],
      [gl.TEXTURE_WRAP_T, gl.REPEAT],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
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
  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  let boxes: Box[] = [];
  const cam = { x: 1900, z: 1500, tilt: 0, vt: 0, up: 0, vu: 0 };
  const rise = { x: 1900, z: 1500, r: 0 };
  const hand = { on: false, sx: 0, sy: 0, x: 0, z: 0, set: false, k: 0, v: 0 };
  let lifts: { x: number; z: number; much: number; t: number }[] = [];
  const pitch = () => Math.PI / 2 - cam.tilt * (Math.PI / 2 - 0.5);
  const dist = () => Math.max(900, w * 0.8);
  const size = () => Math.max(0.62, Math.min(1, w / 900));

  /** The same sum as in the shader. */
  const part = (f: number) => [(0.5 - f) ** 2 / 2, 0.75 - f * f, (0.5 + f) ** 2 / 2];

  const ground = (x: number, z: number) => {
    const a = x / CELL - 0.5;
    const b = z / CELL - 0.5;
    const i = Math.round(a);
    const j = Math.round(b);
    const values = part(a - i);
    const list = part(b - j);
    let s = 0;

    for (let index = 0; index < 3; index++)
      for (let p = 0; p < 3; p++)
        s +=
          values[p] *
          list[index] *
          map[((((j + index - 1) % G) + G) % G) * G + ((((i + p - 1) % G) + G) % G)];

    return s * TOP;
  };

  const bumps = () => {
    const list: number[][] = [[hand.x, hand.z, hand.k * 92, 150 * 150]];

    for (const lift of lifts) {
      const u = Math.min(1, lift.t / 0.7);
      const s = 1 - (1 - u) ** 3 + Math.sin(u * Math.PI) * 0.12;

      list.push([
        lift.x,
        lift.z,
        105 * lift.much * s * Math.min(1, Math.max(0, (5.5 - lift.t) / 2.4)),
        120 * 120,
      ]);
    }

    while (list.length < 5) list.push([0, 0, 0, 1]);
    return list;
  };

  const soft = (u: number) => {
    const k = Math.max(0, Math.min(1, u));
    return k * k * (3 - 2 * k);
  };

  let now = bumps();

  const high = (x: number, z: number) => {
    let v = ground(x, z) * soft((rise.r - Math.hypot(x - rise.x, z - rise.z)) / 620) * cam.up;

    for (const values of now)
      if (values[2]) v += values[2] * Math.exp(-((x - values[0]) ** 2 + (z - values[1]) ** 2) / values[3]);

    return v;
  };

  const mid = (): P => [w / 2, h * (0.5 + (opt.level - 0.5) * cam.tilt)];

  const see = (x: number, z: number, y = high(x, z)) => {
    const a = pitch();
    const s = Math.sin(a);
    const c = Math.cos(a);
    const D = dist();
    const k = 1 / size();
    const dz = (z - cam.z) / k;
    const dx = (x - cam.x) / k;
    const Y = y / k;
    const d = D - Y * s + dz * c;
    const [mx, my] = mid();
    return { x: mx + (dx * D) / d, y: my - ((Y * c + dz * s) * D) / d, d };
  };

  /** The place on the ground under a place on the screen. */
  const touch = (sx: number, sy: number): P => {
    const a = pitch();
    const s = Math.sin(a);
    const c = Math.cos(a);
    const D = dist();
    const k = 1 / size();
    const [mx, my] = mid();
    const X = sx - mx;
    const Y = my - sy;
    let y = 0;
    let x = 0;
    let z = 0;

    for (let i = 0; i < 7; i++) {
      const q = Math.min(Y, D * Math.tan(a) * 0.8);
      const zz = (D * y * c - q * (D - y * s)) / (q * c - D * s);
      const d = D - y * s + zz * c;
      x = cam.x + ((X * d) / D) * k;
      z = cam.z + zz * k;
      y = y * 0.4 + (high(x, z) / k) * 0.6;
    }

    return [x, z];
  };

  /** One that walks. It does not like steep ground, so it goes round and in bends, as people do. */
  const man = {
    on: false,
    fall: 0,
    x: 0,
    z: 0,
    dir: 0,
    sx: 0,
    sy: 0,
    r: 0,
    to: null as P | null,
    rest: 0,
    since: 0,
    trail: [] as Step[],
    gone: 0,
    marks: [] as { x: number; z: number; t: number }[],
    land: [0, 0] as P,
  };

  const free = (x: number, y: number, m = 0) =>
    !boxes.some((box) => x > box.x - m && x < box.x + box.w + m && y > box.y - m && y < box.y + box.h + m);

  const tops = (() => {
    const points: P[] = [];

    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const v = map[j * G + i];
        if (v < 0.3) continue;
        let best = true;

        for (let b = -2; b < 3 && best; b++)
          for (let a = -2; a < 3; a++) if (map[((j + b + G) % G) * G + ((i + a + G) % G)] > v) best = false;

        if (best) points.push([(i + 0.5) * CELL, (j + 0.5) * CELL]);
      }

    return points;
  })();

  /** Whether a hill stands between it and the eye. */
  const hidden = (x: number, z: number) => {
    const D = dist() * size();
    const a = pitch();
    const y = high(x, z) + 6;
    const ex = cam.x - x;
    const ey = D * Math.sin(a) - y;
    const ez = cam.z - D * Math.cos(a) - z;

    for (let i = 1; i < 26; i++) {
      const u = (i / 26) * 0.7;
      if (high(x + ex * u, z + ez * u) > y + ey * u) return true;
    }

    return false;
  };

  const near = (item: P): P => [
    item[0] + Math.round((cam.x - item[0]) / SPAN) * SPAN,
    item[1] + Math.round((cam.z - item[1]) / SPAN) * SPAN,
  ];

  const goalFor = () => {
    const all = tops.map(near).filter((item) => {
      const point = see(item[0], item[1]);
      const distance = Math.hypot(item[0] - man.x, item[1] - man.z);

      return (
        point.x > w * 0.06 &&
        point.x < w * 0.94 &&
        point.y > 40 &&
        point.y < h * (1 - opt.fade) &&
        point.d - dist() < FAR * 0.42 &&
        free(point.x, point.y, 14) &&
        distance > 170 &&
        [1, 0.66, 0.33].every((k) => !hidden(man.x + (item[0] - man.x) * k, man.z + (item[1] - man.z) * k)) &&
        !man.marks.some((mark) => Math.hypot(mark.x - item[0], mark.z - item[1]) < 60)
      );
    });

    if (!all.length) {
      man.marks = [];
      return null;
    }

    all.sort((a, b) => Math.hypot(a[0] - man.x, a[1] - man.z) - Math.hypot(b[0] - man.x, b[1] - man.z));
    return all[Math.min(all.length - 1, Math.floor(Math.random() * 2.2))];
  };

  const setOff = () => {
    const point = api.start?.() ?? null;
    man.on = true;
    api.left?.();

    /* The land is still getting up: this is where the place will be once it has. */
    const kept0 = [cam.tilt, cam.up, rise.r];

    cam.tilt = opt.tilt;
    cam.up = opt.height;
    rise.r = 6000;
    const x = point?.x ?? w * 0.5;
    let y = h * (0.5 + (1 - opt.fade) * 0.42 - 0.06);
    for (let k = 0; k < 24 && !free(x, y, 6); k++) y += 12;
    man.land = touch(x, Math.min(y, h * (1 - opt.fade) - 12));
    [man.x, man.z] = man.land;
    cam.tilt = kept0[0];
    cam.up = kept0[1];
    rise.r = kept0[2];
    man.sx = x;
    man.sy = point?.y ?? y - 200;
    man.fall = 0;
    man.trail = [];
    man.gone = 0;
  };

  const stride = (dt: number) => {
    man.r += (4.6 - man.r) * Math.min(1, dt * 9);

    if (man.fall < 1) {
      man.fall = Math.min(1, man.fall + dt / 0.75);
      if (man.fall === 1) lifts.push({ x: man.x, z: man.z, much: 0.16, t: 0 });
      return;
    }

    if (man.rest > 0) {
      man.rest -= dt;
      return;
    }

    if (!man.to) {
      man.to = goalFor();
      man.since = 0;

      if (!man.to) {
        man.rest = 1;
        return;
      }

      man.dir = Math.atan2(man.to[1] - man.z, man.to[0] - man.x);
    }

    man.since += dt;
    const dx = man.to[0] - man.x;
    const dz = man.to[1] - man.z;
    const distance = Math.hypot(dx, dz);

    if (distance < 3) {
      man.marks.push({ x: man.to[0], z: man.to[1], t: 0 });
      man.to = null;
      man.rest = 3.4;
      return;
    }

    const way = Math.atan2(dz, dx);
    let best = way;
    let least = Infinity;
    const here = high(man.x, man.z);
    const push = 1 + man.since * 0.12;

    if (distance > 34)
      for (let k = -7; k <= 7; k++) {
        const a = way + k * 0.2;
        const nx = man.x + Math.cos(a) * 22;
        const nz = man.z + Math.sin(a) * 22;
        const up = Math.abs(high(nx, nz) - here) / 22;
        const point = see(nx, nz);

        const lost =
          free(point.x, point.y, 16) && point.x > 24 && point.x < w - 24 && point.y < h * (1 - opt.fade * 0.6)
            ? 0
            : 3;

        const cost =
          lost +
          Math.max(0, up - 0.16) * 4.2 +
          (1 - Math.cos(k * 0.2)) * push +
          (1 - Math.cos(a - man.dir)) * 0.9;

        if (cost < least) {
          least = cost;
          best = a;
        }
      }

    const turn = Math.atan2(Math.sin(best - man.dir), Math.cos(best - man.dir));
    man.dir += turn * Math.min(1, dt * (distance > 34 ? 5 : 14));
    const up = Math.abs(high(man.x + Math.cos(man.dir) * 12, man.z + Math.sin(man.dir) * 12) - here) / 12;
    const v = (128 / (1 + up * 1.5)) * Math.min(1, 0.35 + distance / 40);
    man.x += Math.cos(man.dir) * v * dt;
    man.z += Math.sin(man.dir) * v * dt;
    const lastStep = man.trail[man.trail.length - 1];

    if (!lastStep || Math.hypot(lastStep.x - man.x, lastStep.z - man.z) > 3.2)
      man.trail.push({ x: man.x, z: man.z, t });
    if (man.trail.length > 620) {
      man.trail.shift();
      man.gone++;
    }
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    gl.viewport(0, 0, W, T);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, deep);

    if (deepW !== W || deepH !== T) {
      deepW = W;
      deepH = T;

      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.DEPTH_COMPONENT24,
        W,
        T,
        0,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        null,
      );

      for (const [q, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, q, v);

      gl.bindFramebuffer(gl.FRAMEBUFFER, frame0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    }

    const a = pitch();
    const s = Math.sin(a);
    const c = Math.cos(a);
    const D = dist();
    const k = size();
    const [mx, my] = mid();
    const flat = new Float32Array(32);
    boxes.slice(0, 8).forEach((b, i) => flat.set([b.x, b.y, b.w, b.h], i * 4));

    const back = (sy: number) => {
      const y = Math.min(sy, D * Math.tan(a) * 0.86);
      return Math.min(FAR * 1.1, (y * D) / Math.max(1, D * s - y * c));
    };

    const zn = -((h - my + 340 * k) * D) / (D * s + (h - my + 340 * k) * c);

    /* Everything is in the size of the land; what is smaller on a small screen is the land and not the
       lines. */
    const K = 1 / k;

    const boxK = flat.map((n) => n * K);
    const felt = now.filter((values) => values[2]);
    const bump = felt.flat();

    const land = (q: Prog) => {
      const u = q.at;
      gl.useProgram(q.p);
      gl.bindVertexArray(q.vao);
      gl.uniform2f(u.uSize, w * K, h * K);
      gl.uniform2f(u.uMid, mx * K, my * K);
      gl.uniform2f(u.uAt, cam.x, cam.z);
      gl.uniform1f(u.uSin, s);
      gl.uniform1f(u.uCos, c);
      gl.uniform1f(u.uDist, D * K);
      gl.uniform1f(u.uDpr, f * k);
      gl.uniform4fv(u.uBox, boxK);
      gl.uniform1i(u.uBoxes, Math.min(8, boxes.length));
      gl.uniform1f(u.uFade, Math.max(0.0001, opt.fade));
      gl.uniform1i(u.uBumps, felt.length);
      if (felt.length) gl.uniform4fv(u.uBump, bump);
      gl.uniform4f(u.uRise, rise.x, rise.z, rise.r, cam.up);
      gl.uniform3fv(u.uInk, ink);
      gl.uniform1i(u.uLand, 0);
      gl.uniform1i(u.uDeep, 1);
      gl.uniform1f(u.uPen, f);
      gl.uniform2f(u.uZ, zn * K, Math.max(zn + 200, back(my + 60)) * K);
      gl.uniform1f(u.uHalf, (w / 2 + 60) * K);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    };

    /* First how far away everything is, and then the ink of what can be seen. */
    gl.bindTexture(gl.TEXTURE_2D, null);

    gl.bindFramebuffer(gl.FRAMEBUFFER, frame0);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    land(hideP);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, deep);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    land(landP);
    const list: number[] = [];
    type V = ReturnType<typeof see>;

    const add = (point: V, spot: V, wide: number, warm = 0, alpha = 1, up = 14) =>
      list.push(
        point.x,
        point.y,
        spot.x,
        spot.y,
        wide,
        warm,
        alpha,
        0,
        (point.d - up) * K,
        (spot.d - up) * K,
      );

    const dim = (point: V) =>
      (free(point.x, point.y, 10) ? 1 : free(point.x, point.y) ? 0.3 : 0) *
      Math.max(0, Math.min(1, (h - point.y) / (h * Math.max(0.01, opt.fade)))) *
      Math.max(0, 1 - Math.max(0, point.d - D) / FAR);

    for (const mark of man.marks) {
      const u1 = Math.min(1, mark.t / 0.5);
      const point = see(mark.x, mark.z);
      const z = 9 * u1;
      const y = point.y - 3;
      const at = (dx: number, dy: number) => ({ x: point.x + dx, y: y + dy, d: point.d });
      const al = dim(point);
      add(at(-z, 0), at(0, -z * 1.7), 1.6, 0, al, 60);
      add(at(0, -z * 1.7), at(z, 0), 1.6, 0, al, 60);
      add(at(z, 0), at(-z, 0), 1.6, 0, al, 60);
    }

    if (man.on) {
      const steps = man.trail;

      for (let i = 1; i < steps.length; i++) {
        if ((i + man.gone) % 4 > 1) continue;
        const point = see(steps[i - 1].x, steps[i - 1].z);
        const spot = see(steps[i].x, steps[i].z);
        const old = Math.min(1, i / 60, Math.max(0, 1 - (t - steps[i].t - 14) / 10));
        const al = dim(spot) * old;
        if (al > 0.01) add(point, spot, 2, opt.one ? 1 : 0, al);
      }

      const place = see(man.x, man.z);
      const e = man.fall;
      const up = man.marks.length && man.rest > 0 && !man.to ? 18 : 0;
      const x = man.sx + (place.x - man.sx) * e * e * (3 - 2 * e);
      const y = (e < 1 ? man.sy + (place.y - man.sy) * e * e - Math.sin(Math.PI * e) * 22 : place.y) - up;
      const otherPoint = { x, y: y - 3, d: place.d };
      const al = e < 1 ? 1 : Math.max(free(x, y, 6) ? 1 : 0, 0);
      add(otherPoint, otherPoint, man.r * 2, opt.one ? 1 : 0, al, e < 1 ? 4000 : 80);
    }

    if (list.length) {
      gl.useProgram(lineP.p);
      gl.bindVertexArray(lineP.vao);
      gl.uniform1i(lineP.at.uDeep, 1);
      gl.uniform2f(lineP.at.uSize, w, h);
      gl.uniform1f(lineP.at.uDpr, f);
      gl.uniform3fv(lineP.at.uInk, ink);
      gl.uniform3fv(lineP.at.uGlow, glow);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineP.data);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 10);
    }

    gl.bindVertexArray(null);
  };

  const step = (dt: number) => {
    t += dt;
    const k = 1 - Math.exp(-dt * 6);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k;
      glow[i] += (glowTo[i] - glow[i]) * k;
    }

    rise.r = Math.min(6000, rise.r + (520 + rise.r * 0.9) * dt);
    cam.vt += ((opt.tilt - cam.tilt) * 5.2 - cam.vt * 4.5) * dt;
    cam.tilt += cam.vt * dt;
    cam.vu += ((opt.height - cam.up) * 9 - cam.vu * 5.6) * dt;
    cam.up += cam.vu * dt;
    cam.x += dt * 3.2;
    const [gx, gz] = hand.on ? touch(hand.sx, hand.sy) : [hand.x, hand.z];

    if (!hand.set && hand.on) {
      hand.x = gx;
      hand.z = gz;
      hand.set = true;
    }

    const m = 1 - Math.exp(-dt * 5.5);
    hand.x += (gx - hand.x) * m;
    hand.z += (gz - hand.z) * m;
    hand.v += (((hand.on ? 1 : 0) - hand.k) * 42 - hand.v * 9.5) * dt;
    hand.k += hand.v * dt;
    if (!hand.on && Math.abs(hand.k) < 0.01) hand.set = false;
    for (const lift of lifts) lift.t += dt;
    lifts = lifts.filter((lift) => lift.t < 5.5);
    now = bumps();
    for (const mark of man.marks) mark.t += dt;

    if (opt.walk) {
      if (!man.on) {
        if (rise.r > 900) setOff();
      } else stride(dt);
    }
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
    boxes = api.words?.() ?? [];
    for (; dt > 1e-6; dt -= 0.0085) step(Math.min(dt, 0.0085));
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
    boxes = api.words?.() ?? [];
    ink = [...inkTo];
    glow = [...glowTo];
    cam.tilt = opt.tilt;
    cam.up = opt.height;
    cam.vt = cam.vu = 0;
    rise.r = 6000;
    hand.k = hand.v = 0;
    hand.on = false;
    lifts = [];
    now = bumps();

    if (opt.walk && w) {
      if (!man.on) {
        t = 0;
        setOff();
        man.fall = 1;
        man.r = 4.6;

        for (let i = 0; i < 3000 && !man.marks.length; i++) {
          t += 0.02;
          stride(0.02);
        }

        man.marks.forEach((mark) => {
          mark.t = 9;
        });

        man.rest = 1;
      }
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
    start();

    if (setup()) {
      ready = true;
      paint();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: LandScene = {
    words: null,
    start: null,
    left: null,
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

      cam.tilt = Math.min(0.15, opt.tilt);
      cam.up = 0;
      rise.r = 0;
      const point = api.start?.();

      if (point) {
        /* It begins under the point. */
        const [x, z] = touch(point.x, point.y);

        rise.x = x;
        rise.z = z;
      }

      paint();
      go();
    },

    lift(x, y, much = 1) {
      if (calm || !begun) return;
      const [a, b] = touch(x, y);
      lifts.push({ x: a, z: b, much, t: 0 });
      if (lifts.length > 4) lifts.shift();
      go();
    },

    colours() {
      const otherLook = look();

      rgb(otherLook.ink).forEach((n, i) => {
        inkTo[i] = n;
      });

      rgb(otherLook.glow).forEach((n, i) => {
        glowTo[i] = n;
      });

      if (!begun || calm) {
        ink = [...inkTo];
        glow = [...glowTo];
        paint();
      }
    },

    options(landOptions) {
      opt = landOptions;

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
      hand.sx = x;
      hand.sy = y;
      hand.on = free(x, y, 8);
    },

    leave() {
      hand.on = false;
    },

    press(x, y) {
      if (free(x, y, 8)) api.lift(x, y);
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
