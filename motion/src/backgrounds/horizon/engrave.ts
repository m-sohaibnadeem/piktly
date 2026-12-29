import { sheet } from '../../foundation/matter';
import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, holds, places, whenBuilt } from '../../foundation/shader';

/**
 * An engraving that is alive. Everything is made of lines, and light and dark is only how thick a line is,
 * as on a banknote.
 */
const VERT =
  'void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }';

const NOISE = `float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x, float k) { float i = floor(x); float f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i + k * 57.3), hash(i + 1. + k * 57.3), f); }`;

/**
 * The hills only depend on how far to the side a place is. So they are worked out once for every column, and
 * written down as four small numbers.
 */
const HILLS = `
uniform float uDpr, uWide;
out vec4 o;
${NOISE}
float hill(float x, float k) {
  return noise(x * 1.1, k) * .62 + noise(x * 2.7 + 4., k + 1.) * .27 + noise(x * 6.3, k + 2.) * .11;
}
vec2 pair(float h) {
  float n = clamp(h / 256., 0., 1.) * 65535.;
  float a = floor(n / 256.);
  return vec2(a, floor(n - a * 256. + .5)) / 255.;
}
void main() {
  float x = gl_FragCoord.x / uDpr;
  float u = x / 620.;
  float edge = sqrt(pow(x / uWide * 2. - 1., 2.) + .03) * .985;
  float s = min(1., uWide / 700. + .25);
  o = vec4(pair((14. + 118. * hill(u * .8 + 3.7, 1.) * mix(.55, 1.15, edge)) * s),
    pair((4. + 170. * hill(u * .62 + 9.2, 5.) * smoothstep(.2, 1.05, edge)) * s));
}
`;

/* Drawn in three parts: 0 the sky and the hills, 1 the same with the sun in it, 2 the water. */
const FRAG = `
out vec4 o;
uniform int uPart, uDrops;
uniform sampler2D uHills;
uniform vec2 uSize;
uniform float uDpr, uT, uH, uR, uDraw, uNight, uGap;
uniform vec2 uSun;
uniform vec3 uInk, uGlow;
uniform vec4 uWind;
uniform vec4 uQuiet;
uniform vec4 uDrop[8];
uniform vec3 uBall;
${NOISE}
/* The part of a pixel that a line covers. Where lines are finer than pixels it is their mean, so nothing
   shimmers. */
float line(float at, float wide, float px) {
  float f = abs(at - floor(at + .5));
  float c = clamp((wide * .5 - f) / px + .5, 0., 1.) * min(1., wide / px);
  return mix(c, wide, smoothstep(.42, .8, px));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float W = uSize.x;
  float H = uH;
  float D = uSize.y - H;
  float side = (p.x - uSun.x) / W;
  float ink = 0.;
  float warm = 0.;
  float draw = uDraw * 1.35 - abs(side) * .9;
  /* Two rows of hills. Their lines are their own outline again and again. */
  vec4 hills = texelFetch(uHills, ivec2(int(gl_FragCoord.x), 0), 0) * vec4(65280., 255., 65280., 255.)
    * (256. / 65535.);
  float far = H - hills.x - hills.y;
  float near = H - hills.z - hills.w + 5.;

  if (uPart == 2) {
    /* The water. Its lines lie close together far away, and wide apart at your feet. */
    float t = max(0., p.y - H) / D;
    float A = uGap * .42;
    float B = uGap * 2.;
    float s = A + B * t;
    float idx = D / B * log(1. + B * t / A);
    float wx = (p.x - W * .5) / (uGap * 1.35);
    float sea = .50 * sin(idx * .34 + wx * .10 - uT * .95) + .32 * sin(idx * .57 - wx * .16 - uT * 1.35)
      + .24 * sin(wx * .33 - idx * .18 + uT * .8) + .12 * sin(wx * .71 + idx * .27 - uT * 1.7);
    float ring = 0.;
    for (int i = 0; i < uDrops; i++) {
      float age = uDrop[i].z;
      vec2 e = vec2(p.x - uDrop[i].x, (p.y - uDrop[i].y) * 2.7);
      float d = length(e) / 11.;
      ring += uDrop[i].w * sin(d * 1.15 - age * 8.) * exp(-abs(d - age * 7.) * .28) * exp(-age * .9);
    }
    float high = sea + ring * 1.9;
    float water = idx - high * (.62 + .5 * t);
    float wPx = length(vec2(dFdx(water), dFdy(water)));
    float id = floor(water + .5);
    float half_ = uR * (.42 + 1.15 * t) * (1. + .25 * high);
    float x = abs(p.x - uSun.x - high * 7. * t) / half_;
    float broken = noise(p.x / (s * 5.5) + uT * (.35 + hash(id) * .5) * (hash(id + 3.) > .5 ? 1. : -1.), id);
    float path = smoothstep(1.05, .2, x + (broken - .5) * 1.25);
    float shade = .20 + .16 * high + .10 * (1. - t);
    float under = smoothstep(near + 26., near - 10., 2. * H - p.y) * smoothstep(.34, .0, t);
    shade += under * .30;
    shade *= mix(1., .45 + broken * .75, smoothstep(.1, .8, t));
    shade = mix(shade, .5 + .22 * high, path);
    warm = path;
    float show = smoothstep(0., .12, draw - hash(id) * .22);
    ink = line(water, clamp(shade, .035, .82) * show, wPx) * smoothstep(1., .82, t);
  } else {
    float fy = (p.y - far) / (uGap * .72) - .4;
    float ny = (p.y - near) / (uGap * .8) - .45;
    float fPx = length(vec2(dFdx(fy), dFdy(fy)));
    float nPx = length(vec2(dFdx(ny), dFdy(ny)));
    /* The sky: level lines, moved a little by the wind and pushed aside by a hand. */
    vec2 w = p - uWind.xy;
    float push = exp(-dot(w, w) / 9000.);
    float y0 = p.y + 5. * sin(p.x * .006 + uT * .22 + p.y * .01) + 2.5 * sin(p.x * .017 - uT * .31)
      - push * uWind.w * .35;
    float sky = y0 / uGap;
    float skyPx = length(vec2(dFdx(sky), dFdy(sky)));
    /* The sun: a globe that is seen from a little above. */
    vec2 q = vec2(0.);
    float z = 0.;
    float ball = 0.;
    float ballPx = 1.;
    float disc = 0.;
    if (uPart == 1) {
      q = (p - uSun) / max(uR, .001);
      float rr = dot(q, q);
      z = sqrt(max(0., 1. - rr));
      float tilt = .42 + .06 * sin(uT * .25);
      float up = q.y * cos(tilt) - z * sin(tilt);
      float lat = asin(clamp(up, -1., 1.));
      float rows = max(1., uR / uGap * 1.18);
      ball = lat * rows;
      ballPx = length(vec2(dFdx(ball), dFdy(ball)));
      disc = clamp((1. - sqrt(rr)) * uR * uDpr + .5, 0., 1.);
    }

    if (p.y > near) {
      float id = floor(ny + .5);
      float down = (p.y - near) / max(1., H - near);
      ink = line(ny, (.62 - .30 * down + .12 * (noise(p.x / 620. * 9., id) - .5))
        * smoothstep(0., .12, draw - hash(id + 9.) * .2), nPx);
    } else if (p.y > far) {
      float id = floor(fy + .5);
      float down = (p.y - far) / max(1., H - far);
      ink = line(fy, (.34 - .24 * down) * smoothstep(0., .12, draw - hash(id + 5.) * .2), fPx);
    } else {
      float out_ = 0.;
      if (disc < 1.) {
        float lift = clamp((H - p.y) / (H * .72), 0., 1.);
        float halo = smoothstep(uR * 1.02, uR * 2.9, length(p - uSun));
        float id = floor(sky + .5);
        float dark = pow(1. - lift, 2.2) * .30 * halo;
        if (dark > .001) dark *= .72 + .56 * noise(p.x * .008 + uT * .05, id);
        out_ = smoothstep(0., .14, draw - hash(id + 1.) * .3);
        vec2 away = max(abs(p - uQuiet.xy) - uQuiet.zw, 0.);
        out_ *= smoothstep(0., 150., length(away * vec2(.6, 1.)) + (uQuiet.z < 1. ? 99. : 0.));
        ink = line(sky, dark * out_, skyPx);
      }
      /* At night, some lines have a star on them. */
      if (uNight > .01) {
        vec2 g = vec2(floor(p.x / 46.), floor(p.y / (uGap * 3.)));
        float k = hash(g.x * 7.7 + g.y * 91.3);
        if (k > .82) {
          vec2 c = vec2((g.x + .2 + .6 * hash(k * 91.)) * 46., (g.y + .5) * uGap * 3.);
          float r = .55 + 1.1 * hash(k * 17.);
          float tw = .55 + .45 * sin(uT * (1. + 2. * hash(k * 5.)) + k * 60.);
          ink = max(ink, clamp((r - length(p - c)) * uDpr + .5, 0., 1.) * tw * uNight * out_
            * smoothstep(1., 1.35, length(p - uSun) / uR));
        }
      }
      /* The globe: lit from the upper left by day, a crescent by night. */
      if (disc > 0.) {
        vec3 n = vec3(q.x, -q.y, z);
        float day = dot(n, normalize(vec3(-.45, .75, .55)));
        float moon = smoothstep(-.12, .5, dot(n, normalize(vec3(-.78, .3, .22))));
        float body = mix(.86 - .42 * smoothstep(-.35, 1., day), .10 + .78 * moon, uNight);
        ink = mix(ink, line(ball, clamp(body, .06, .92), ballPx), disc);
        warm = disc;
      }
    }
  }
  if (uBall.z > 0.) {
    float ball_ = clamp((uBall.z - length(p - uBall.xy)) * uDpr + .5, 0., 1.);
    ink = mix(ink, 1., ball_);
    warm = mix(warm, 1., ball_);
  }
  vec3 c = mix(uInk, uGlow, warm);
  float a = clamp(ink, 0., 1.);
  o = vec4(c * a, a);
}
`;

export type Drop = { x: number; y: number; hard: number };

export type EngraveOptions = {
  /** Where the water begins, from 0 to 1. */
  level: number;
  /** Where the sun stands, from 0 to 1. */
  sun: number;
  /** Pixels between two lines. */
  gap: number;
  /** How big the sun is. 1 is as it comes. */
  size: number;
  /** Where words stand, in pixels from its corner: the sky makes room for them. */
  quiet?: { x: number; y: number; w: number; h: number };
};

export type EngravingScene = Scene<EngraveOptions> & {
  /** Everything is drawn out of one point. */
  rise: (from?: { x: number; y: number; r?: number }) => void;
  drop: (d: Drop) => void;
};

type Spring = { x: number; v: number };

export function createEngraving(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: EngraveOptions,
): EngravingScene | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });

  if (!gl) return null;
  let built: WebGLProgram[] = [];
  let at: ReturnType<typeof places>;
  let hillAt: ReturnType<typeof places>;
  let hills: ReturnType<typeof sheet>;
  let known = '';
  let ready = false;
  const pace = createPace(canvas);

  const start = () => {
    built = [build(gl, VERT, FRAG), build(gl, VERT, HILLS)];
  };

  const setup = () => {
    if (!built.every((program) => holds(gl, program))) return false;
    at = places(gl, built[0]);
    hillAt = places(gl, built[1]);
    hills = sheet(gl, gl.RGBA8, gl.NEAREST);
    known = '';
    ready = true;
    return true;
  };

  let opt = options;
  let w = 0;
  let h = 0;
  let t = 40;
  let raf = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let sunk = 0;
  let begun = false;
  const springAt = (x = 0): Spring => ({ x, v: 0 });

  const S = {
    x: springAt(),
    y: springAt(),
    r: springAt(2),
    draw: springAt(),
    night: springAt(),
    lean: springAt(),
    wx: springAt(-999),
    wy: springAt(-999),
    wind: springAt(),
    sink: springAt(),
  };

  const ball = { on: false, x: 0, y: 0, vx: 0, vy: 0, r: 0 };
  const hand = { x: 0, y: 0, at: 0, over: false, lean: 0 };
  const drops = new Float32Array(32).fill(-1);
  let next = 0;
  let ink = [0, 0, 0];
  let glow = [0, 0, 0];
  const inkTo = [0, 0, 0];
  const glowTo = [0, 0, 0];
  let night = 0;

  const pull = (spring: Spring, to: number, k: number, d: number, dt: number) => {
    spring.v += ((to - spring.x) * k - spring.v * d) * dt;
    spring.x += spring.v * dt;
  };

  const floor = () => h * (opt.level + (1 - opt.level) * 0.3);
  const radius = () => Math.min(w * 0.22, 150) * opt.size;

  const home = () => {
    const r = radius();
    return { x: w * opt.sun, y: h * opt.level - r * 0.55, r };
  };

  const paint = () => {
    if (!ready || !w || !h || !begun) return;
    const f = pace.fit(w, h);
    const W = canvas.width;
    const T = canvas.height;
    const key = `${W}|${w}`;

    if (key !== known) {
      known = key;
      hills.size(W, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, hills.frame);
      gl.viewport(0, 0, W, 1);
      gl.useProgram(built[1]);
      gl.uniform1f(hillAt('uDpr'), f);
      gl.uniform1f(hillAt('uWide'), w);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    gl.viewport(0, 0, W, T);
    gl.useProgram(built[0]);
    gl.bindTexture(gl.TEXTURE_2D, hills.tex);
    const sx = S.x.x + S.lean.x;
    const sy = S.y.x + S.sink.x;
    const R = Math.max(0.5, S.r.x);
    gl.uniform2f(at('uSize'), w, h);
    gl.uniform1f(at('uDpr'), f);
    gl.uniform1f(at('uT'), t);
    gl.uniform1f(at('uH'), h * opt.level);
    gl.uniform1f(at('uR'), R);
    gl.uniform1f(at('uDraw'), S.draw.x);
    gl.uniform1f(at('uNight'), S.night.x);
    gl.uniform1f(at('uGap'), opt.gap);
    gl.uniform2f(at('uSun'), sx, sy);
    gl.uniform3fv(at('uInk'), ink);
    gl.uniform3fv(at('uGlow'), glow);
    gl.uniform4f(at('uWind'), S.wx.x, S.wy.x, 0, S.wind.x);
    const box = opt.quiet;

    gl.uniform4f(
      at('uQuiet'),
      box ? box.x + box.w / 2 : 0,
      box ? box.y + box.h / 2 : 0,
      box ? box.w / 2 : 0,
      box ? box.h / 2 : 0,
    );

    gl.uniform3f(at('uBall'), ball.x, ball.y, ball.on ? ball.r : 0);
    const live: number[] = [];
    for (let i = 0; i < 32; i += 4) if (drops[i + 2] >= 0) live.push(...drops.subarray(i, i + 4));
    gl.uniform1i(at('uDrops'), live.length / 4);
    if (live.length) gl.uniform4fv(at('uDrop'), live);

    /* The sky, around the sun and with it, and then the water. */
    const shore = Math.max(0, Math.min(T, Math.floor(h * opt.level * f + 0.5)));

    const part = (count: number, x0: number, y0: number, x1: number, y1: number) => {
      if (x1 <= x0 || y1 <= y0) return;
      gl.uniform1i(at('uPart'), count);
      gl.scissor(x0, T - y1, x1 - x0, y1 - y0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const m = R + 3;
    const into = (value: number, most: number) => Math.max(0, Math.min(most, Math.round(value * f)));
    const x0 = into(sx - m, W);
    const x1 = into(sx + m, W);
    const y0 = into(sy - m, shore);
    const y1 = into(sy + m, shore);
    gl.enable(gl.SCISSOR_TEST);
    part(0, 0, 0, W, y0);
    part(0, 0, y0, x0, y1);
    part(1, x0, y0, x1, y1);
    part(0, x1, y0, W, y1);
    part(0, 0, y1, W, shore);
    part(2, 0, shore, W, T);
    gl.disable(gl.SCISSOR_TEST);
  };

  const step = (dt: number) => {
    const point = home();

    if (ball.on) {
      ball.vy += 2300 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.y > floor()) {
        ball.on = false;
        S.x.x = ball.x;
        S.x.v = 0;
        S.y.x = h * opt.level + 4;
        S.y.v = 0;
        S.r.x = ball.r;
        S.draw.x = 0.16;
        S.draw.v = 0.5;
        api.drop({ x: ball.x, y: floor(), hard: 1.5 });
      }
    } else if (begun) {
      pull(S.x, point.x, 30, 9.5, dt);
      pull(S.y, point.y, 46, 9.5, dt);
      pull(S.r, point.r, 38, 10.5, dt);
      pull(S.draw, 1, 5, 4.4, dt);
    }

    pull(S.night, night, 60, 16, dt);
    pull(S.lean, hand.over ? hand.lean * 26 : 0, 20, 9, dt);
    pull(S.sink, sunk * point.r * 1.7, 90, 19, dt);
    pull(S.wx, hand.x, 140, 22, dt);
    pull(S.wy, hand.y, 140, 22, dt);
    pull(S.wind, 0, 36, 5, dt);
    const k = 1 - Math.exp(-dt * 7);

    for (let i = 0; i < 3; i++) {
      ink[i] += (inkTo[i] - ink[i]) * k;
      glow[i] += (glowTo[i] - glow[i]) * k;
    }
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);

    if (real) {
      let dt = Math.min(0.05, real);
      t += dt;

      for (let i = 0; i < 8; i++)
        if (drops[i * 4 + 2] >= 0) {
          drops[i * 4 + 2] += dt;
          if (drops[i * 4 + 2] > 5) drops[i * 4 + 2] = -1;
        }

      for (; dt > 0; dt -= 0.004) step(Math.min(dt, 0.004));
      paint();
    }

    raf = requestAnimationFrame(frame);
  };

  const go = () => {
    if (!raf && ready && on && !calm && !dead) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  const rest = () => {
    const point = home();
    S.x.x = point.x;
    S.y.x = point.y;
    S.r.x = point.r;
    S.draw.x = 1;
    ball.on = false;
    S.sink.x = sunk * point.r * 1.7;
    S.night.x = night;

    for (let i = 0; i < 3; i++) {
      ink[i] = inkTo[i];
      glow[i] = glowTo[i];
    }

    for (const spring of Object.values(S)) spring.v = 0;
    paint();
  };

  start();

  const stop = whenBuilt(gl, built, () => {
    if (!setup()) {
      canvas.parentElement?.setAttribute('data-plain', '');
      return;
    }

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
      paint();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: EngravingScene = {
    size(a: number, b: number) {
      const first = !w;
      w = a;
      h = b;

      if (first && !begun) {
        const point = home();
        S.x.x = point.x;
        S.y.x = point.y;
      }

      if (calm || (begun && S.draw.x > 0.98 && !first)) {
        const point = home();
        S.x.x = point.x;
        S.y.x = point.y;
        S.r.x = point.r;
      }

      if (calm) rest();
      else paint();
    },

    /**
     * Everything is drawn out of one point, and the sun comes up there. With a place to come from, the point
     * falls into the water from there first.
     */
    rise(from?: { x: number; y: number; r?: number }) {
      const point = home();

      if (calm) {
        begun = true;
        rest();
        return;
      }

      S.x.x = point.x;
      S.y.x = h * opt.level + 4;
      S.r.x = 2;
      S.draw.x = 0;
      for (const key of ['x', 'y', 'r', 'draw'] as const) S[key].v = 0;
      drops.fill(-1);
      ball.on = false;

      if (from) {
        const up = 420;
        const fall = Math.max(1, floor() - from.y);
        const time = (up + Math.sqrt(up * up + 2 * 2300 * fall)) / 2300;

        Object.assign(ball, {
          on: true,
          x: from.x,
          y: from.y,
          r: from.r ?? 4,
          vy: -up,
          vx: (point.x - from.x) / time,
        });
      }

      begun = true;
      paint();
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
        if (calm && begun) paint();
      }
    },

    options(engraveOptions: EngraveOptions) {
      opt = engraveOptions;

      if (calm) rest();
      else paint();
    },

    calm(yes: boolean) {
      calm = yes;

      if (yes) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (begun) rest();
      } else go();
    },

    awake(yes: boolean) {
      on = yes;

      if (yes) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    far(yes: boolean) {
      if (yes) pace.drop();
      else paint();
    },

    sink(count: number) {
      sunk = count;
      if (calm && begun) rest();
    },

    move(x: number, y: number, ms: number) {
      const dt = Math.max(8, ms - hand.at);

      if (!hand.over || ms - hand.at > 400) {
        S.wx.x = x;
        S.wy.x = y;
      } else {
        S.wind.x = Math.max(-70, Math.min(70, S.wind.x + (y - hand.y) * 0.5));

        if (y > h * opt.level && Math.hypot(x - hand.x, y - hand.y) / dt > 0.25 && ms - trail > 130) {
          trail = ms;
          api.drop({ x, y, hard: 0.3 });
        }
      }

      hand.x = x;
      hand.y = y;
      hand.at = ms;
      hand.over = true;
      hand.lean = (x / w - 0.5) * 2;
    },

    leave() {
      hand.over = false;
    },

    press(x, y) {
      if (y > h * opt.level) api.drop({ x, y, hard: 1 });
    },

    begin() {
      api.rise();
    },

    /** Something falls into the water. */
    drop({ x, y, hard }: Drop) {
      if (calm) return;
      const i = next++ % 8;
      drops.set([x, Math.max(h * opt.level + 4, y), 0, hard], i * 4);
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

  let trail = 0;
  return api;
}
