import { sheet, type Program } from '../../foundation/matter';
import {
  createShine,
  give,
  LIT,
  PRESSES,
  soft,
  type Shine,
  type ShineKind,
  type ShineOptions,
} from '../../foundation/shine';
import type { Look } from '../../foundation/scene';
import { cast } from '../../foundation/cast';
import { DRIFT, drift } from './drift';

export type MistOptions = ShineOptions & {
  /** How thick it is, from 0 to 1. */
  thick: number;
};

/** The words that the light meets, and the corner that they are counted from. */
export type Letters = () => { list: Element[]; at: { left: number; top: number } };

/** How often it is looked at in each of the two rounds. The second one looks at the first, so it counts as the square. */
const LOOKS = 11;

/** How much of what is left of the way every look of the second round goes on. The first round fills exactly that. */
const STEP = 0.165;

/** The longer side of the pictures of the rays and of the fog, in dots. */
const RAY = 600;
const SEEN = 760;

const ALL =
  'out vec2 vAt; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vAt = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';

/* From here towards the light: how much of that way goes through letters. What is near counts for more. */
const RAYS = `
uniform sampler2D uFrom;
uniform vec2 uLamp;
uniform bool uFar;
in vec2 vAt;
out vec4 o;
void main() {
  float sum = 0.;
  float all = 0.;
  vec2 at = vAt;
  float left = 1.;
  float any = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < ${LOOKS}; i++) {
    float w = uFar ? left * (.3 + .7 * left) : 1.;
    sum += texture(uFrom, uFar ? at : mix(vAt, uLamp, ${STEP} * (float(i) + any) / ${LOOKS}.)).r * w;
    all += w;
    at = mix(at, uLamp, ${STEP});
    left *= 1. - ${STEP};
  }
  o = vec4(vec3(sum / all), 1.);
}
`;

/** How light the mist can be at night, from 0 to 1. White stands out from it three times and more. */
const MOST = 0.24;

/* All of it is soft, so it is worked out small, and shown large. */
const FOG = `
${LIT}
uniform sampler2D uRays, uDrift;
uniform float uThick;
uniform vec4 uWords;
in vec2 vAt;
out vec4 o;
vec3 fog_(vec2 p) {
  vec2 at = p / uSize;
  float big = max(uSize.x, 700.);
  vec2 l = p - uPoint.xy;
  float d = length(l) / big;
  float lit = smoothstep(0., 1.6, uAge);
  vec2 q = p / 1250.;
  float t = uTime * .0115;
  float turn = texture(uDrift, q * .7 - t * .6).r;
  float fog = smoothstep(.12, .88, texture(uDrift, q * vec2(.8, 1.5) + vec2(t, t * .3) + turn * .3).r);
  /* A press blows a hole into it, and it closes again. */
  for (int i = 0; i < ${PRESSES}; i++) {
    vec3 w = uWaves[i];
    if (w.z < 6.) {
      float r = distance(p, w.xy);
      float far = 260. * (1. - exp(-w.z * 2.4));
      fog *= 1. - .85 * smoothstep(far, far * .3, r) * exp(-w.z * .8);
      fog += .3 * exp(-pow((r - far) / 34., 2.)) * exp(-w.z * 1.5);
    }
  }
  float thick = mix(.45, 1.25, uThick) * (.5 + fog);
  float quiet = 1. - room(p);
  /* As far as the light has come by now. */
  float come = smoothstep(uAge * 1.1 + .05, uAge * 1.1 - .25, d);
  float ray = texture(uRays, vec2(at.x, 1. - at.y)).r * come;
  float halo = exp(-d * 5.2) * .62 + exp(-d * 1.7) * .4;
  float core = exp(-d * 26.);
  if (uNight < .5) {
    /* By day the words stand in the mist, and throw their shadow through it. */
    vec3 air = mix(vec3(1.), uInk, .1 + .13 * thick * (1. - halo * .6));
    vec3 warm = mix(uGlow, vec3(1., .96, .9), .62);
    vec3 c = mix(air, warm, clamp(halo * .95 * (.62 + thick * .3), 0., 1.) * lit);
    c = mix(c, mix(uGlow, vec3(1.), .25), core * .8 * lit);
    float shade = smoothstep(.015, .5, ray) * (.55 + thick * .3) * exp(-d * .75);
    c = mix(c, mix(uInk, uGlow, .12 * exp(-d * 4.)), shade * .8 * (1. - quiet * .72));
    return c;
  }
  /* By night they are holes in the dark, and it is the light that comes out of them. */
  vec3 dark = mix(vec3(.047, .052, .066), uInk * .16, .5 * thick * (1. - at.y * .4));
  vec3 c = dark + uGlow * (halo * .2 * thick + core * .3) * lit;
  float beam = pow(clamp(ray * 1.9, 0., 1.), 1.25) * (.4 + thick * .55) * exp(-d * 1.05) * 1.7;
  c += mix(uInk, uGlow, exp(-d * 1.4)) * beam * (1. - quiet * .72);
  /* Right behind them it gets warmer and not lighter, so that white words stay readable. Past them it may
     shine. */
  vec2 off = max(max(uWords.xy - p, p - uWords.zw), 0.);
  float most = mix(${MOST}, 1., smoothstep(0., .24, length(off) / big));
  float much = dot(c * c, vec3(.2126, .7152, .0722));
  c = mix(c, uGlow * vec3(1., .86, .62) * sqrt(much), .8 * smoothstep(.01, .2, much) * exp(-d * 1.5));
  much = max(dot(c * c, vec3(.2126, .7152, .0722)), .0001);
  return c * sqrt(most * (1. - exp(-much / most)) / much);
}
void main() {
  o = vec4(clamp(fog_(vec2(vAt.x, 1. - vAt.y) * uSize), 0., 1.), 1.);
}
`;

const FRAG =
  'uniform sampler2D uFog; vec3 shine(vec2 p) { return texture(uFog, vec2(p.x, uSize.y - p.y) / uSize).rgb; }';

export function createMist(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: MistOptions,
  letters: Letters,
) {
  let rays: Program;
  let fog: Program;
  let air: WebGLTexture;
  let whole: ReturnType<typeof sheet>;
  let words: WebGLTexture;
  let one: ReturnType<typeof sheet>;
  let two: ReturnType<typeof sheet>;
  const speed = { x: 0, y: 0 };
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;

  /* Where the letters are, and not the whole line that they stand in. */
  const place = () => {
    const { list, at } = letters();
    const range = document.createRange();
    if (list[0]) range.selectNodeContents(list[0]);
    return { rect: range.getBoundingClientRect(), at };
  };

  /* It hangs behind the middle of the words, at their foot, and swings there. */
  const home = (s: Shine<MistOptions>, t: number) => {
    const { rect, at } = place();
    const swing = Math.sin(t * 0.31);
    if (!rect.width) return { x: s.w * (0.5 + 0.2 * swing), y: s.h * 0.62 };

    return {
      x: rect.left - at.left + rect.width * (0.46 + 0.26 * swing),
      y: rect.bottom - at.top - rect.height * (0.2 - 0.06 * Math.sin(t * 0.47)),
    };
  };

  const kind: ShineKind<MistOptions> = {
    frag: FRAG,
    more: [
      [ALL, RAYS],
      [ALL, FOG],
    ],
    room: [6, 44],

    setup({ gl }, [first, second]) {
      rays = first;
      fog = second;
      whole = sheet(gl, gl.RGBA8, gl.LINEAR);
      air = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, air);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, DRIFT, DRIFT, 0, gl.RED, gl.UNSIGNED_BYTE, drift());
      soft(gl, gl.REPEAT);
      gl.activeTexture(gl.TEXTURE0);
      words = gl.createTexture()!;
      one = sheet(gl, gl.RGBA8, gl.LINEAR);
      two = sheet(gl, gl.RGBA8, gl.LINEAR);
    },

    size({ gl, w, h }) {
      const scale = Math.min(1, RAY / Math.max(w, h));
      const small = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
      [pen.canvas.width, pen.canvas.height] = small;
      const { list, at } = letters();
      cast(pen, list, at, scale);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, words);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pen.canvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

      soft(gl);

      gl.activeTexture(gl.TEXTURE0);
    },

    step(s, dt) {
      const { point, hand } = s;
      const own = home(s, s.t);
      const to = { x: own.x + (hand.x - own.x) * hand.k, y: own.y + (hand.y - own.y) * hand.k };
      speed.x += ((to.x - point.x) * 30 - speed.x * 10) * dt;
      speed.y += ((to.y - point.y) * 30 - speed.y * 10) * dt;
      point.x += speed.x * dt;
      point.y += speed.y * dt;
      return true;
    },

    rest(s) {
      Object.assign(s.point, home(s, 0));
    },

    before(s) {
      const { gl, point, w, h } = s;

      /* A weak computer has fewer dots to paint, and here as well. */
      const part = Math.min(1, s.dpr) / Math.max(w, h);
      const [thin, wide] = [RAY, SEEN].map((most) =>
        [w, h].map((side) => Math.max(1, Math.round(side * Math.min(1, most * part)))),
      );
      one.size(thin[0], thin[1]);
      two.size(thin[0], thin[1]);
      rays.use();
      gl.viewport(0, 0, thin[0], thin[1]);
      gl.uniform2f(rays.at('uLamp'), point.x / w, 1 - point.y / h);
      gl.uniform1i(rays.at('uFrom'), 1);
      gl.activeTexture(gl.TEXTURE1);

      /* First what lies between two looks of the second round, and then those. */
      for (const [from, into, far] of [
        [words, two.frame, 0],
        [two.tex, one.frame, 1],
      ] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, into);
        gl.bindTexture(gl.TEXTURE_2D, from);
        gl.uniform1i(rays.at('uFar'), far);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      whole.size(wide[0], wide[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, whole.frame);
      gl.viewport(0, 0, wide[0], wide[1]);
      fog.use();
      give(gl, s, fog.at);
      gl.uniform1f(fog.at('uThick'), s.opt.thick);
      const { rect, at } = place();
      gl.uniform4f(
        fog.at('uWords'),
        rect.left - at.left,
        rect.top - at.top,
        rect.right - at.left,
        rect.bottom - at.top,
      );
      gl.bindTexture(gl.TEXTURE_2D, one.tex);
      gl.uniform1i(fog.at('uRays'), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, air);
      gl.uniform1i(fog.at('uDrift'), 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },

    give(_, at, gl) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, whole.tex);
      gl.uniform1i(at('uFog'), 1);
      gl.activeTexture(gl.TEXTURE0);
    },
  };

  return createShine(kind, canvas, look, options);
}
