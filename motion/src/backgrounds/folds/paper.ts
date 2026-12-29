import { NOISE, smooth } from '../../foundation/matter';
import type { Look } from '../../foundation/scene';
import { createSurface, type Kind, type Shared, type Surface } from '../../foundation/surface';

export type FoldsOptions = Shared & {
  /** How steep the folds stand, from 0 to 1. */
  fold: number;
  /** How wide one of them is. */
  size: number;
};

/* The fold of Koryo Miura: the whole sheet is folded at once, and lies flat again with one pull. */
const FRAG = `
in vec2 vAt;
uniform vec2 uSize;
uniform float uDpr, uNight, uFade, uCell, uFront;
uniform vec3 uPaper, uGlow, uFrom;
uniform vec4 uPoint;
uniform highp sampler2D uSheet, uSkin;
uniform int uMuch;
out vec4 o;
float tri(float x) {
  return abs(fract(x * .5) * 2. - 1.);
}
/** How far it is folded there. It is known at the corners of the faces, so that every face stays flat. */
float corner(vec2 c) {
  return texelFetch(uSheet, clamp(ivec2(c) + 2, ivec2(0), textureSize(uSheet, 0) - 1), 0).r;
}
vec2 K() {
  return vec2(uCell, uCell * .92);
}
/** Into the sheet: x along the folds, y across them. */
vec2 into(vec2 p) {
  vec2 k = K();
  return vec2(p.x / k.x, (p.y - tri(p.x / k.x) * uCell * .46) / k.y);
}
vec2 outof(vec2 q) {
  vec2 k = K();
  return vec2(q.x * k.x, q.y * k.y + tri(q.x) * uCell * .46);
}
/** Between them. */
float much(vec2 q) {
  return texture(uSheet, (q + 2.5) / vec2(textureSize(uSheet, 0))).r;
}
void main() {
  vec2 p = vAt * uSize;
  vec2 q = into(p);
  vec2 c = floor(q);
  vec2 f = q - c;
  float up = mod(c.y, 2.);
  /* a ridge above or below */
  float h00 = mod(c.y, 2.) * corner(c);
  float h10 = mod(c.y, 2.) * corner(c + vec2(1., 0.));
  float h01 = (1. - up) * corner(c + vec2(0., 1.));
  float h11 = (1. - up) * corner(c + 1.);
  float H = uCell * .5;
  float h = mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y) * H;
  vec2 a = outof(c);
  vec2 bx = outof(c + vec2(1., 0.)) - a;
  vec2 by = vec2(0., K().y);
  vec3 X = vec3(bx, (mix(h10 - h00, h11 - h01, f.y)) * H);
  vec3 Y = vec3(by, (mix(h01 - h00, h11 - h10, f.x)) * H);
  vec3 n = normalize(cross(X, Y));
  vec3 skin = texelFetch(uSkin, ivec2(gl_FragCoord.xy), 0).rgb;
  float fibre = skin.r;
  n = normalize(n + vec3((skin.gb - .5) * .035, 0.));
  vec3 L = normalize(mix(vec3(-.62, -.58, .62), vec3(-.5, -.62, .55), uNight));
  float lit = max(dot(n, L), 0.) / L.z;
  lit = lit > 1. ? 1. + (lit - 1.) * .3 : lit;
  /* What stands in the way of the light, where anything stands. */
  float open = 1.;
  vec2 to = normalize(L.xy);
  float rise = L.z / length(L.xy);
  if (uMuch > 0) {
    vec2 grid = 1. / vec2(textureSize(uSheet, 0));
    float dx = to.x * .085;
    float dy = to.y * .085 / .92;
    float fx = q.x;
    float fy = p.y / (uCell * .92);
    float drop = rise * uCell * .085;
    float most = -9.;
    for (int i = 1; i < 11; i++) {
      fx += dx;
      fy += dy;
      vec2 s = vec2(fx, fy - tri(fx) * .5);
      most = max(most, (1. - tri(s.y)) * texture(uSheet, (s + 2.5) * grid).r * H - float(i) * drop);
    }
    open = 1. - smoothstep(-1., 5., most - h);
  }
  float m = much(q);
  float dv = (up > .5 ? 1. - f.y : f.y);
  /* 0 in the valley, 1 on the ridge */
  float valley = mix(1., .84 + .16 * smoothstep(0., .6, dv), min(m, 1.));
  vec3 sky = mix(vec3(.965, .975, 1.), vec3(.72, .84, 1.02), uNight);
  vec3 sun = mix(vec3(1.03, 1.005, .97), vec3(.8, .92, 1.06), uNight);
  float amb = mix(.68, .5, uNight);
  vec3 col = uPaper * (sky * amb * valley + sun * (1. - amb) * lit * mix(.3, 1., open));
  /* Light comes back from the face opposite. */
  col += uPaper * vec3(1., .93, .82) * (1. - open) * .05 * m;
  col *= 1. + (fibre - .5) * mix(.045, .1, uNight);
  /* The crease itself is worn: a hair of light on a ridge, a hair of shade in a valley. */
  float px = 1. / K().y;
  float cr = min(f.y, 1. - f.y) / px;
  bool ridge = (f.y < .5) == (up > .5);
  float seen = smoothstep(.03, .3, m);
  float line = smoothstep(1.1, .1, cr) * seen;
  col *= 1. + line * (ridge ? .1 : -.16);
  float side = min(f.x, 1. - f.x) * uCell;
  col *= 1. - smoothstep(1., .1, side) * seen * .06;
  /* Where it was folded once and lies flat now. */
  float memory = (smoothstep(1., .2, cr) + smoothstep(1., .2, side) * .7) * (1. - seen)
    * smoothstep(uFront - 60., uFront - 260., distance(p, uFrom.xy));
  col *= 1. - memory * .035;
  if (uPoint.w > 0.) {
    float r = uPoint.w;
    vec2 at = uPoint.xy - vec2(0., uPoint.z * .55);
    vec2 sh = p + to * (uPoint.z + r) / rise - uPoint.xy;
    col *= 1. - .34 * (1. - uNight) * smoothstep(r * 1.7, r * .4, length(sh)) / (1. + uPoint.z * .02);
    vec3 lp = vec3(uPoint.xy - p, 10. + uPoint.z - h);
    float ll = length(lp);
    float got = max(dot(n, lp / ll), 0.) * smoothstep(mix(230., 600., uNight), mix(130., 360., uNight), ll);
    col += uGlow * mix(.16, .5, uNight) * mix(uPaper, vec3(.36), uNight) * got * 1.6
      / (1. + pow(ll / mix(26., 78., uNight), 2.));
    float d = distance(p, at);
    vec3 b3 = vec3((p - at) / r, 0.);
    b3.z = sqrt(max(0., 1. - dot(b3.xy, b3.xy)));
    vec3 ball = mix(uGlow * (.62 + .5 * max(dot(b3, normalize(vec3(-.6, -.6, .8))), 0.)), uGlow * 1.05,
      uNight);
    col = mix(col, ball, smoothstep(r + .6, r - .6, d));
  }
  float al = 1. - smoothstep(uFade, 1., vAt.y);
  o = vec4(min(col, 1.) * al, al);
}
`;

/** The fibres of the paper. */
const SKIN = `
in vec2 vAt;
uniform vec2 uSize;
out vec4 o;
${NOISE}
void main() {
  vec2 p = vAt * uSize;
  vec2 fib = p * .9;
  o = vec4(noise(fib) * .5 + noise(fib * vec2(.22, 2.2) + 9.) * .3 + noise(fib * vec2(2.4, .3) + 40.) * .2,
    noise(p * 1.1), noise(p * 1.1 + 77.), 1.);
}
`;

type Wave = { x: number; y: number; r: number; k: number };

export function createFolds(canvas: HTMLCanvasElement, look: () => Look, options: FoldsOptions) {
  let front = 0;
  let from = { x: 0, y: 0 };
  let waves: Wave[] = [];
  let fold = options.fold;
  let vf = 0;
  let nx = 0;
  let ny = 0;
  let sheet = new Float32Array(0);
  let shown = new Float32Array(0);
  let flat = new Float32Array(0);
  let told = 0;
  let tex: WebGLTexture | null = null;
  let open = false;
  const go = { x: 0, vx: 0, row: 0, hop: 0, y0: 0, to: 0, rest: 0 };

  const cell = (surface: Surface<FoldsOptions>) =>
    surface.opt.size * Math.min(1, Math.max(0.62, surface.w / 1000));

  const zig = (surface: Surface<FoldsOptions>, x: number) => {
    const v = (x / cell(surface)) * 0.5;
    return Math.abs((v - Math.floor(v)) * 2 - 1) * cell(surface) * 0.46;
  };

  const valley = (surface: Surface<FoldsOptions>, row: number, x: number) =>
    row * 2 * cell(surface) * 0.92 + zig(surface, x);

  const rowAt = (surface: Surface<FoldsOptions>, x: number, y: number) =>
    Math.round((y - zig(surface, x)) / (2 * cell(surface) * 0.92));

  const far = (surface: Surface<FoldsOptions>) => Math.hypot(surface.w, surface.h) + 400;

  const free = (surface: Surface<FoldsOptions>, x: number, y: number) =>
    !surface.boxes.some(
      (box) => x > box.x - 18 && x < box.x + box.w + 18 && y > box.y - 18 && y < box.y + box.h + 18,
    );

  const spot = (surface: Surface<FoldsOptions>, i: number, j: number) => {
    const c = cell(surface);
    const x = (i - 2) * c;
    return [x, (j - 2) * c * 0.92 + zig(surface, x)];
  };

  const words = (surface: Surface<FoldsOptions>, x: number, y: number) => {
    let d = 1e5;

    for (const box of surface.boxes)
      d = Math.min(
        d,
        Math.hypot(
          Math.max(Math.abs(x - box.x - box.w / 2) - box.w / 2, 0),
          Math.max(Math.abs(y - box.y - box.h / 2) - box.h / 2, 0),
        ),
      );

    return d;
  };

  const crease = (surface: Surface<FoldsOptions>) => {
    const c2 = cell(surface) ** 2;

    for (let j = 0, index = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, index++) {
        const [x, y] = spot(surface, i, j);
        let f = open ? fold * smooth(0, 340, front - Math.hypot(x - from.x, y - from.y)) : 0;

        f *=
          1 -
          surface.hand.k *
            0.94 *
            Math.exp(-((x - surface.hand.x) ** 2 + (y - surface.hand.y) ** 2) / (c2 * 5.5));

        for (const wave of waves) {
          const distance = Math.hypot(x - wave.x, y - wave.y) - wave.r;
          f += wave.k * Math.exp((-distance * distance) / (c2 * 0.9));
        }

        sheet[index] = Math.max(0, Math.min(1.3, f * flat[index]));
      }
  };

  const kind: Kind<FoldsOptions> = {
    frag: FRAG,
    skin: SKIN,
    setup(surface) {
      tex = surface.gl.createTexture();
      nx = 0;
    },

    size(surface) {
      const { gl } = surface;
      const c = cell(surface);
      const a = Math.ceil(surface.w / c) + 5;
      const b = Math.ceil(surface.h / (c * 0.92)) + 6;

      if (a !== nx || b !== ny) {
        nx = a;
        ny = b;
        sheet = new Float32Array(a * b);
        shown = new Float32Array(a * b);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, a, b, 0, gl.RED, gl.HALF_FLOAT, null);

        for (const [k, q] of [
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, q);
      }

      flat = new Float32Array(a * b);

      for (let j = 0, index = 0; j < b; j++)
        for (let i = 0; i < a; i++, index++) {
          const [x, y] = spot(surface, i, j);

          const calm =
            0.74 + 0.3 * Math.sin(x * 0.0037 + y * 0.0021 + 1) * Math.sin(y * 0.0049 - x * 0.0013 + 2.2);

          flat[index] = calm * smooth(12, 12 + c * 1.5, words(surface, x, y));
        }
    },

    begin(surface, a) {
      from = { ...a };
      front = 1;
      open = true;
      go.x = a.x;
      go.row = rowAt(surface, a.x, a.y);
      go.y0 = a.y;
      go.hop = 0.001;
      go.to = a.x;
    },

    step(surface, dt) {
      let busy = false;

      if (open && front < far(surface)) {
        front += (260 + front * 2.1) * dt;
        busy = true;
      }

      vf += ((surface.opt.fold - fold) * 60 - vf * 12) * dt;
      fold += vf * dt;
      if (Math.abs(surface.opt.fold - fold) + Math.abs(vf) > 0.001) busy = true;

      for (const wave of waves) {
        wave.r += (420 + wave.r * 0.9) * dt;
        wave.k *= Math.exp(-dt * 1.35);
      }

      waves = waves.filter((wave) => wave.k > 0.02);
      if (waves.length) busy = true;
      /* The point rolls along the bottom of a fold, and hops into the next one when the hand is there. */
      if (!open) return busy;
      if (go.hop > 0) {
        go.hop += dt / 0.34;
        const y1 = valley(surface, go.row, surface.point.x);
        const k = Math.min(1, go.hop);
        surface.point.y = go.y0 + (y1 - go.y0) * k;
        surface.point.z = Math.sin(Math.PI * k) * 26;

        if (k >= 1) {
          go.hop = 0;
          surface.point.z = 0;
        }

        return true;
      }

      if (surface.hand.on) {
        go.to = surface.hand.x + (surface.hand.x > surface.point.x ? -1 : 1) * cell(surface) * 1.6;
        const row = rowAt(surface, surface.point.x, surface.hand.y);

        if (row !== go.row && Math.abs(surface.hand.y - surface.point.y) > cell(surface) * 1.1) {
          const n = go.row + Math.sign(row - go.row);

          if (free(surface, surface.point.x, valley(surface, n, surface.point.x))) {
            go.row = n;
            go.y0 = surface.point.y;
            go.hop = 0.001;
            return true;
          }
        }
      }

      const a = (go.to - go.x) * 14 - go.vx * 5.4;
      go.vx += Math.max(-1500, Math.min(1500, a)) * dt;
      go.vx = Math.max(-760, Math.min(760, go.vx));
      const x = go.x + go.vx * dt;

      if (free(surface, x, valley(surface, go.row, x)) && x > 8 && x < surface.w - 8) go.x = x;
      else {
        go.vx *= -0.35;
        go.to = go.x;
      }

      surface.point.x = go.x;
      surface.point.y = valley(surface, go.row, go.x);
      if (Math.abs(go.vx) > 1.5 || (surface.hand.on && Math.abs(go.to - go.x) > 1)) busy = true;
      return busy;
    },

    press(surface, x, y) {
      waves.push({ x, y, r: 0, k: 0.75 });
      if (waves.length > 4) waves.shift();
    },

    rest(surface) {
      from = { x: surface.point.x, y: surface.point.y };
      front = far(surface) * 2;
      fold = surface.opt.fold;
      waves = [];
      open = true;
      go.x = surface.point.x;
      go.row = rowAt(surface, go.x, surface.point.y);
      surface.point.y = valley(surface, go.row, go.x);
    },

    changed(surface, tiles, all) {
      crease(surface);
      const c = cell(surface);

      if (!all) {
        for (let j = 0, index = 0; j < ny; j++)
          for (let i = 0; i < nx; i++, index++)
            if (Math.abs(sheet[index] - shown[index]) > 0.002) {
              const [x, y] = spot(surface, i, j);
              tiles.mark(x - c, y - c * 1.4, x + c * 2, y + c * 2.4);
              shown[index] = sheet[index];
            }

        if (told !== front) tiles.ring(from.x, from.y, told - 270, front);
      } else shown.set(sheet);

      told = front;
    },

    grade(surface, x0, y0, x1, y1) {
      const c = cell(surface);
      const i1 = Math.min(nx - 1, Math.ceil(x1 / c) + 2);
      const j1 = Math.min(ny - 1, Math.ceil(y1 / (c * 0.92)) + 2);

      for (let j = Math.max(0, Math.floor(y0 / (c * 0.92) - 0.5) - 1 + 1); j <= j1; j++)
        for (let i = Math.max(0, Math.floor(x0 / c) + 1); i <= i1; i++)
          if (sheet[j * nx + i] > 0.004) return 1;

      return 0;
    },
    light: (surface) => (surface.night ? [220, 600] : [230, 230]),
    give(surface, run) {
      const { gl } = surface;
      gl.uniform1f(run('uCell'), cell(surface));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RED, gl.FLOAT, sheet);
      gl.uniform1f(run('uFront'), front);
      gl.uniform3f(run('uFrom'), from.x, from.y, 0);
    },
  };

  return createSurface(kind, canvas, look, options);
}
