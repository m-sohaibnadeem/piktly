import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, places, whenBuilt } from '../../foundation/shader';
import { BOAT_F, BOAT_V, CAM, createBoat, SEE } from './boat';

/**
 * A sea of lines. Every line is a row of water: it is pushed up and forward by five waves that run through
 * each other, as real water is, so crests are sharp and troughs are wide.
 */
export const WAVES = [
  { l: 640, a: 1, to: 0.32, p: 0.4 },
  { l: 415, a: 0.62, to: -0.55, p: 2.1 },
  { l: 262, a: 0.36, to: 0.85, p: 4 },
  { l: 168, a: 0.19, to: -1.0, p: 1.2 },
  { l: 104, a: 0.1, to: 0.2, p: 5.1 },
].map((item) => {
  const k = (Math.PI * 2) / item.l;
  return { k, a: item.a, x: Math.sin(item.to), z: -Math.cos(item.to), o: Math.sqrt(58 * k), p: item.p };
});

const STEEP = 0.5;
const FAR = 7600;
const COLS = 132;
const ROWS = 176;
const TRAIL = 14;
const DROPS = 4;
const BOXES = 5;
const round = (x: number) => x.toFixed(6);

/* Moves a place on the water to where it is now: q is where it would be if the sea were flat. */
const MOVE = `
uniform float uT, uAmp, uGrow;
uniform vec2 uFrom;
uniform vec3 uHand;
uniform vec4 uDrop[${DROPS}];
float grown(vec2 q) {
  return smoothstep(uGrow, uGrow - 900., length((q - uFrom) * vec2(1., .8)));
}
vec3 water(vec2 q, out vec3 up, out float tight) {
  vec3 p = vec3(q.x, 0., q.y);
  vec2 s = vec2(0.);
  tight = 1.;
  float a, f, c, d;
  float g = grown(q) * uAmp;
  ${WAVES.map((wave) => `a = g * ${round(wave.a)} * smoothstep(${round(9 / wave.k)} * 11., ${round(9 / wave.k)} * 4., q.y); f = ${round(wave.k)} * (q.x * ${round(wave.x)} + q.y * ${round(wave.z)}) - ${round(wave.o)} * uT + ${round(wave.p)}; c = cos(f); d = sin(f); p += vec3(${round(wave.x * STEEP)} * c, d, ${round(wave.z * STEEP)} * c) * a; s += vec2(${round(wave.x)}, ${round(wave.z)}) * ${round(wave.k)} * a * c; tight -= ${round(wave.k * STEEP)} * a * d;`).join('\n  ')}
  vec2 e = q - uHand.xy;
  float h = uHand.z * exp(-dot(e, e) / 26000.);
  p.y += h;
  s -= e * h / 13000.;
  for (int i = 0; i < ${DROPS}; i++) {
    if (uDrop[i].z < 0.) continue;
    e = q - uDrop[i].xy;
    float r = length(e) + .01;
    float w = (r - uDrop[i].z * 210.) / 46.;
    float m = uDrop[i].w * exp(-w * w) * exp(-uDrop[i].z * .9) * min(1., uDrop[i].z * 5.);
    p.y += m * cos(w * 2.2);
    s += e / r * m * (-2. * w * cos(w * 2.2) - 2.2 * sin(w * 2.2)) / 46.;
  }
  up = normalize(vec3(-s.x, 1., -s.y));
  return p;
}
`;

const SEA_V = `#version 300 es
precision highp float;
in vec2 a;
out vec2 vQ;
out vec3 vUp;
out vec3 vP;
out float vTight, vFoam;
uniform float uNear;
uniform vec3 uTrail[${TRAIL}];
${SEE}${MOVE} void main() {
  float z = 1. / mix(1. / uNear, 1. / ${FAR}., pow(a.y, .6));
  vec2 q = vec2(a.x * (z * uSize.x / uF * .58 + 46.), z);
  vQ = q;
  vP = water(q, vUp, vTight);
  float foam = 0.;
  for (int i = 0; i < ${TRAIL - 1}; i++) {
    vec2 m = uTrail[i].xy;
    vec2 e = uTrail[i + 1].xy - m;
    float l = dot(e, e);
    if (uTrail[i + 1].z <= 0. || l < .1) continue;
    float t = clamp(dot(q - m, e) / l, 0., 1.);
    float age = mix(uTrail[i].z, uTrail[i + 1].z, t);
    float wide = 7. + 34. * (1. - age);
    float d = length(q - m - e * t) / wide;
    foam = max(foam, exp(-d * d) * age);
  }
  vFoam = foam;
  gl_Position = see(vP);
}
`;

const SEA_F = `#version 300 es
precision highp float;
in vec2 vQ;
in vec3 vUp;
in vec3 vP;
in float vTight, vFoam;
out vec4 o;
uniform highp vec2 uSize;
uniform highp float uF, uAmp, uGrow;
uniform highp vec2 uFrom;
uniform float uDpr, uFade, uNight;
uniform vec3 uInk;
uniform vec4 uBox[${BOXES}];
uniform highp int uBoxes;
float hash(vec2 p) {
  p = fract(p * vec2(.1031, .11369));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x * 7.3);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float line(float at, float wide, float px) {
  float d = abs(at - floor(at + .5));
  return clamp((wide * .5 - d) / px + .5, 0., 1.) * min(1., wide / px);
}
float clear(vec2 p) {
  float k = 1.;
  for (int i = 0; i < ${BOXES}; i++) {
    if (i >= uBoxes) break;
    vec2 d = abs(p - uBox[i].xy) - uBox[i].zw;
    k = min(k, smoothstep(-6., 90., length(max(d, 0.))));
  }
  return k;
}
void main() {
  vec2 s = gl_FragCoord.xy / uDpr;
  s.y = uSize.y - s.y;
  vec3 up = normalize(vUp);
  vec3 eye = normalize(vec3(0., ${CAM}., 0.) - vP);
  float face = dot(up, eye);
  float rim = fwidth(face);
  float px0 = fwidth(vQ.y);
  float born = uGrow > 11999. ? 1.
    : smoothstep(uGrow, uGrow - 420., length((vQ - uFrom) * vec2(1., .8)) + 160. * noise(vQ / 90.));
  float air = smoothstep(${FAR}. * .8, 1900., vQ.y) * smoothstep(uSize.y, uSize.y * (1. - uFade), s.y)
    * clear(s) * born;
  if (air < .003) {
    o = vec4(0.);
    return;
  }

  /* How dark it is: the side that looks at you is deep water, the back of a wave lies in the light, and a
     crest is bare paper. */
  float deep = clamp(-up.z * 2.1, -1., 1.);
  float side = up.x;
  float high = vP.y / max(uAmp, 9.);
  float tone = (.14 + .40 * smoothstep(-.05, 1., deep) + .15 * side + .10 * smoothstep(.6, -1.2, high))
    * mix(1., .62, smoothstep(700., 3200., vQ.y));
  /* At night the lines are the light: then it is the crests that shine. */
  tone = mix(tone, (.07 + .27 * smoothstep(-.5, 1.3, high) + .13 * smoothstep(.5, -.8, deep) + .12 * side)
    * mix(1., .7, smoothstep(700., 3200., vQ.y)), uNight);
  float foam = 0.;
  if (vTight < .87 || vFoam > .03) {
    float torn = noise(vQ * vec2(.028, .075)) * .6 + noise(vQ * vec2(.09, .2)) * .4;
    foam = clamp(smoothstep(.62, .22, vTight + (torn - .5) * .5)
      + smoothstep(.34, .95, vFoam + (torn - .5) * .62), 0., 1.);
  }
  tone = mix(tone * (1. - .93 * foam), tone + .30 * foam, uNight);

  /* The rows. Where they come too close, every second one ends; where a wave stands up, a new one begins
     between two. So they are always about as far apart as an engraver would set them. */
  float m = uF / vP.z * abs(-up.z / max(up.y, .05) + (${CAM}. - vP.y) / vP.z);
  float k = log2(6.4 / max(m, .02) / 8.);
  float l = floor(k);
  float t = smoothstep(.15, .85, k - l);
  float gap = 8. * exp2(l);
  float at = vQ.y / gap;
  float px = px0 / gap;
  float odd = mod(floor(at + .5), 2.);
  float wide = clamp(tone, .02, .72) * mix(1. + t, 1. - t, odd);
  float ink = line(at, max(wide, .75 * px * mix(1., 1. - t, odd)), px) * smoothstep(.0, .13, tone);
  /* Where it is darkest, a second hand has gone over it. */
  float over = smoothstep(.36, .60, tone) * smoothstep(2600., 900., vQ.y);
  if (over > .01) {
    float c = (vQ.x * .55 + vQ.y * .5 + vP.y * .9) / 9.;
    float cp = fwidth(c);
    ink = max(ink, line(c, min(.34, 1.5 * cp) * over, cp) * .8);
  }
  /* The edge of a wave, against what is behind it. */
  float e = face / max(rim, 1e-4);
  ink = max(ink, smoothstep(1.9, .7, e) * smoothstep(3400., 1500., vQ.y) * .9);
  ink *= air;
  o = vec4(uInk * ink, ink);
}
`;

const DOT_V = `#version 300 es
in vec2 a;
out vec2 v;
uniform vec2 uSize;
uniform vec3 uDot;
void main() {
  v = a * (uDot.z + 1.);
  vec2 p = (uDot.xy + v) / uSize * 2. - 1.;
  gl_Position = vec4(p.x, -p.y, -.999, 1.);
}
`;

const DOT_F = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform vec3 uDot, uGlow;
uniform float uDpr;
void main() {
  float a = clamp((uDot.z - length(v)) * uDpr + .5, 0., 1.);
  if (a <= 0.) discard;
  o = vec4(uGlow * a, a);
}
`;

type Box = { x: number; y: number; w: number; h: number };
export type SeaOptions = { level: number; rough: number; boat: boolean; fade: number };

export type SeaScene = Scene<SeaOptions> & {
  drop: (x: number, y: number, hard?: number) => void;
  sail: (x: number, y: number) => void;
  words?: () => Box[];
  things?: () => Box[];
  start?: () => { x: number; y: number; r: number } | null;
  left?: () => void;
};

export type Kit = {
  gl: WebGL2RenderingContext;
  p: { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
};

export function createSea(canvas: HTMLCanvasElement, look: () => Look, options: SeaOptions): SeaScene | null {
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
    built = [
      build(gl, SEA_V, SEA_F, ['a']),
      build(gl, DOT_V, DOT_F, ['a']),
      build(gl, BOAT_V, BOAT_F, ['a']),
    ];
  };

  type P = Kit['p'];
  let seaP: P;
  let dotP: P;
  let boat: ReturnType<typeof createBoat>;
  let grid: WebGLVertexArrayObject;
  let quad: WebGLVertexArrayObject;
  let count = 0;

  const setup = () => {
    if (!built.every((program) => holds(gl, program))) return false;
    const [item, entry, record] = built.map((program) => ({ p: program, at: places(gl, program) }));
    seaP = item;
    dotP = entry;
    boat = createBoat({ gl, p: record });

    /* Rows from near to far, so what is behind a wave is not even painted. */
    const values = new Float32Array((COLS + 1) * (ROWS + 1) * 2);

    let i = 0;

    for (let r = 0; r <= ROWS; r++)
      for (let q = 0; q <= COLS; q++) {
        values[i++] = (q / COLS) * 2 - 1;
        values[i++] = r / ROWS;
      }

    const at = new Uint16Array(COLS * ROWS * 6);
    i = 0;

    for (let r = 0; r < ROWS; r++)
      for (let q = 0; q < COLS; q++) {
        const m = r * (COLS + 1) + q;
        at.set([m, m + 1, m + COLS + 1, m + 1, m + COLS + 2, m + COLS + 1], i);
        i += 6;
      }

    count = i;
    grid = gl.createVertexArray()!;
    gl.bindVertexArray(grid);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, at, gl.STATIC_DRAW);
    quad = gl.createVertexArray()!;
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return true;
  };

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
  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  const springAt = (x = 0) => ({ x, v: 0 });
  type Spring = ReturnType<typeof springAt>;

  const pull = (item: Spring, to: number, k: number, d: number, dt: number) => {
    item.v += ((to - item.x) * k - item.v * d) * dt;
    item.x += item.v * dt;
  };

  const night = springAt();
  let dark = 0;
  const rough = springAt(options.rough);
  const level = springAt(options.level);

  const hand = {
    x: springAt(),
    z: springAt(800),
    k: springAt(),
    over: false,
    tx: 0,
    tz: 800,
    at: 0,
    sx: 0,
    sy: 0,
  };

  const drops = Array.from({ length: DROPS }, () => ({ x: 0, z: 0, age: -1, hard: 0 }));
  let next = 0;
  let grow = 0;
  let from = { x: 0, z: 900 };
  const dot = { on: false, x: 0, y: 0, vx: 0, vy: 0, r: 4, to: { x: 0, z: 0 } };

  const ship = {
    on: false,
    x: 0,
    z: 900,
    turn: Math.PI / 2,
    speed: 0,
    y: 0,
    vy: 0,
    size: springAt(),
    hoist: springAt(),
    heel: springAt(),
    dive: springAt(),
    swing: springAt(0.5),
    goal: { x: 200, z: 900 },
    told: false,
    wait: 0,
  };

  const trail: { x: number; z: number }[] = [];
  let laid = 0;

  const f = () => Math.max(560, Math.min(w * 0.86, 1150));
  const amp = () => 5 + 37 * Math.pow(Math.max(0, rough.x), 1.15);
  const horizon = () => h * level.x;
  const near = () => Math.max(60, (f() * (CAM - amp() * 1.6)) / Math.max(80, h - horizon()) - amp() * 2.6);

  /** Where a place on the water is now. */
  const high = (x: number, z: number) => {
    const g = Math.min(1, Math.max(0, (grow - Math.hypot(x - from.x, (z - from.z) * 0.8)) / 900));
    const q = g * g * (3 - 2 * g) * amp();
    let px = x;
    let pz = z;
    let y = 0;
    let sx = 0;
    let sz = 0;

    for (const wave of WAVES) {
      const a = q * wave.a;
      const b = wave.k * (x * wave.x + z * wave.z) - wave.o * t + wave.p;
      const c = Math.cos(b) * a;
      px += STEEP * wave.x * c;
      pz += STEEP * wave.z * c;
      y += Math.sin(b) * a;
      sx += wave.x * wave.k * c;
      sz += wave.z * wave.k * c;
    }

    const e = hand.k.x * Math.exp(-((x - hand.x.x) ** 2 + (z - hand.z.x) ** 2) / 26000);
    y += e;
    sx -= ((x - hand.x.x) * e) / 13000;
    sz -= ((z - hand.z.x) * e) / 13000;

    for (const drop of drops) {
      if (drop.age < 0) continue;
      const distance = Math.hypot(x - drop.x, z - drop.z);
      const u = (distance - drop.age * 210) / 46;
      y += drop.hard * Math.exp(-u * u - drop.age * 0.9) * Math.min(1, drop.age * 5) * Math.cos(u * 2.2);
    }

    return { x: px, y, z: pz, sx, sz };
  };

  const see = (x: number, y: number, z: number) => ({
    x: w / 2 + (f() * x) / z,
    y: horizon() + (f() * (CAM - y)) / z,
  });

  const back = (x: number, y: number) => {
    const z = Math.max(near() * 1.05, Math.min(3600, (f() * CAM) / Math.max(6, y - horizon())));
    return { x: ((x - w / 2) * z) / f(), z };
  };

  const taken = () => [...(api.words?.() ?? []), ...(api.things?.() ?? [])];

  const free = (x: number, z: number, list: Box[]) => {
    const point = see(x, 0, z);
    const s = (f() / z) * 60;

    return (
      point.x > 30 + s &&
      point.x < w - 30 - s &&
      point.y < h * 0.93 &&
      list.every(
        (box) =>
          point.x + s < box.x - 8 ||
          point.x - s > box.x + box.w + 8 ||
          point.y - s * 1.9 > box.y + box.h ||
          point.y < box.y - 4,
      )
    );
  };

  /* Never so near that the boat fills a narrow screen. */
  const range = () => {
    const lo = Math.max((near() + amp() * 2.6) * 1.35, (f() * 110) / Math.max(150, w * 0.34));
    return [lo, lo * 2.5];
  };

  /**
   * Somewhere in the open where the boat could go: not under words, and rather across than straight at you.
   */
  const goalFor = () => {
    const list = taken();
    const [lo, hi] = range();
    let best = { x: ship.x, z: ship.z };
    let most = -1e9;

    for (let i = 0; i < 26; i++) {
      const z = lo + (hi - lo) * Math.random();
      const x = (Math.random() - 0.5) * (w / f()) * z * 0.8;
      const d = Math.hypot(x - ship.x, z - ship.z);
      const mid = (n: number) => free(ship.x + (x - ship.x) * n, ship.z + (z - ship.z) * n, list);

      const s =
        (free(x, z, list) ? 0 : -900) +
        (mid(0.35) ? 0 : -250) +
        (mid(0.7) ? 0 : -250) +
        Math.min(d, 700) -
        Math.abs(z - ship.z) * 1.1 -
        z * 0.2;

      if (s > most) {
        most = s;
        best = { x, z };
      }
    }

    return best;
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const d = pace.fit(w, h);
    const W = canvas.width;
    const H = canvas.height;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);

    const camera = (item: P) => {
      gl.useProgram(item.p);
      gl.uniform2f(item.at('uSize'), w, h);
      gl.uniform1f(item.at('uHor'), h / 2 - horizon());
      gl.uniform1f(item.at('uF'), f());
      gl.uniform1f(item.at('uDpr'), d);
      gl.uniform3fv(item.at('uInk'), ink);
      gl.uniform3fv(item.at('uGlow'), glow);
    };

    if (ship.on && ship.size.x > 0.01) {
      const point = ship;
      const at = high(point.x, point.z);
      camera(boat.p);

      boat.draw({
        x: at.x,
        y: point.y + 6 * point.size.x,
        z: at.z,
        turn: point.turn,
        heel: point.heel.x,
        dive: point.dive.x,
        size: 1.3 * Math.max(0.01, point.size.x),
        hoist: Math.max(0.001, point.hoist.x),
        swing: point.swing.x,
        t,
      });
    }

    camera(seaP);
    const run = seaP.at;
    gl.uniform1f(run('uT'), t);
    gl.uniform1f(run('uAmp'), amp());
    gl.uniform1f(run('uGrow'), grow);
    gl.uniform2f(run('uFrom'), from.x, from.z);
    gl.uniform3f(run('uHand'), hand.x.x, hand.z.x, hand.k.x);
    gl.uniform1f(run('uNear'), near());
    gl.uniform1f(run('uNight'), night.x);
    gl.uniform1f(run('uFade'), Math.max(0.001, opt.fade));

    gl.uniform4fv(
      run('uDrop'),
      drops.flatMap((drop) => [drop.x, drop.z, drop.age, drop.hard]),
    );

    const list = (api.words?.() ?? []).slice(0, BOXES);
    gl.uniform1i(run('uBoxes'), list.length);

    if (list.length)
      gl.uniform4fv(
        run('uBox'),
        list.flatMap((box) => [box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2]),
      );

    const wake = new Float32Array(TRAIL * 3);

    if (ship.on) {
      wake.set([ship.x, ship.z, 0.95], 0);

      trail
        .slice(0, TRAIL - 1)
        .forEach((item, i) =>
          wake.set([item.x, item.z, Math.max(0, 0.95 * (1 - (i + laid) / (TRAIL - 2)))], i * 3 + 3),
        );
    }

    gl.uniform3fv(run('uTrail'), wake);
    gl.bindVertexArray(grid);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    if (dot.on) {
      camera(dotP);
      gl.uniform3f(dotP.at('uDot'), dot.x, dot.y, dot.r);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.bindVertexArray(null);
  };

  const launch = (x: number, z: number) => {
    from = { x, z };

    Object.assign(ship, {
      on: opt.boat,
      x,
      z,
      y: high(x, z).y,
      vy: 0,
      turn: x > 0 ? -1.2 : 1.2,
      speed: 0,
      told: false,
    });

    ship.size = springAt();
    ship.hoist = springAt();
    trail.length = 0;
    laid = 0;
    ship.goal = goalFor();
    splash(x, z, 34);
  };

  const splash = (x: number, z: number, hard: number) => {
    Object.assign(drops[next++ % DROPS], { x, z, age: 0, hard });
  };

  const step = (dt: number) => {
    pull(rough, opt.rough, 7, 5, dt);
    pull(night, dark, 60, 16, dt);
    pull(level, opt.level, 60, 15, dt);
    pull(hand.x, hand.tx, 60, 13, dt);
    pull(hand.z, hand.tz, 60, 13, dt);
    pull(hand.k, hand.over ? 20 + 14 * rough.x : 0, 26, 7, dt);

    for (const drop of drops)
      if (drop.age >= 0) {
        drop.age += dt;
        if (drop.age > 5) drop.age = -1;
      }

    if (dot.on) {
      dot.vy += 2100 * dt;
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;

      if (dot.vy > 0 && dot.y > see(dot.to.x, 0, dot.to.z).y) {
        dot.on = false;
        grow = 60;
        launch(dot.to.x, dot.to.z);
      }

      return;
    }

    grow = Math.min(12000, grow + (700 + grow * 1.5) * dt);
    if (!ship.on) return;
    const point = ship;
    const wind = 0.35 + 0.65 * rough.x;
    const at = high(point.x, point.z);
    pull(point.size, 1, 90, 13, dt);

    pull(
      point.hoist,
      point.size.x > 0.7 ? 1 : 0,
      26,
      8.4,
      dt,
    ); /* It turns as a boat turns, and slows down while it does. */

    const gx = point.goal.x - point.x;
    const gz = point.goal.z - point.z;
    const far = Math.hypot(gx, gz);
    let by = Math.atan2(gx, gz) - point.turn;
    by = Math.atan2(Math.sin(by), Math.cos(by));

    /* A narrow sea has near shores: it turns there, and quicker. */
    const shore = Math.max(20, (w / 2 - 34) * (point.z / f()));

    const out =
      Math.sin(point.turn) * point.x > 0
        ? Math.max(0, Math.min(1, (Math.abs(point.x) / shore - 0.45) * 2.2))
        : 0;

    const most = 0.62 + Math.max(0, 1 - w / 900) * 0.4 + out * 0.8;
    const rate = Math.max(-most, Math.min(most, by * (1.3 + out)));
    point.turn += rate * dt * Math.min(1, 0.25 + point.speed / 60) * point.hoist.x;

    const want =
      (34 + 52 * wind) *
      point.hoist.x *
      (1 - 0.45 * Math.min(1, Math.abs(rate) / 0.62)) *
      (1 - 0.4 * out) *
      Math.min(1, 0.3 + far / 160);

    point.speed += (want - point.speed) * Math.min(1, dt * 0.9);

    /* Down a wave it runs, and up a wave it labours. */
    const down = -(at.sx * Math.sin(point.turn) + at.sz * Math.cos(point.turn));

    point.speed += down * 60 * dt;
    point.speed = Math.max(4, point.speed);
    point.x += Math.sin(point.turn) * point.speed * dt;
    point.z += Math.cos(point.turn) * point.speed * dt;
    laid += (point.speed * dt) / 24;

    if (laid >= 1) {
      laid -= 1;
      trail.unshift({ x: point.x, z: point.z });
      trail.length = Math.min(trail.length, TRAIL);
    }

    if (far < 70) {
      if (point.told) {
        point.told = false;
        point.wait = 1.2;
      }

      if ((point.wait -= dt) <= 0) point.goal = goalFor();
    }

    const spot = high(point.x, point.z);
    point.vy += ((spot.y - point.y) * 120 - point.vy * 16) * dt;
    point.y += point.vy * dt;
    const sin = Math.sin(point.turn);
    const cos = Math.cos(point.turn);
    const side = sin * -spot.sz + cos * spot.sx;
    pull(point.dive, Math.atan(spot.sx * sin + spot.sz * cos), 60, 10, dt);
    const blow = Math.sin(point.turn + 0.7);
    pull(point.swing, blow > 0 ? 0.62 : -0.62, 9, 3.6, dt);

    pull(
      point.heel,
      Math.atan(side) * 0.8 +
        0.36 * wind * Math.sign(point.swing.x) * Math.min(1, point.speed / 60) +
        rate * 0.12,
      34,
      6,
      dt,
    );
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
    t += dt * (0.8 + 0.5 * rough.x);
    const c = 1 - Math.exp(-dt * 7);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * c;
      glow[i] += (glowTo[i] - glow[i]) * c;
    }

    for (; dt > 0; dt -= 0.005) step(Math.min(dt, 0.005));
    paint();
    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && ready && on && !calm && !dead && begun) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  /** One still picture, with the boat on a wave. */
  const rest = () => {
    if (!w) return;
    rough.x = opt.rough;
    level.x = opt.level;
    night.x = dark;
    grow = 12000;
    hand.k.x = 0;
    dot.on = false;
    for (const drop of drops) drop.age = -1;
    ink = [...inkTo];
    glow = [...glowTo];
    const point = ship;
    point.on = opt.boat;
    const [lo, hi] = range();
    const list = taken();
    let best: number[] | null = null;
    let most = -1e9;

    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 7; j++) {
        const z = lo + ((hi - lo) * j) / 9;
        const x = (i / 8 - 0.5) * (w / f()) * z * 0.72;
        const spot = high(x, z);
        const s = (free(x, z, list) ? 100 : 0) + spot.y + (x > 0 ? 6 : 0) - j * 6;

        if (s > most) {
          most = s;
          best = [x, z];
        }
      }

    [point.x, point.z] = best!;
    point.turn = point.x > 0 ? -1.2 : 1.2;
    const place = high(point.x, point.z);
    point.y = place.y;
    point.size = springAt(1);
    point.hoist = springAt(1);
    point.swing = springAt(Math.sin(point.turn + 0.7) > 0 ? 0.62 : -0.62);
    point.heel = springAt(point.swing.x * 0.35);
    point.dive = springAt(Math.atan(place.sx * Math.sin(point.turn) + place.sz * Math.cos(point.turn)));
    trail.length = 0;

    for (let i = 0; i < TRAIL; i++)
      trail.push({
        x: point.x - Math.sin(point.turn) * 24 * (i + 1),
        z: point.z - Math.cos(point.turn) * 24 * (i + 1),
      });

    laid = 0;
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

  const api: SeaScene = {
    size(a, b) {
      w = a;
      h = b;
      if (!begun) return;
      if (calm) rest();
      else {
        if (ship.on && !free(ship.goal.x, ship.goal.z, [])) ship.goal = goalFor();
        paint();
      }
    },

    begin() {
      begun = true;

      if (calm) {
        api.left?.();
        rest();
        return;
      }

      grow = 0;
      const point = api.start?.();
      const list = taken();
      const [lo, hi] = range();
      const aim = back(point ? point.x : w * 0.5, h);
      let best = { x: 0, z: lo * 1.4 };
      let most = -1e9;

      for (let i = 0; i < 80; i++) {
        const z = lo + (hi - lo) * 0.7 * Math.random();
        const x = (Math.random() - 0.5) * (w / f()) * z * 0.7;
        const spot = see(x, 0, z);

        const q =
          (free(x, z, list) ? 0 : -2000) -
          Math.abs(spot.x - see(aim.x, 0, aim.z).x) -
          Math.abs(spot.y - h * 0.72) * 0.6;

        if (q > most) {
          most = q;
          best = { x, z };
        }
      }

      if (!point) {
        grow = 60;
        launch(best.x, best.z);
      } else {
        const spot = see(best.x, 0, best.z);
        const up = 430;
        const fall = Math.max(1, spot.y - point.y);
        const time = (up + Math.sqrt(up * up + 2 * 2100 * fall)) / 2100;

        Object.assign(dot, {
          on: true,
          x: point.x,
          y: point.y,
          r: point.r,
          vy: -up,
          vx: (spot.x - point.x) / time,
          to: best,
        });

        api.left?.();
      }

      paint();
      go();
    },

    colours() {
      const otherLook = look();

      rgb(otherLook.ink).forEach((q, i) => {
        inkTo[i] = q;
      });

      rgb(otherLook.glow).forEach((q, i) => {
        glowTo[i] = q;
      });

      dark = otherLook.night ? 1 : 0;

      if (!begun || calm) {
        ink = [...inkTo];
        glow = [...glowTo];
        night.x = dark;
        if (calm && begun) paint();
      }
    },

    options(seaOptions) {
      opt = seaOptions;

      if (!begun) {
        rough.x = seaOptions.rough;
        level.x = seaOptions.level;
        return;
      }

      ship.on = seaOptions.boat && (ship.on || calm);

      if (seaOptions.boat && !ship.on) {
        const item = goalFor();
        launch(item.x, item.z);
      }

      if (calm) rest();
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
      if (y < horizon() + 14) {
        hand.over = false;
        return;
      }

      const item = back(x, y);

      if (!hand.over && hand.k.x < 1) {
        hand.x = springAt(item.x);
        hand.z = springAt(item.z);
      }

      hand.tx = item.x;
      hand.tz = item.z;
      hand.over = true;
      hand.sx = x;
      hand.sy = y;
    },

    leave() {
      hand.over = false;
    },

    press(x, y) {
      if (y < horizon() + 14) return;
      api.drop(x, y);
      api.sail(x, y);
    },

    drop(x, y, hard = 1) {
      if (calm || !begun) return;
      const item = back(x, Math.max(y, horizon() + 14));
      splash(item.x, item.z, 30 * hard);
    },

    sail(x, y) {
      if (calm || !ship.on) return;
      const item = back(x, Math.max(y, horizon() + 14));
      const z = Math.max(item.z, range()[0]);
      const side = Math.max(0, w / 2 - 44) * (z / f());
      ship.goal = { x: Math.max(-side, Math.min(side, ((x - w / 2) * z) / f())), z };
      ship.told = true;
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
