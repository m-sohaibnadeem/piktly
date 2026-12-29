import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, whenBuilt } from '../../foundation/shader';

/**
 * A meadow of thousands of pen strokes. Every blade stands on its own: it bends in the wind, gives way to
 * a hand, and swings back.
 */
const BLADE = `
uniform vec2 uSize;
uniform float uT, uH, uScale, uGrow, uNight, uWind;
uniform vec2 uSeed;
uniform vec3 uStar;
uniform sampler2D uField;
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
float ground(float x, float z) {
  float A = min(46., 16. + uSize.x * .03);
  return uH + (uSize.y + 78. - uH) * pow(z, 1.45)
    + pow(1. - z, 1.3) * A * (sin(x * .0034 + .7) * .75 + sin(x * .0081 + 2.2 + z * 2.) * .33
    + sin(z * 6. + x * .005) * .4);
}
/* A blade: where it stands, how deep, and two numbers of its own. w above 1 is a flower, above 2 the one that
   lets go. */
struct Blade {
  vec2 at;
  float tall;
  float bend;
  float gust;
  float grow;
};
Blade blade(vec4 a) {
  Blade b;
  float r = fract(a.w);
  b.at = vec2(a.x, ground(a.x, a.y));
  vec2 far = (vec2(a.x, b.at.y) - uSeed) / vec2(uSize.x, uSize.y) * vec2(1., 1.5);
  float g = clamp(uGrow * 1.75 - length(far) - r * .22, 0., 1.);
  b.grow = 1. - pow(1. - g, 3.) * cos(g * 7.);
  b.tall = (9. + 104. * pow(a.y, 1.25)) * uScale * mix(.62, 1.18, a.z) * (a.w > 1. ? 1.32 : 1.) * b.grow;
  float front = noise(vec2(a.x * .0042 - uT * .34, a.y * 2.6 + uT * .06));
  b.gust = smoothstep(.34, .86, front) * uWind;
  vec4 f = texture(uField, vec2(a.x / uSize.x, a.y));
  b.bend = (r - .5) * .62 + .10 + b.gust * .86 + sin(uT * (2.1 + r) + a.x * .02 + r * 40.)
    * (.035 + .05 * b.gust) + f.x;
  b.tall *= 1. - .42 * clamp(f.z, 0., 1.);
  if (a.w > 2.) b.bend = uStar.x;
  b.bend = clamp(b.bend, -1.45, 1.45);
  return b;
}
`;

/** How a blade stands right now is worked out once, and not again for every corner of it. */
const NOW_V = `#version 300 es
precision highp float;
in vec4 aBlade;
out vec4 vAt;
out vec2 vHow;
${BLADE}
void main() {
  Blade b = blade(aBlade);
  vAt = vec4(b.at, b.tall, b.bend);
  vHow = vec2(b.gust, b.grow);
  gl_Position = vec4(0., 0., 0., 1.);
}
`;

const NOW_F = `#version 300 es
precision lowp float;
out vec4 o;
void main() {
  o = vec4(0.);
}
`;

const STANDS = `
uniform vec2 uSize;
uniform float uT, uScale, uNight;
uniform vec3 uStar;
in vec4 aNow;
in vec2 aHow;
struct Blade {
  vec2 at;
  float tall;
  float bend;
  float gust;
  float grow;
};
Blade blade(vec4 a) {
  return Blade(aNow.xy, aNow.z, aNow.w, aHow.x, aHow.y);
}
vec2 along(Blade b, float t) {
  return b.at + b.tall * vec2(b.bend * t * t, -(t - .34 * b.bend * b.bend * t * t));
}
vec2 way(Blade b, float t) {
  return normalize(vec2(2. * b.bend * t, -(1. - .68 * b.bend * b.bend * t)) + vec2(0., -1e-4));
}
`;

const GRASS_V = `#version 300 es
precision highp float;
in vec4 aBlade;
in vec2 aAt;
uniform float uDpr, uHalo;
out float vD;
out float vW;
out float vWarm;
${STANDS}
void main() {
  Blade b = blade(aBlade);
  float t = aAt.x;
  vec2 p = along(b, t);
  vec2 d = way(b, t);
  float z = aBlade.y;
  float ear = step(.86, aBlade.z) * step(aBlade.w, 1.) * smoothstep(.62, .82, t) * smoothstep(1.02, .9, t);
  float wide = mix(.62, 2.5, pow(z, 1.2)) * mix(1.18, .5, b.gust) * uScale;
  wide *= pow(1. - t * .97, .62) * (1. + ear * 2.4);
  if (aBlade.w > 1.) wide = mix(.6, 1.7, z) * uScale;
  wide *= uDpr * min(1., b.grow * 3.);
  float half_ = wide * .5 + uHalo * uDpr * mix(.5, 1.3, z) + 1.;
  p += vec2(-d.y, d.x) * aAt.y * half_ / uDpr + d * step(.99, t) * (uHalo + .5);
  vD = aAt.y * half_;
  vW = wide;
  vWarm = 0.;
  vec2 c = p / uSize * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0., b.grow < .004 ? 2. : 1.);
  if (b.grow < .004) gl_Position = vec4(3., 3., 0., 1.);
}
`;

const GRASS_F = `#version 300 es
precision highp float;
in float vD;
in float vW;
uniform vec3 uInk;
uniform float uDpr, uHalo;
out vec4 o;
void main() {
  float a = clamp(vW * .5 + uHalo * uDpr - abs(vD) + .5, 0., 1.) * min(1., vW + uHalo);
  o = vec4(uInk * a, a);
}
`;

const HEAD_V = `#version 300 es
precision highp float;
in vec4 aBlade;
in vec2 aAt;
uniform float uDpr, uHalo, uFly;
out vec2 vQ;
out float vR;
out float vOn;
out float vFly;
${STANDS}
void main() {
  Blade b = blade(aBlade);
  float z = aBlade.y;
  float r = mix(2.3, 12.5, pow(z, 1.1)) * uScale * mix(.8, 1.15, aBlade.z) * clamp(b.grow, 0., 1.2);
  if (aBlade.w > 2.) r *= uStar.y;
  vec2 tip = along(b, 1.);
  vec2 up = way(b, 1.);
  up = normalize(up + vec2(0., -.55));
  vec2 side = vec2(-up.y, up.x);
  float k = fract(aBlade.w) * 60.;
  vFly = uFly;
  vOn = 1.;
  if (uFly > .5) {
    float n = uNight;
    vec2 w = vec2(sin(uT * .43 + k) * 46. + sin(uT * .91 + k * 2.) * 17., -34. - 30. * sin(uT * .37 + k * 3.)
      - 60. * aBlade.z) * (.35 + z);
    tip += w * n * n;
    r = (9. + 9. * z) * uScale;
    vOn = n * (.35 + .65 * pow(.5 + .5 * sin(uT * (.9 + .5 * aBlade.z) + k * 5.), 2.)) * step(aBlade.w, 2.)
      * smoothstep(.5, 1., b.grow);
    up = vec2(0., -1.);
    side = vec2(1., 0.);
  }
  float room = 1.55 + (uHalo * 1.4 + 1.) / max(r, .5);
  vQ = aAt * room;
  vR = r * uDpr;
  vec2 p = tip + (side * aAt.x + up * aAt.y) * room * r;
  vec2 c = p / uSize * 2. - 1.;
  gl_Position = r < .2 ? vec4(3., 3., 0., 1.) : vec4(c.x, -c.y, 0., 1.);
}
`;

const HEAD_F = `#version 300 es
precision highp float;
in vec2 vQ;
in float vR;
in float vOn;
in float vFly;
uniform vec3 uInk, uGlow;
uniform float uNight, uHalo, uDpr;
out vec4 o;
/* One petal: an egg that stands on the stem and leans to one side. How far a place is outside of it. */
float petal(vec2 q, float lean, float wide, float high) {
  float c = cos(lean);
  float s = sin(lean);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  q.y -= high * .52 - .1;
  q.x /= wide * (1. + .35 * q.y);
  q.y /= high * .62;
  return (length(q) - 1.) * wide;
}
void main() {
  if (vFly > .5) {
    float d = length(vQ);
    float a = (exp(-d * d * 5.) * .42 + smoothstep(.26, .16, d)) * vOn;
    o = vec4(uGlow * a, a * .9);
    return;
  }
  float open = 1.12 - uNight * .94;
  float px = 1. / vR;
  float back = min(petal(vQ, .82 * open, .46, 1.12), petal(vQ, -.82 * open, .46, 1.12));
  float front = min(petal(vQ, .32 * open, .47, 1.24), petal(vQ, -.32 * open, .47, 1.24));
  float mid = petal(vQ, 0., .5, 1.02);
  float all = min(min(back, front), mid);
  if (uHalo > .0) {
    float a = clamp((uHalo * uDpr * 1.1 - all * vR) + .5, 0., 1.);
    o = vec4(a);
    return;
  }
  float big = smoothstep(5., 13., vR);
  float ink = clamp(-all / px + .5, 0., 1.);
  float slit = max(max(clamp(1.05 - abs(front) / px, 0., 1.) * step(mid, 9.),
    clamp(1.05 - abs(mid) / px, 0., 1.)) * .95, 0.);
  float a = atan(vQ.x, vQ.y + .5);
  float hair = clamp(.8 - abs(fract(a * 6.5) - .5) / (fwidth(a * 6.5) + 1e-4), 0., 1.)
    * smoothstep(.15, .75, length(vQ + vec2(0., .1))) * .4;
  ink *= 1. - max(slit, hair) * big;
  vec3 c = mix(uGlow, mix(uInk, uGlow, .18), uNight);
  o = vec4(c * ink, ink);
}
`;

export type MeadowOptions = {
  /** Where the meadow begins, from 0 to 1. */
  level: number;
  /** How tall it is. 1 is as it comes. */
  size: number;
  /** How many flowers stand in it. 1 is as it comes. */
  flowers: number;
  /** How strong the wind is. 1 is as it comes. */
  wind: number;
  /** Where the one flower stands that can let go of its light, from 0 to 1. */
  star?: number;
};

export type MeadowScene = Scene<MeadowOptions> & {
  grow: (from?: { x: number; y: number }) => void;
  send: (to: { x: number; y: number; r: number }, there: () => void) => void;
};

type Spring = { x: number; v: number };
const FX = 72;
const FZ = 20;
const ROWS = 30;

/** A small blade needs fewer pieces to be as round. */
const SEGS = [8, 6, 4];

/** Flowers stand together. */
const patch = (x: number, y: number) =>
  0.5 + 0.5 * Math.sin(x * 5.3 + y * 1.9 + 1) * Math.cos(x * 2.1 - y * 2.7);

const chance = (count: number) => {
  const s = Math.sin(count * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createMeadow(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: MeadowOptions,
): MeadowScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });

  if (!gl) return null;
  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [
      build(gl, GRASS_V, GRASS_F),
      build(gl, HEAD_V, HEAD_F),
      build(gl, NOW_V, NOW_F, [], ['vAt', 'vHow']),
    ];
  };

  const NAMES = [
    'uSize',
    'uDpr',
    'uT',
    'uH',
    'uScale',
    'uGrow',
    'uNight',
    'uWind',
    'uSeed',
    'uStar',
    'uField',
    'uHalo',
    'uInk',
    'uGlow',
    'uFly',
  ];

  type Prog = {
    p: WebGLProgram;
    at: Record<string, WebGLUniformLocation | null>;
    vao: WebGLVertexArrayObject;
    blade: number;
    now: number;
    how: number;
  };

  let grass: Prog;
  let head: Prog;
  let nowP: Prog;
  let grassNow: WebGLBuffer;
  let headsNow: WebGLBuffer;
  let kept: WebGLTransformFeedback;
  let total = 0;
  let tops = 0;
  let blades: WebGLBuffer;
  let heads: WebGLBuffer;
  let field: WebGLTexture;

  const make = (
    one: number,
    shape: Float32Array | null,
    data: WebGLBuffer,
    now?: WebGLBuffer,
  ): Prog | null => {
    const program = built[one];
    if (!holds(gl, program)) return null;
    const at: Prog['at'] = {};
    for (const name of NAMES) at[name] = gl.getUniformLocation(program, name);
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);

    if (shape) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
      const attribLocation = gl.getAttribLocation(program, 'aAt');
      gl.enableVertexAttribArray(attribLocation);
      gl.vertexAttribPointer(attribLocation, 2, gl.FLOAT, false, 0, 0);
    }

    const blade = gl.getAttribLocation(program, 'aBlade');
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.enableVertexAttribArray(blade);
    gl.vertexAttribPointer(blade, 4, gl.FLOAT, false, 0, 0);
    if (shape) gl.vertexAttribDivisor(blade, 1);
    const at1 = gl.getAttribLocation(program, 'aNow');
    const how = gl.getAttribLocation(program, 'aHow');

    if (now) {
      gl.bindBuffer(gl.ARRAY_BUFFER, now);

      for (const [l, n, off] of [
        [at1, 4, 0],
        [how, 2, 16],
      ])
        if (l >= 0) {
          gl.enableVertexAttribArray(l);
          gl.vertexAttribPointer(l, n, gl.FLOAT, false, 24, off);
          gl.vertexAttribDivisor(l, 1);
        }
    }

    gl.bindVertexArray(null);
    return { p: program, at, vao, blade, now: at1, how };
  };

  const setup = () => {
    blades = gl.createBuffer()!;
    heads = gl.createBuffer()!;
    grassNow = gl.createBuffer()!;
    headsNow = gl.createBuffer()!;
    kept = gl.createTransformFeedback()!;
    const strip: number[] = [];
    for (const seg of SEGS) for (let i = 0; i <= seg; i++) strip.push(i / seg, -1, i / seg, 1);
    const g = make(0, new Float32Array(strip), blades, grassNow);
    const q = make(1, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), heads, headsNow);
    const n = make(2, null, blades);
    if (!g || !q || !n) return false;
    grass = g;
    head = q;
    nowP = n;
    field = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, field);

    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, FX, FZ, 0, gl.RGBA, gl.FLOAT, cells);
    gl.enable(gl.BLEND);
    return true;
  };

  /** Push, its speed, how far it is pressed down, and that speed. */
  const cells = new Float32Array(FX * FZ * 4);

  let opt = options;
  let w = 0;
  let h = 0;
  let t = 30;
  let raf = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let begun = false;
  let ready = false;
  let night = 0;
  let awakeField = 0;
  const rows: { from: number; n: number; hf: number; hn: number; seg: number }[] = [];
  const S = { grow: 0, night: { x: 0, v: 0 } as Spring };
  const seed = { x: 0, y: 0 };

  const star = {
    bend: { x: 0.3, v: 0 } as Spring,
    size: { x: 1, v: 0 } as Spring,
    x: 0,
    z: 0.42,
    held: true,
  };

  const hand = { x: 0, y: 0, vx: 0, vy: 0, at: 0, on: false };

  const fly = {
    on: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 0,
    age: 0,
    to: { x: 0, y: 0, r: 0 },
    there: null as (() => void) | null,
  };

  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  const H = () => h * opt.level;
  const scale = () => opt.size * Math.min(1.15, Math.max(0.62, (h - H()) / 330));

  const ground = (x: number, z: number) => {
    const A = Math.min(46, 16 + w * 0.03);

    return (
      H() +
      (h + 78 - H()) * z ** 1.45 +
      (1 - z) ** 1.3 *
        A *
        (Math.sin(x * 0.0034 + 0.7) * 0.75 +
          Math.sin(x * 0.0081 + 2.2 + z * 2) * 0.33 +
          Math.sin(z * 6 + x * 0.005) * 0.4)
    );
  };

  const tall = (z: number) => (9 + 104 * z ** 1.25) * scale();

  const sow = () => {
    if (!ready) return;
    const out: number[] = [];
    const top: number[] = [];
    rows.length = 0;
    let n = 0;
    const s = scale();
    star.x = w * (opt.star ?? 0.5);

    for (let r = 0; r < ROWS; r++) {
      const from = out.length / 4;
      const hf = top.length / 4;
      const step = (1.7 + 5 * (r / ROWS) ** 1.1) * Math.max(0.8, s);

      for (let x = -50 + step * chance(r); x < w + 50; x += step) {
        n++;
        const z = Math.min(1, (r + chance(n)) / ROWS);
        out.push(x + (chance(n + 0.3) - 0.5) * step * 1.6, z, chance(n + 0.5), chance(n + 0.7) * 0.998);

        if (
          chance(n * 1.7 + 0.9) <
            (0.0035 + 0.02 * (r / ROWS)) *
              opt.flowers *
              (0.25 + 2.2 * patch(x / Math.max(300, w * 0.4), r / 9) ** 2) &&
          z > 0.05
        ) {
          const values = [x + chance(n + 0.2) * step, z, chance(n + 0.4), 1 + chance(n + 0.6) * 0.998];
          out.push(...values);
          top.push(...values);
        }
      }

      if (opt.star !== undefined && star.z >= r / ROWS && star.z < (r + 1) / ROWS) {
        const values = [star.x, star.z, 0.9, 2.5];
        out.push(...values);
        top.push(...values);
      }

      rows.push({
        from,
        n: out.length / 4 - from,
        hf,
        hn: top.length / 4 - hf,
        seg: tall((r + 1) / ROWS) < 14 ? 2 : tall((r + 1) / ROWS) < 32 ? 1 : 0,
      });
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, blades);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, heads);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(top), gl.STATIC_DRAW);
    total = out.length / 4;
    tops = top.length / 4;

    for (const [buffer, n] of [
      [grassNow, total],
      [headsNow, tops],
    ] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, n) * 24, gl.DYNAMIC_COPY);
    }
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    gl.viewport(0, 0, W, T);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, field);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FX, FZ, gl.RGBA, gl.FLOAT, cells);

    for (const q of [grass, head, nowP]) {
      gl.useProgram(q.p);
      gl.uniform2f(q.at.uSize, w, h);
      gl.uniform1f(q.at.uDpr, f);
      gl.uniform1f(q.at.uT, t);
      gl.uniform1f(q.at.uH, H());
      gl.uniform1f(q.at.uScale, scale());
      gl.uniform1f(q.at.uGrow, S.grow);
      gl.uniform1f(q.at.uNight, S.night.x);
      gl.uniform1f(q.at.uWind, opt.wind);
      gl.uniform2f(q.at.uSeed, seed.x, seed.y);
      gl.uniform3f(q.at.uStar, star.bend.x, Math.max(0, star.size.x), 0);
      gl.uniform1i(q.at.uField, 0);
      gl.uniform3fv(q.at.uInk, ink);
      gl.uniform3fv(q.at.uGlow, glow);
    }

    /* How every blade stands. */
    gl.useProgram(nowP.p);

    gl.bindVertexArray(nowP.vao);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, kept);

    for (const [from, to, n] of [
      [blades, grassNow, total],
      [heads, headsNow, tops],
    ] as const)
      if (n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, from);
        gl.vertexAttribPointer(nowP.blade, 4, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, to);
        gl.beginTransformFeedback(gl.POINTS);
        gl.drawArrays(gl.POINTS, 0, n);
        gl.endTransformFeedback();
      }

    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.disable(gl.RASTERIZER_DISCARD);

    const place = (q: Prog, buffer: WebGLBuffer, now: WebGLBuffer, from: number) => {
      gl.useProgram(q.p);
      gl.bindVertexArray(q.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(q.blade, 4, gl.FLOAT, false, 0, from * 16);
      gl.bindBuffer(gl.ARRAY_BUFFER, now);
      gl.vertexAttribPointer(q.now, 4, gl.FLOAT, false, 24, from * 24);
      if (q.how >= 0) gl.vertexAttribPointer(q.how, 2, gl.FLOAT, false, 24, from * 24 + 16);
    };

    const draw = (q: Prog, count: number, first: number, verts: number, halo: number) => {
      gl.uniform1f(q.at.uHalo, halo);

      if (halo) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, first, verts, count);
    };

    for (const row of rows) {
      const first = SEGS.slice(0, row.seg).reduce((sum, count) => sum + count * 2 + 2, 0);
      const verts = SEGS[row.seg] * 2 + 2;
      place(grass, blades, grassNow, row.from);
      draw(grass, row.n, first, verts, 1.5);
      draw(grass, row.n, first, verts, 0);

      if (row.hn) {
        place(head, heads, headsNow, row.hf);
        gl.uniform1f(head.at.uFly, 0);
        draw(head, row.hn, 0, 4, 1.5);
        draw(head, row.hn, 0, 4, 0);
      }
    }

    const last1 = rows[rows.length - 1];

    if (S.night.x > 0.01 && last1) {
      place(head, heads, headsNow, 0);
      gl.uniform1f(head.at.uFly, 1);
      draw(head, last1.hf + last1.hn, 0, 4, 0);
      gl.uniform1f(head.at.uFly, 0);
    }

    gl.bindVertexArray(null);

    if (point) {
      point.style.display = fly.on ? '' : 'none';

      if (fly.on) {
        const sp = Math.min(0.35, Math.hypot(fly.vx, fly.vy) / 2600);
        point.style.transform = `translate(${fly.x.toFixed(1)}px, ${fly.y.toFixed(1)}px) rotate(${Math.atan2(fly.vy, fly.vx).toFixed(2)}rad) scale(${(fly.r * (1 + sp)).toFixed(2)}, ${(fly.r * (1 - sp * 0.6)).toFixed(2)})`;
      }
    }
  };

  const point =
    canvas.nextElementSibling instanceof HTMLElement && canvas.nextElementSibling.hasAttribute('data-point')
      ? canvas.nextElementSibling
      : null;

  const pull = (spring: Spring, to: number, k: number, d: number, dt: number) => {
    spring.v += ((to - spring.x) * k - spring.v * d) * dt;
    spring.x += spring.v * dt;
  };

  const tip = () => {
    const L = tall(star.z) * (0.62 + 0.56 * 0.9) * 1.32;
    const b = star.bend.x;
    return { x: star.x + L * b, y: ground(star.x, star.z) - L * (1 - 0.34 * b * b) };
  };

  const push = (
    x: number,
    y: number,
    run: (dx: number, dy: number, i: number, z: number) => void,
    wide: number,
  ) => {
    for (let j = 0; j < FZ; j++) {
      const z = (j + 0.5) / FZ;
      const mid = ground(x, z) - tall(z) * 0.55;
      const dy = (mid - y) / (18 + tall(z) * 0.6);
      if (Math.abs(dy) > 2.4) continue;
      const reach = wide * (0.55 + z);

      for (let i = 0; i < FX; i++) {
        const dx = (((i + 0.5) / FX) * w - x) / reach;
        if (Math.abs(dx) < 3) run(dx, dy, (j * FX + i) * 4, z);
      }
    }

    awakeField = 3;
  };

  const step = (dt: number) => {
    S.grow = Math.min(1.2, S.grow + dt * (0.24 + S.grow * 0.55));
    pull(S.night, night, 14, 7.5, dt);
    const k = 1 - Math.exp(-dt * 6);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k;
      glow[i] += (glowTo[i] - glow[i]) * k;
    }

    if (hand.on) {
      const distance = Math.hypot(hand.vx, hand.vy);

      if (distance > 8)
        push(
          hand.x,
          hand.y,
          (dx, dy, i) => {
            const near = Math.exp(-dx * dx - dy * dy);

            cells[i + 1] +=
              near *
              (Math.max(-9, Math.min(9, hand.vx * 0.016)) +
                Math.sign(dx || 1) * Math.min(4, distance * 0.008)) *
              dt *
              9;

            cells[i + 3] += near * Math.min(3, distance * 0.006) * dt * 5;
          },
          62,
        );

      hand.vx *= 1 - Math.min(1, dt * 9);
      hand.vy *= 1 - Math.min(1, dt * 9);
    }

    if (awakeField > 0) {
      awakeField -= dt;

      for (let i = 0; i < cells.length; i += 4) {
        cells[i + 1] += (-cells[i] * 46 - cells[i + 1] * 3.1) * dt;
        cells[i] = Math.max(-1.3, Math.min(1.3, cells[i] + cells[i + 1] * dt));
        cells[i + 3] += (-cells[i + 2] * 40 - cells[i + 3] * 9) * dt;
        cells[i + 2] = Math.max(0, Math.min(1, cells[i + 2] + cells[i + 3] * dt));
      }

      if (awakeField <= 0) cells.fill(0);
    }

    pull(star.bend, (star.held ? 0.42 : 0.2) + 0.07 * Math.sin(t * 1.3), 34, star.held ? 6 : 2.6, dt);
    pull(star.size, star.held ? 1 : 0, 220, 26, dt);

    if (fly.on) {
      fly.age += dt;
      const near = Math.min(1, fly.age / 1.5);
      const kk = 3 + 60 * near * near * near;
      const d = 2.2 + 13 * near;
      const loose = (1 - near) ** 1.5;
      fly.vx += ((fly.to.x - fly.x) * kk - fly.vx * d + loose * 760 * Math.cos(fly.age * 4.6)) * dt;

      fly.vy +=
        ((fly.to.y - fly.y) * kk - fly.vy * d - loose * 260 + loose * 420 * Math.sin(fly.age * 5.4)) * dt;

      fly.x += fly.vx * dt;
      fly.y += fly.vy * dt;
      fly.r += (fly.to.r - fly.r) * Math.min(1, dt * 3);

      if (
        near === 1 &&
        Math.hypot(fly.to.x - fly.x, fly.to.y - fly.y) < 0.8 &&
        Math.hypot(fly.vx, fly.vy) < 14
      ) {
        fly.on = false;
        fly.there?.();
        fly.there = null;
      }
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
    t += dt;
    for (; dt > 0; dt -= 0.008) step(Math.min(dt, 0.008));
    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && ready && on && !calm && !dead) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  const rest = () => {
    S.grow = 1.2;
    S.night.x = night;
    S.night.v = 0;
    ink = [...inkTo];
    glow = [...glowTo];
    cells.fill(0);

    if (fly.on) {
      fly.on = false;
      fly.there?.();
      fly.there = null;
    }

    star.size.x = star.held ? 1 : 0;
    paint();
  };

  start();

  const stop = whenBuilt(gl, built, () => {
    if (!setup()) {
      canvas.parentElement?.setAttribute('data-plain', '');
      return;
    }

    ready = true;
    sow();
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
      sow();
      paint();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: MeadowScene = {
    size(a, b) {
      if (a === w && b === h) return;
      w = a;
      h = b;
      sow();

      if (calm && begun) rest();
      else paint();
    },

    begin() {
      api.grow();
    },

    /** The meadow spreads from this place, where a seed fell. */
    grow(from) {
      seed.x = from?.x ?? w * 0.5;
      seed.y = from?.y ?? H() + (h - H()) * 0.35;
      begun = true;
      star.held = true;
      star.size.x = 1;

      if (calm) {
        rest();
        return;
      }

      S.grow = 0;
      paint();
      go();
    },

    /** The light of the one flower goes to a place, and its stem springs up. */
    send(to, there) {
      star.held = false;

      if (calm || !on) {
        star.size.x = 0;
        there();
        paint();
        return;
      }

      const spot = tip();
      star.bend.v = -4.6;
      Object.assign(fly, { on: true, x: spot.x, y: spot.y - 5, vx: 90, vy: -230, r: 5.5, age: 0, to, there });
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

      night = otherLook.night ? 1 : 0;

      if (!begun || calm) {
        ink = [...inkTo];
        glow = [...glowTo];
        S.night.x = night;
        paint();
      }
    },

    options(meadowOptions) {
      opt = meadowOptions;
      if (w) sow();
      paint();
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

    /** A puff of air. */
    press(x, y) {
      if (calm || y < H() - 60) return;

      push(
        x,
        y,
        (dx, dy, i) => {
          const d = Math.hypot(dx, dy);
          cells[i + 1] += Math.sign(dx || 1) * 11 * Math.exp(-d * 0.9) * Math.min(1, Math.abs(dx) * 3);
          cells[i + 3] += 9 * Math.exp(-d * d * 1.6);
        },
        95,
      );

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
