import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, whenBuilt } from '../../foundation/shader';
import { PICTURES } from './pictures';

/**
 * A sky as it is printed in an old atlas: dots by brightness, a band of fine dots, and thin circles around
 * one point. All of it turns around that point.
 */
const TURN = `
uniform vec2 uSize;
uniform vec2 uPole;
uniform float uDpr, uScale, uGrow, uFade;
uniform vec4 uBox[8];
uniform int uBoxes;
float clear(vec2 p) {
  float k = 1.;
  for (int i = 0; i < 8; i++) {
    if (i >= uBoxes) break;
    vec4 b = uBox[i];
    vec2 d = max(b.xy - p, p - b.xy - b.zw);
    k = min(k, smoothstep(2., 30., max(d.x, d.y)));
  }
  float far = length(p - uPole);
  return k * smoothstep(0., 90., uGrow - far) * (1. - smoothstep(uSize.y * (1. - uFade), uSize.y, p.y));
}
vec4 put(vec2 p) {
  return vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const STAR_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aStar;
uniform float uPhi, uT;
out vec2 vP;
flat out float vS;
flat out float vRay;
flat out float vA;
${TURN}
void main() {
  float a = aStar.y + uPhi;
  vec2 c = uPole + aStar.x * uScale * vec2(cos(a), sin(a));
  float big = step(1.55, aStar.z);
  float tw = sin(uT * (.7 + aStar.w * 1.6) + aStar.w * 40.);
  float s = aStar.z * mix(1., .88 + .12 * tw, big);
  float ray = big * (s * 3.1 + 2.) * (.86 + .3 * tw);
  float e = max(s, ray) + 1.5;
  vP = aAt * e;
  vS = s;
  vRay = ray;
  vA = clear(c) * mix(.62 + .38 * aStar.w, 1., big);
  vec2 lim = uSize + e;
  if (vA < .01 || c.x < -e || c.y < -e || c.x > lim.x || c.y > lim.y) {
    gl_Position = vec4(2., 2., 0., 1.);
    return;
  }
  gl_Position = put(c + vP);
}
`;

const STAR_F = `#version 300 es
precision highp float;
in vec2 vP;
flat in float vS;
flat in float vRay;
flat in float vA;
uniform vec3 uInk;
uniform float uDpr;
out vec4 o;
void main() {
  float a = clamp((vS - length(vP)) * uDpr + .5, 0., 1.) * min(1., vS * uDpr * 1.4);
  if (vRay > 0.) {
    vec2 q = abs(vP);
    float w = .95;
    float r1 = clamp((w * (1. - q.y / vRay) - q.x) * uDpr + .5, 0., 1.) * step(q.y, vRay);
    float r2 = clamp((w * (1. - q.x / vRay) - q.y) * uDpr + .5, 0., 1.) * step(q.x, vRay);
    a = max(a, max(r1, r2));
  }
  a *= vA;
  o = vec4(uInk * a, a);
}
`;

const TRAIL_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aStar;
uniform float uPhi, uTrail;
out float vD;
out float vW;
out float vA;
${TURN}
void main() {
  float a = aStar.y + uPhi - uTrail * aAt.x;
  float r = aStar.x * uScale;
  vec2 n = vec2(cos(a), sin(a));
  float w = min(aStar.z, 1.5) * .62 * (1. - aAt.x * .8);
  float e = w + 1. / uDpr;
  vec2 c = uPole + r * n;
  vec2 p = c + n * aAt.y * e;
  vD = aAt.y * e;
  vW = w;
  float run = abs(uTrail) * r;
  vA = clear(c) * smoothstep(1.5, 9., run) * (1. - aAt.x) * mix(.45, 1., smoothstep(.7, 1.6, aStar.z));
  gl_Position = put(p);
}
`;

const TRAIL_F = `#version 300 es
precision highp float;
in float vD;
in float vW;
in float vA;
uniform vec3 uInk;
uniform float uDpr;
out vec4 o;
void main() {
  float a = clamp((vW - abs(vD)) * uDpr + .5, 0., 1.) * min(1., vW * uDpr * 2.) * vA;
  o = vec4(uInk * a, a);
}
`;

const CHART_V = `#version 300 es
precision highp float;
in vec2 aAt;
out vec2 vP;
uniform vec2 uSize;
void main() {
  vP = (aAt * .5 + .5) * uSize;
  gl_Position = vec4(aAt.x, -aAt.y, 0., 1.);
}
`;

const CHART_F = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec3 uInk;
uniform float uPhi;
out vec4 o;
${TURN}
const float PI = 3.14159265;
float line(float d, float w) {
  return clamp((w * .5 - abs(d)) * uDpr + .5, 0., 1.) * min(1., w * uDpr);
}
void main() {
  vec2 q = vP - uPole;
  float r = length(q) / uScale;
  float a = atan(q.y, q.x) - uPhi;
  float n = r / 170.;
  float k = floor(n + .5);
  float d = (n - k) * 170. * uScale;
  float ink = 0.;
  if (k > 0.) {
    float dash = 2. * PI / (floor(k * 170. * PI / 9.) * 2.);
    float on = clamp((abs(fract(a / dash) - .5) - .22) * dash * r * uScale * uDpr + .5, 0., 1.);
    ink = line(d, .8) * (abs(k - 2.) < .5 ? 1. : on);
  }
  /* One of them is divided into degrees. */
  float b = r - 340.;
  if (b > 0. && b < 15.) {
    float deg = a * 180. / PI;
    float five = abs(fract(deg / 5. + .5) - .5) * 5.;
    float one = abs(fract(deg + .5) - .5);
    float px = PI / 180. * r * uScale;
    ink = max(ink, b < 6. ? line(one * px, .8) : line(five * px, .8) * step(b, 11.));
  }
  if (k < 3.) ink = max(ink, line((r - 355.) * uScale, .8));
  /* and lines go out of the middle, one for every hour of two. */
  float h = a * 6. / PI;
  float e = abs(fract(h + .5) - .5) * PI / 6. * r * uScale;
  ink = max(ink, line(e, .8) * smoothstep(100., 170., r) * .7 * step(.5, fract(r / 12.)));
  ink *= .34 * clear(vP);
  if (ink < .004) discard;
  o = vec4(uInk * ink, ink);
}
`;

const LINE_V = `#version 300 es
precision highp float;
in vec2 aAt;
in vec4 aStar;
in vec4 aMore;
uniform vec2 uSize;
uniform float uDpr;
out vec2 vP;
out float vL;
out float vW;
out float vThin;
out float vWarm;
out float vA;
void main() {
  vec2 a = aStar.xy;
  vec2 b = aStar.zw;
  vec2 d = b - a;
  float l = length(d);
  d = l < .001 ? vec2(1., 0.) : d / l;
  float w = aMore.x + 1.5;
  float x = mix(-w, l + w, aAt.x * .5 + .5);
  vP = vec2(x, aAt.y * w);
  vL = l;
  vW = aMore.x;
  vThin = aMore.y;
  vWarm = aMore.z;
  vA = aMore.w;
  vec2 p = a + d * x + vec2(-d.y, d.x) * vP.y;
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const LINE_F = `#version 300 es
precision highp float;
in vec2 vP;
in float vL;
in float vW;
in float vThin;
in float vWarm;
in float vA;
uniform vec3 uInk, uGlow;
uniform float uDpr;
out vec4 o;
void main() {
  float x = clamp(vP.x, 0., vL);
  float w = vW * .5 * mix(1., x / max(vL, .001), vThin);
  float a = clamp((w - length(vec2(vP.x - x, vP.y))) * uDpr + .5, 0., 1.) * min(1., w * 2. * uDpr) * vA;
  o = vec4(mix(uInk, uGlow, vWarm) * a, a);
}
`;

export type Box = { x: number; y: number; w: number; h: number };

export type NightOptions = {
  /** The middle of it all, from 0 to 1. */
  x: number;
  y: number;
  /** How far it is turned, in degrees. */
  turn: number;
  /** Whether the wandering star has a colour of its own. */
  one: boolean;
  /** The circles of the atlas. */
  chart: boolean;
  /** Lines from star to star. */
  pictures: boolean;
  /** How much of it fades at the foot. */
  fade: number;
};

export type NightScene = Scene<NightOptions> & {
  pole: (() => { x: number; y: number } | null) | null;
  words: (() => Box[]) | null;
  solid: (() => Box[]) | null;
  push: (by: number) => void;
  shoot: (x?: number, y?: number) => void;
};

type P = [number, number];
type Pic = { r: number; a: number; at: P[]; len: number[]; all: number; p: number; q: number; on: boolean };
type Shot = { x: number; y: number; vx: number; vy: number; age: number; life: number };
const FAR = 1750;
const SEG = 22;

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The sky is the same one every time. */
const heaven = () => {
  const rnd = dice(7);
  const names = Object.values(PICTURES) as P[][];
  const pics: Pic[] = [];
  const stars: number[] = [];
  const near: P[] = [];
  let n = 0;

  for (let i = 0; i < 900 && pics.length < 70; i++) {
    const a = rnd() * 6.2832;
    const r = 150 + (FAR - 150) * Math.sqrt(rnd());
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);

    if (pics.some((pic) => Math.hypot(pic.r * Math.cos(pic.a) - x, pic.r * Math.sin(pic.a) - y) < 285))
      continue;

    const k = 1.15 + rnd() * 0.35;
    const at = names[n++ % names.length].map((item) => [x + item[0] * k, y + item[1] * k] as P);
    const len = [0];

    for (let j = 1; j < at.length; j++)
      len.push(len[j - 1] + Math.hypot(at[j][0] - at[j - 1][0], at[j][1] - at[j - 1][1]));

    pics.push({ r, a, at, len, all: len[len.length - 1], p: 0, q: 0, on: false });
  }

  const put = (x: number, y: number, s: number) => stars.push(Math.hypot(x, y), Math.atan2(y, x), s, rnd());

  for (const pic of pics)
    for (const [x, y] of pic.at)
      if (!near.some((item) => Math.hypot(item[0] - x, item[1] - y) < 2)) {
        near.push([x, y]);
        put(x, y, 1.6 + rnd() * 0.75);
      }

  const cell = new Map<string, P[]>();

  for (const item of near) {
    const key = `${Math.floor(item[0] / 40)},${Math.floor(item[1] / 40)}`;
    cell.set(key, [...(cell.get(key) ?? []), item]);
  }

  const free = (x: number, y: number, d: number) => {
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const item of cell.get(`${Math.floor(x / 40) + i},${Math.floor(y / 40) + j}`) ?? [])
          if (Math.hypot(item[0] - x, item[1] - y) < d) return false;

    return true;
  };

  const area = Math.PI * FAR * FAR;

  const any = (): P => {
    const a = rnd() * 6.2832;
    const r = FAR * Math.sqrt(rnd());
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  for (let i = 0; i < area / 21000; i++) {
    const [x, y] = any();
    if (free(x, y, 22)) put(x, y, 1.56 + 1.3 * rnd() ** 3);
  }

  for (let i = 0; i < area / 2700; i++) {
    const [x, y] = any();
    if (free(x, y, 7)) put(x, y, 0.45 + 0.75 * rnd() ** 2);
  }

  const bright = stars.length / 4;

  /* The band across it, with a dark seam. */
  for (let i = 0; i < 21000; i++) {
    const l = (rnd() * 2 - 1) * FAR;
    const distance = Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * Math.cos(6.2832 * rnd());
    const mid = 250 + 70 * Math.sin(l / 310) + 30 * Math.sin(l / 97);
    const wide = 78 + 34 * Math.sin(l / 230 + 1);
    const seam = 14 * Math.sin(l / 83) + 8;

    if (
      Math.abs(distance * wide - seam) < 13 + 9 * Math.sin(l / 61) ||
      Math.sin(l / 47 + distance * 2) * Math.sin(l / 131) > 0.62
    )
      continue;

    const y = mid + distance * wide;
    const c = 0.86;
    const s = -0.51;
    const X = l * c - y * s;
    const Y = l * s + y * c;
    if (free(X, Y, 6)) put(X, Y, 0.4 + 0.5 * rnd() ** 3);
  }

  return { pics, stars: new Float32Array(stars), bright };
};

let kept: ReturnType<typeof heaven> | null = null;

export function createNight(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: NightOptions,
): NightScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });

  if (!gl) return null;
  kept ??= heaven();
  const { stars, bright } = kept;
  const pics = kept.pics.map((pic) => ({ ...pic }));
  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [
      build(gl, STAR_V, STAR_F),
      build(gl, TRAIL_V, TRAIL_F),
      build(gl, CHART_V, CHART_F),
      build(gl, LINE_V, LINE_F),
    ];
  };

  type Prog = {
    p: WebGLProgram;
    at: Record<string, WebGLUniformLocation | null>;
    vao: WebGLVertexArrayObject;
    data: WebGLBuffer | null;
  };

  let starP: Prog;
  let trailP: Prog;
  let chartP: Prog;
  let lineP: Prog;
  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const strip = new Float32Array((SEG + 1) * 4);
  for (let i = 0; i <= SEG; i++) strip.set([i / SEG, -1, i / SEG, 1], i * 4);

  const make = (one: number, shape: Float32Array, data: WebGLBuffer | null, more = false): Prog | null => {
    const program = built[one];
    if (!holds(gl, program)) return null;
    const at: Prog['at'] = {};

    for (const key of [
      'uSize',
      'uPole',
      'uDpr',
      'uScale',
      'uGrow',
      'uFade',
      'uBox',
      'uBoxes',
      'uPhi',
      'uT',
      'uTrail',
      'uInk',
      'uGlow',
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
      const st = more ? 32 : 16;

      for (const [key, off] of [
        ['aStar', 0],
        ['aMore', 16],
      ] as const) {
        const l = gl.getAttribLocation(program, key);
        if (l < 0) continue;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 4, gl.FLOAT, false, st, off);
        gl.vertexAttribDivisor(l, 1);
      }
    }

    gl.bindVertexArray(null);
    return { p: program, at, vao, data };
  };

  const setup = () => {
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
    const a = make(0, quad, buffer);
    const b = make(1, strip, buffer);
    const c = make(2, quad, null);
    const e = make(3, quad, gl.createBuffer(), true);
    if (!a || !b || !c || !e) return false;
    starP = a;
    trailP = b;
    chartP = c;
    lineP = e;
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
  const phi = { x: 0, v: 0, tail: 0 };
  let drift = 0;
  let extra = 0;
  let grow = 0;
  const pole = { x: 0, y: 0, set: false };
  let boxes: Box[] = [];
  let front: Box[] = [];
  let shots: Shot[] = [];
  let next = 6;
  const hand = { x: 0, y: 0, on: false };

  /** The one that wanders: it sits on a star, flies to the next picture, and draws it. */
  const nib = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 0,
    on: false,
    pic: null as Pic | null,
    fly: false,
    wait: 0,
    tail: [] as P[],
  };

  const size = () => Math.max(0.66, Math.min(1, w / 860));
  const goal = () => drift + extra + (opt.turn * Math.PI) / 180;

  const where = (x: number, y: number, a = phi.x): P => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = size();
    return [pole.x + (x * c - y * s) * k, pole.y + (x * s + y * c) * k];
  };

  const along = (pic: Pic, u: number): P => {
    const l = u * pic.all;
    let i = 1;
    while (i < pic.len.length - 1 && pic.len[i] < l) i++;
    const k = Math.max(0, Math.min(1, (l - pic.len[i - 1]) / (pic.len[i] - pic.len[i - 1])));

    return where(
      pic.at[i - 1][0] + (pic.at[i][0] - pic.at[i - 1][0]) * k,
      pic.at[i - 1][1] + (pic.at[i][1] - pic.at[i - 1][1]) * k,
    );
  };

  const spot = (pic: Pic) => where(pic.r * Math.cos(pic.a), pic.r * Math.sin(pic.a), goal());

  /** The same as in the shaders: nothing is drawn over words. */
  const free = (x: number, y: number) => {
    let k = 1;

    for (const box of boxes) {
      const u = Math.max(
        0,
        Math.min(1, (Math.max(box.x - x, x - box.x - box.w, box.y - y, y - box.y - box.h) - 2) / 28),
      );

      k = Math.min(k, u * u * (3 - 2 * u));
    }

    return k;
  };

  /** Whether all of it can be seen. */
  const open = (pic: Pic) => {
    const [x, y] = spot(pic);
    const m = 62 * size() * 1.4;

    return (
      x > m &&
      x < w - m &&
      y > m &&
      y < h * (1 - opt.fade * 0.6) - m &&
      ![...boxes, ...front].some(
        (box) => x > box.x - m && x < box.x + box.w + m && y > box.y - m && y < box.y + box.h + m,
      )
    );
  };

  const choose = () => {
    let best: Pic | null = null;
    let far = Infinity;

    if (hand.on) {
      for (const pic of pics) {
        const [x, y] = spot(pic);
        const d = Math.hypot(x - hand.x, y - hand.y);

        if (d < Math.min(far, 150 * size()) && open(pic)) {
          far = d;
          best = pic;
        }
      }

      return best;
    }

    const all = pics.filter((pic) => pic !== nib.pic && open(pic));
    if (!all.length) return null;

    /* Not the one next to it, and not always the same. */
    return all[Math.floor(Math.random() * all.length)];
  };

  const leaveFor = (pic: Pic) => {
    /* From wherever it is. */
    if (nib.pic) nib.pic.on = false;

    nib.pic = pic;
    pic.on = true;
    pic.p = pic.q = 0;
    nib.fly = true;
    nib.tail = [];

    if (!nib.on) {
      nib.on = true;
      const [x, y] = along(pic, 0);
      const angle = Math.atan2(pole.y - y, pole.x - x);
      nib.x = pole.x;
      nib.y = pole.y;
      nib.r = 0;
      nib.vx = Math.sin(angle) * 240;
      nib.vy = -Math.cos(angle) * 240;
    } else {
      const [x, y] = along(pic, 0);
      const d = Math.hypot(x - nib.x, y - nib.y) || 1;
      const side = Math.random() < 0.5 ? 1 : -1;
      nib.vx += (side * (y - nib.y) * 380) / d;
      nib.vy += (-side * (x - nib.x) * 380) / d;
    }
  };

  const ask = () => {
    boxes = api.words?.() ?? [];
    front = api.solid?.() ?? [];
    const point = api.pole?.() ?? { x: opt.x * w, y: opt.y * h };
    pole.x = point.x;
    pole.y = point.y;
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    gl.viewport(0, 0, W, T);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const flat = new Float32Array(32);
    boxes.slice(0, 8).forEach((b, i) => flat.set([b.x, b.y, b.w, b.h], i * 4));

    const bind = (q: Prog) => {
      gl.useProgram(q.p);
      gl.bindVertexArray(q.vao);
      const u = q.at;
      gl.uniform2f(u.uSize, w, h);
      gl.uniform2f(u.uPole, pole.x, pole.y);
      gl.uniform1f(u.uDpr, f);
      gl.uniform1f(u.uScale, size());
      gl.uniform1f(u.uGrow, grow);
      gl.uniform1f(u.uFade, Math.max(0.0001, opt.fade));
      gl.uniform4fv(u.uBox, flat);
      gl.uniform1i(u.uBoxes, Math.min(8, boxes.length));
      gl.uniform1f(u.uPhi, phi.x);
      gl.uniform1f(u.uT, t);
      gl.uniform3fv(u.uInk, ink);
      gl.uniform3fv(u.uGlow, glow);
    };

    if (opt.chart) {
      bind(chartP);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    const lag = phi.x - phi.tail;
    const trail = Math.sign(lag) * Math.max(0, Math.min(2.4, Math.abs(lag)) - 0.003);

    if (trail) {
      bind(trailP);
      gl.uniform1f(trailP.at.uTrail, trail);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, bright);
    }

    const values: number[] = [];

    const add = (item: P, entry: P, wide: number, thin = 0, warm = 0, alpha = 1) =>
      values.push(item[0], item[1], entry[0], entry[1], wide, thin, warm, alpha);

    const gap = 5.5 * size();

    for (const pic of pics)
      if (pic.p > pic.q) {
        const a = pic.q * pic.all;
        const b = pic.p * pic.all;

        for (let i = 1; i < pic.len.length; i++) {
          const l = pic.len[i] - pic.len[i - 1];
          const k = gap / size() / l;
          const from = Math.max(a, pic.len[i - 1] + k * l);
          const to = Math.min(b, pic.len[i] - k * l);
          if (to > from) add(along(pic, from / pic.all), along(pic, to / pic.all), 1.35);
        }
      }

    for (const shot of shots) {
      const k =
        Math.min(1, shot.age * 5, (shot.life - shot.age) * 4) *
        free(shot.x, shot.y) *
        free(shot.x - shot.vx * 0.06, shot.y - shot.vy * 0.06);

      const l = 0.13 * Math.min(1, shot.age * 6);
      add([shot.x - shot.vx * l, shot.y - shot.vy * l], [shot.x, shot.y], 2.2, 1, 0, k);
    }

    if (nib.on) {
      const points = nib.tail;

      for (let i = 1; i < points.length; i++)
        add(
          points[i - 1],
          points[i],
          nib.r * 1.3 * (i / points.length),
          0,
          opt.one ? 1 : 0,
          free(points[i][0], points[i][1]),
        );

      add(
        [nib.x, nib.y],
        [nib.x, nib.y],
        nib.r * 2,
        0,
        opt.one ? 1 : 0,
        opt.one && !nib.pic ? 1 : free(nib.x, nib.y),
      );
    }

    bind(starP);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, stars.length / 4);

    if (values.length) {
      bind(lineP);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineP.data);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, values.length / 8);
    }

    gl.bindVertexArray(null);
  };

  const reach = () => Math.hypot(Math.max(pole.x, w - pole.x), Math.max(pole.y, h - pole.y)) + 100;

  const step = (dt: number) => {
    t += dt;
    drift += dt * 0.0042;
    phi.v += ((goal() - phi.x) * 15 - phi.v * 7.75) * dt;
    phi.x += phi.v * dt;
    phi.tail += (phi.x - phi.tail) * (1 - Math.exp(-dt * 1.7));
    const k = 1 - Math.exp(-dt * 6);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k;
      glow[i] += (glowTo[i] - glow[i]) * k;
    }

    const all = reach();
    if (grow < all) grow = Math.min(all, grow + (120 + grow * 2.4) * dt);

    for (const shot of shots) {
      shot.age += dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
    }

    shots = shots.filter((shot) => shot.age < shot.life);

    if (grow >= all && (next -= dt) < 0) {
      next = 5 + Math.random() * 8;
      shoot(w * (0.1 + Math.random() * 0.8), h * (0.05 + Math.random() * 0.35));
    }

    /* The pictures. */
    const calmly = Math.abs(phi.v) < 0.25;

    if (opt.pictures && grow >= all * 0.8) {
      const pic = nib.pic;

      if (hand.on) {
        const otherPic = choose();
        if (otherPic && otherPic !== pic && calmly) leaveFor(otherPic);
      }

      if ((!nib.pic || (!nib.fly && nib.pic.p >= 1)) && calmly && (nib.wait -= dt) < 0) {
        const otherPic = hand.on ? null : choose();
        nib.wait = otherPic ? 4.5 : 0.6;
        if (otherPic) leaveFor(otherPic);
      }
    }

    for (const pic of pics) {
      if (pic.on && !(pic === nib.pic && nib.fly)) {
        if (pic.p < 1)
          pic.p = Math.min(
            1,
            pic.p + (dt * 330 * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(0.96, pic.p + 0.05)))) / pic.all,
          );
      } else if (!pic.on && pic.p > 0) {
        pic.q += (dt * 620) / pic.all;
        if (pic.q >= pic.p) pic.p = pic.q = 0;
      }
    }

    if (nib.on && !nib.pic) {
      nib.x = pole.x;
      nib.y = pole.y;
      nib.r += (3.4 - nib.r) * Math.min(1, dt * 8);
    }

    if (nib.on && nib.pic) {
      const pic = nib.pic;
      const [x, y] = along(pic, nib.fly ? 0 : pic.p);

      if (nib.fly) {
        const e = 34;
        nib.vx += ((x - nib.x) * e - nib.vx * 9) * dt;
        nib.vy += ((y - nib.y) * e - nib.vy * 9) * dt;
        const distance = Math.hypot(nib.vx, nib.vy);
        nib.x += nib.vx * dt;
        nib.y += nib.vy * dt;
        nib.tail.push([nib.x, nib.y]);
        if (nib.tail.length > 26) nib.tail.shift();
        if (Math.hypot(x - nib.x, y - nib.y) < 3 && distance < 190) {
          nib.fly = false;
          nib.wait = 4.5;
        }
      } else {
        nib.x += (x - nib.x) * Math.min(1, dt * 40);
        nib.y += (y - nib.y) * Math.min(1, dt * 40);
        if (nib.tail.length) nib.tail.shift();
      }

      nib.r += (3.4 - nib.r) * Math.min(1, dt * 8);
    }
  };

  const shoot = (x: number, y: number) => {
    const a = (0.12 + Math.random() * 0.22) * Math.PI;
    const side = x > w / 2 ? -1 : 1;
    const v = 760 + Math.random() * 380;

    shots.push({
      x,
      y,
      vx: Math.cos(a) * v * side,
      vy: Math.sin(a) * v,
      age: 0,
      life: 0.5 + Math.random() * 0.35,
    });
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
    phi.x = phi.tail = goal();
    phi.v = 0;
    grow = reach();
    shots = [];
    nib.on = false;
    nib.pic = null;

    for (const pic of pics) {
      pic.p = pic.q = 0;
      pic.on = false;
    }

    if (opt.pictures) {
      const seen = pics.filter(open).slice(0, w < 700 ? 1 : 3);
      for (const item of seen) item.p = 1;

      if (seen[0]) {
        const item = seen[0];
        [nib.x, nib.y] = along(item, 1);
        nib.on = true;
        nib.pic = item;
        item.on = true;
        nib.fly = false;
        nib.r = 3.4;
        nib.tail = [];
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

  const api: NightScene = {
    pole: null,
    words: null,
    solid: null,
    size(a, b) {
      if (a === w && b === h) return;
      w = a;
      h = b;
      ask();

      if (calm && begun) rest();
      else paint();
    },

    begin() {
      begun = true;
      ask();

      if (calm) {
        rest();
        return;
      }

      grow = 0;
      phi.x = goal() - 1.9;

      if (opt.pictures)
        Object.assign(nib, {
          on: true,
          x: pole.x,
          y: pole.y,
          vx: 0,
          vy: 0,
          r: 0,
          fly: false,
          pic: null,
          tail: [],
          wait: 0,
        });

      phi.tail = phi.x;
      phi.v = 0;
      paint();
      go();
    },

    push(by) {
      extra += (by * Math.PI) / 180;

      if (calm && begun) rest();
      else go();
    },

    shoot(x = w * 0.2, y = h * 0.1) {
      if (calm || !begun) return;
      shoot(x, y);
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

    options(nightOptions) {
      opt = nightOptions;

      if (calm && begun) rest();
      else go();
    },

    calm(yes) {
      calm = yes;

      if (yes) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (begun) rest();
      } else go();
    },

    far(yes) {
      if (yes) pace.drop();
      else paint();
    },

    awake(yes) {
      on = yes;

      if (yes) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    move(x, y) {
      hand.x = x;
      hand.y = y;
      hand.on = true;
    },

    leave() {
      hand.on = false;
      nib.wait = Math.max(nib.wait, 2);
    },

    press(x, y) {
      if (
        calm ||
        !begun ||
        [...boxes, ...front].some((box) => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h)
      )
        return;

      shoot(x, y);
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
