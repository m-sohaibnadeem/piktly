import { smooth, wordsAt, type Program } from '../../foundation/matter';
import {
  createShine,
  give,
  LIT,
  soft,
  type Shine,
  type ShineKind,
  type ShineOptions,
} from '../../foundation/shine';
import type { Look } from '../../foundation/scene';

export type PoolOptions = ShineOptions & {
  /** How deep it is, from 0 to 1. The deeper, the wider the light is thrown. */
  deep: number;
  /** The size of a tile, in pixels. */
  tile: number;
};

/** From one place where the water is computed to the next, in pixels, and how many of them there are at most. */
const CELL = 9;
const MOST = 17000;

/**
 * The waves that are always there: a slow swell from several sides, that never comes back the same. Each one has its
 * way, how fast it goes, and how steep it is.
 */
const SWELL = [
  [0.0172, 0.0094, 1.05, 1.9],
  [-0.0118, 0.0205, 1.18, 1.7],
  [0.0243, -0.0151, 1.4, 1.15],
  [-0.0297, -0.0102, 1.55, 0.95],
  [0.0113, 0.0384, 1.85, 0.62],
  [0.0452, 0.0167, 2.1, 0.46],
  [-0.0361, 0.0418, 2.4, 0.36],
];

/* Every little square of light that falls on the water is bent, and lands somewhere on the floor. */
const FALL = `
${LIT}
in vec2 aAt;
uniform sampler2D uSteep;
uniform ivec2 uGrid;
uniform float uDeep;
out float vMuch;
vec2 land(ivec2 at) {
  return (vec2(at) / vec2(uGrid - 1)) * (uSize + 160.) - 80.
    - texelFetch(uSteep, clamp(at, ivec2(0), uGrid - 1), 0).rg * uDeep;
}
void main() {
  /* Where it is pushed together, it is bright. */
  ivec2 at = ivec2(aAt);
  vec2 p = land(at);
  vec2 a = land(at + ivec2(1, 0)) - land(at - ivec2(1, 0));
  vec2 b = land(at + ivec2(0, 1)) - land(at - ivec2(0, 1));
  vec2 step_ = 2. * (uSize + 160.) / vec2(uGrid - 1);
  vMuch = min(step_.x * step_.y / max(abs(a.x * b.y - a.y * b.x), 1e-3), 5.);
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}
`;

const LAND = 'in float vMuch; out vec4 o; void main() { o = vec4(vec3(vMuch * .16), 1.); }';

const FRAG = `
uniform sampler2D uLight, uSteep;
uniform float uDeep, uTile;
vec3 shine(vec2 p) {
  float quiet = 1. - room(p);
  float lit = smoothstep(0., 1.4, uAge);
  float come = smoothstep(uAge * 900. + 40., uAge * 900. - 260., distance(p, uPoint.xy));
  vec2 g = texture(uSteep, (p + 80.) / (uSize + 160.)).rg;
  /* You look at the floor through the same water. */
  vec2 q = p - g * uDeep * .5;
  vec2 cell = q / uTile;
  vec2 f = abs(fract(cell) - .5);
  float line = smoothstep(.5 - 2.6 / uTile, .5 - 1. / uTile, max(f.x, f.y));
  float odd = hash(ivec2(floor(cell)));
  vec2 at = vec2(q.x, uSize.y - q.y) / uSize;
  vec2 split = g * uDeep * .035 / uSize;
  vec3 net = vec3(texture(uLight, at + split).r, texture(uLight, at).r, texture(uLight, at - split).r) / .16;
  net = mix(vec3(1.), net, come);
  net = max(net - .35, 0.);
  float d = distance(p, uPoint.xy);
  vec3 c;
  /* Its shadow lies on the floor, beside it. */
  vec2 s = q - uPoint.xy - vec2(26., 40.) * (1. + uPoint.z * .01);
  float shade = smoothstep(17., 6., length(s)) * step(.1, uPoint.w) * smoothstep(300., 0., uPoint.z);
  if (uNight < .5) {
    vec3 floor_ = mix(uInk, vec3(.86, .97, .97), .4 + .09 * (odd - .5));
    floor_ = mix(floor_, vec3(.93, .985, .98), line * .5);
    c = floor_ * (.8 + .3 * net);
    c = mix(c, vec3(1., 1., .975), clamp((net - 1.) * .3, 0., .92));
    c = mix(c, mix(c, vec3(.93, .985, .985), .72), quiet);
    c *= 1. - shade * .42;
    c += vec3(1.) * pow(clamp(dot(normalize(vec3(-g * 7., 1.)), normalize(vec3(.42, .5, .76))), 0., 1.), 90.)
      * .5 * (1. - quiet);
  } else {
    /* By night it is a lamp that floats, and the whole pool has its light from it. */
    float near = (exp(-d / 105.) * 1.1 + exp(-d / 330.) * .8) * lit;
    vec3 floor_ = uInk * (.34 + .1 * (odd - .5));
    floor_ = mix(floor_, uInk * .6, line * .8);
    vec3 light = mix(mix(uGlow, vec3(1.), .12), mix(uInk, uGlow, .3), smoothstep(0., 420., d));
    c = floor_ * vec3(.3, .36, .48) * (.7 + .35 * net)
      + (floor_ * .75 * (.3 + net) + clamp(net - 1.1, 0., 6.) * .2) * light * near;
    c += uGlow * exp(-d / 26.) * .55 * lit;
    c = mix(c, c * .5, quiet);
  }
  /* The ball, with a bright side, so that it is round. */
  vec2 o_ = p - uPoint.xy + vec2(0., uPoint.z * .55);
  float r = length(o_);
  const float R = 10.;
  float in_ = smoothstep(.6, -.6, r - R) * step(.1, uPoint.w);
  float up = sqrt(max(0., 1. - r * r / (R * R)));
  float side = min(1., dot(vec3(o_ / R, up), normalize(vec3(-.45, -.7, .6))));
  vec3 ball = uNight < .5 ? uGlow * (.72 + .36 * side) + pow(max(side, 0.), 24.) * .5
    : mix(uGlow, vec3(1.), .35 + .3 * up);
  c *= 1. - .22 * smoothstep(R + 5., R, r) * step(uNight, .5) * step(.1, uPoint.w) * step(uPoint.z, 1.);
  return mix(c, ball, in_);
}
`;

export function createPool(canvas: HTMLCanvasElement, look: () => Look, options: PoolOptions) {
  let fall: Program;
  let slopes: WebGLTexture;
  let light: WebGLTexture;
  let frame: WebGLFramebuffer;
  let field: WebGLVertexArrayObject;
  let count = 0;
  let cols = 0;
  let rows = 0;
  let now = new Float32Array(0);
  let was = new Float32Array(0);
  let free = new Float32Array(0);
  let quiet = new Float32Array(0);
  let steepness = new Float32Array(0);
  let small = [0, 0];
  let left = 0;
  const speed = { x: 0, y: 0 };
  const last = { x: 0, y: 0, on: false };

  const cell = (x: number, y: number, w: number, h: number) => ({
    i: ((x + 80) / (w + 160)) * (cols - 1),
    j: ((y + 80) / (h + 160)) * (rows - 1),
  });

  /* Pushes the water down there, and what goes down comes up around it. */
  const push = (s: Shine<PoolOptions>, x: number, y: number, r: number, much: number) => {
    const { i, j } = cell(x, y, s.w, s.h);
    const wide = Math.ceil(r * 1.6);

    for (let b = Math.max(1, Math.floor(j - wide)); b <= Math.min(rows - 2, j + wide); b++)
      for (let a = Math.max(1, Math.floor(i - wide)); a <= Math.min(cols - 2, i + wide); a++) {
        const d = Math.hypot(a - i, b - j) / r;
        now[b * cols + a] += much * (1 - d * d) * Math.exp(-d * d * 1.4);
      }
  };

  const steep = (s: Shine<PoolOptions>, x: number, y: number) => {
    const { i, j } = cell(x, y, s.w, s.h);
    const a = Math.max(1, Math.min(cols - 2, Math.round(i)));
    const k = Math.max(1, Math.min(rows - 2, Math.round(j))) * cols + a;
    return { x: now[k + 1] - now[k - 1], y: now[k + cols] - now[k - cols] };
  };

  /* How steep the water is everywhere. */
  const slope = ({ w, h, t }: Shine<PoolOptions>) => {
    steepness.fill(0);

    SWELL.forEach(([ax, ay, fast, steep], n) => {
      const c = new Float32Array(cols);
      const d = new Float32Array(cols);

      for (let i = 0; i < cols; i++) {
        const angle = ax * ((i / (cols - 1)) * (w + 160) - 80);
        c[i] = Math.cos(angle) * steep;
        d[i] = Math.sin(angle) * steep;
      }

      for (let j = 0, k = 0; j < rows; j++) {
        const angle = ay * ((j / (rows - 1)) * (h + 160) - 80) + fast * t + n * 1.7;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        for (let i = 0; i < cols; i++, k += 2) {
          const wave = c[i] * cos - d[i] * sin;
          steepness[k] += ax * wave;
          steepness[k + 1] += ay * wave;
        }
      }
    });

    for (let j = 1; j < rows - 1; j++)
      for (let i = 1, k = j * cols + 1; i < cols - 1; i++, k++) {
        steepness[2 * k] = (steepness[2 * k] + (now[k + 1] - now[k - 1]) * 0.05) * quiet[k];
        steepness[2 * k + 1] = (steepness[2 * k + 1] + (now[k + cols] - now[k - cols]) * 0.05) * quiet[k];
      }

    return steepness;
  };

  const flow = () => {
    for (let j = 1; j < rows - 1; j++)
      for (let i = 1, k = j * cols + 1; i < cols - 1; i++, k++) {
        const next = (now[k - 1] + now[k + 1] + now[k - cols] + now[k + cols]) * 0.5 - was[k];
        was[k] = next * 0.986 * free[k];
      }

    [now, was] = [was, now];
  };

  const home = (s: Shine<PoolOptions>, t: number) => ({
    x: s.w * (0.5 + 0.17 * Math.sin(t * 0.13)),
    y: s.h * (0.55 + 0.07 * Math.sin(t * 0.19 + 1)),
  });

  const kind: ShineKind<PoolOptions> = {
    frag: FRAG,
    more: [[FALL, LAND]],
    room: [14, 130],
    own: true,

    setup({ gl }, [made]) {
      fall = made;
      slopes = gl.createTexture()!;
      light = gl.createTexture()!;
      frame = gl.createFramebuffer()!;
      field = gl.createVertexArray()!;
      cols = 0;
      small = [0, 0];
    },

    size(s) {
      const { gl, w, h } = s;
      const step = Math.max(CELL, Math.sqrt(((w + 160) * (h + 160)) / MOST));
      const c = Math.round((w + 160) / step);
      const r = Math.round((h + 160) / step);
      const grew = c !== cols || r !== rows;

      if (grew) {
        cols = c;
        rows = r;
        now = new Float32Array(c * r);
        was = new Float32Array(c * r);
        free = new Float32Array(c * r);
        quiet = new Float32Array(c * r);
        steepness = new Float32Array(c * r * 2);
        const at = new Float32Array(c * r * 2);
        const of = new Uint16Array((c - 1) * (r - 1) * 6);

        for (let j = 0, k = 0; j < r; j++)
          for (let i = 0; i < c; i++, k += 2) {
            at[k] = i;
            at[k + 1] = j;
          }

        for (let j = 0, k = 0; j < r - 1; j++)
          for (let i = 0; i < c - 1; i++, k += 6) {
            const a = j * c + i;
            of.set([a, a + 1, a + c, a + 1, a + c + 1, a + c], k);
          }

        count = of.length;
        gl.bindVertexArray(field);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, of, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
      }

      /* At the rim the waves run out, so that none comes back from a wall that is not there. */
      for (let j = 0, k = 0; j < r; j++)
        for (let i = 0; i < c; i++, k++) {
          free[k] = 0.9 + 0.1 * smooth(0, 7, Math.min(i, j, c - 1 - i, r - 1 - j));
          const away = wordsAt(s.boxes, (i / (c - 1)) * (w + 160) - 80, (j / (r - 1)) * (h + 160) - 80);
          quiet[k] = 0.25 + 0.75 * smooth(14, 130, away);
        }
    },

    step(s, dt) {
      const { point, hand, w, h } = s;
      left += dt;

      while (left > 0.016) {
        left -= 0.016;
        flow();
      }

      /* It goes where the water goes, and the hand draws it along a little. */
      const own = home(s, s.t);
      const slope = steep(s, point.x, point.y);
      const pull = hand.k * 0.75;
      const to = { x: own.x + (hand.x - own.x) * pull, y: own.y + (hand.y - own.y) * pull };
      speed.x += ((to.x - point.x) * (2.2 + 5 * pull) - speed.x * 2.6 - slope.x * 95) * dt;
      speed.y += ((to.y - point.y) * (2.2 + 5 * pull) - speed.y * 2.6 - slope.y * 95) * dt;
      point.x = Math.max(12, Math.min(w - 12, point.x + speed.x * dt));
      point.y = Math.max(12, Math.min(h - 12, point.y + speed.y * dt));
      const fast = Math.hypot(speed.x, speed.y);
      if (fast > 14) push(s, point.x, point.y, 1.5, Math.min(1, fast / 260) * 0.5);

      if (hand.on && last.on) {
        const way = Math.hypot(hand.x - last.x, hand.y - last.y);
        const parts = Math.min(6, Math.ceil(way / 14));

        for (let i = 1; way > 1 && i <= parts; i++)
          push(
            s,
            last.x + ((hand.x - last.x) * i) / parts,
            last.y + ((hand.y - last.y) * i) / parts,
            1.9,
            -Math.min(1, way / 24) * 0.5,
          );
      }

      Object.assign(last, { x: hand.x, y: hand.y, on: hand.on });
      return true;
    },

    begin(s) {
      speed.x = speed.y = 0;
      push(s, s.point.x, s.point.y, 3.6, -4);
    },

    press: (s, x, y) => push(s, x, y, 3.6, -4),

    rest(s) {
      Object.assign(s.point, home(s, 0));
      now.fill(0);
      was.fill(0);
    },

    before(s) {
      const { gl, w, h } = s;
      const wide = Math.max(1, Math.round(w * Math.min(s.dpr, 1) * 0.5));
      const high = Math.max(1, Math.round((h * wide) / w));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, slopes);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, cols, rows, 0, gl.RG, gl.FLOAT, slope(s));
      soft(gl);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);

      if (small[0] !== wide || small[1] !== high) {
        small = [wide, high];
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, light);
        soft(gl);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, light, 0);
      }

      gl.activeTexture(gl.TEXTURE0);
      gl.viewport(0, 0, wide, high);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      fall.use();
      give(gl, s, fall.at);
      gl.uniform1i(fall.at('uRoom'), 0);
      gl.uniform1i(fall.at('uSteep'), 1);
      gl.uniform2i(fall.at('uGrid'), cols, rows);
      gl.uniform1f(fall.at('uDeep'), 150 + s.opt.deep * 420);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(field);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    },

    give(s, at, gl) {
      gl.uniform1f(at('uDeep'), 150 + s.opt.deep * 420);
      gl.uniform1f(at('uTile'), s.opt.tile);
      gl.uniform1i(at('uSteep'), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, light);
      gl.uniform1i(at('uLight'), 2);
      gl.activeTexture(gl.TEXTURE0);
    },
  };

  return createShine(kind, canvas, look, options);
}
