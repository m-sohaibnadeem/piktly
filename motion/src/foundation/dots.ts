import { ALL_V, NOISE, program, sheet, smooth, wordsAt, type Program } from './matter';
import { createPlay, type Play, type PlayScene } from './play';
import type { Look } from './scene';
import { build } from './shader';

/**
 * A picture that is made of nothing but dots, as in print. What the picture is at a place is asked once
 * for every dot and not once for every pixel, so even a whole sky costs next to nothing.
 */
export type Dots<O> = Play<O> & {
  /** How long ago they were let go, in seconds. */
  age: number;
  /** Where that was. */
  from: { x: number; y: number };
  /** The last few times that somebody pressed, and how long ago that was. */
  waves: { x: number; y: number; age: number }[];
  /** How many there are, across and down. */
  cols: number;
  rows: number;
};

export type DotsOptions = { one: boolean; fade: number };

export type DotsKind<O> = {
  /** From one dot to the next, in pixels, and how far their rows are turned. */
  grid: (dots: Dots<O>) => { x: number; y: number; turn?: number };
  /** `vec4 picture(vec2 p)`: how much ink there is at a place, how much of that is lit, and two for yourself. */
  picture: string;
  /** `vec4 once(vec2 uv)`: what never changes is worked out one time. The picture reads it from uOnce, twice as wide as high. */
  once?: string;
  /**
   * `float sizeOf(vec4 tone, ivec2 cell)`: how large a dot is, 1 fills its place. `vec2 pushed(vec2 home, vec4 tone)`: where
   * it is pushed from there.
   */
  place: string;
  /** `float shape(vec2 q, float r)`: how much of a pixel it covers. `q` is counted in pixels from its middle. */
  shape: string;
  /** How large the point is once it is there: 5.5. */
  point?: number;
  /** How long a wave lasts that somebody has pressed, in seconds. */
  lasts: number;
  /** How far the dots stay away from words, and how far that is felt. */
  room?: [number, number];
  setup?: (dots: Dots<O>) => void;
  size?: (dots: Dots<O>) => void;
  begin?: (dots: Dots<O>) => void;
  /** Moves the point. True as long as something is going on. */
  step: (dots: Dots<O>, dt: number) => boolean;
  press?: (dots: Dots<O>, x: number, y: number) => void;
  rest: (dots: Dots<O>) => void;
  /** For both halves: the picture, and the dots. */
  give: (dots: Dots<O>, at: Program['at'], gl: WebGL2RenderingContext) => void;
};

/** How many waves there can be at once. */
export const WAVES = 4;

const SHARED = `
uniform vec2 uSize, uFrom;
uniform vec3 uHand, uPoint;
uniform vec3 uWaves[${WAVES}];
uniform float uAge, uTime, uNight, uTurn;
uniform vec2 uPitch;
uniform ivec2 uGrid;
vec2 homeOf(ivec2 c) {
  vec2 q = (vec2(c) + .5 - vec2(uGrid) * .5) * uPitch;
  float s = sin(uTurn), k = cos(uTurn);
  return uSize * .5 + vec2(q.x * k - q.y * s, q.x * s + q.y * k);
}
`;

/** How high that is. */
const ONCE = 512;

const ONCE_F = (kind: string) =>
  `
${NOISE}
in vec2 vAt;
out vec4 o;
${kind}
void main() {
  o = once(vec2(vAt.x, 1. - vAt.y));
}
`;

const TONE = (kind: string) => `
${NOISE}${SHARED}
uniform sampler2D uRoom, uOnce;
uniform float uFade;
out vec4 o;
${kind}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 p = homeOf(c);
  if (p.x < -60. || p.y < -60. || p.x > uSize.x + 60. || p.y > uSize.y + 60.) {
    o = vec4(0.);
    return;
  }
  o = picture(p);
  o.r *= texelFetch(uRoom, c, 0).r * (1. - smoothstep(uFade, 1., p.y / uSize.y));
}
`;

/* Out of the point they fly in a bow, each on its own side, and the nearest are home first. */
const DOT_V = (kind: string) => `
${NOISE}${SHARED}
uniform sampler2D uTone;
uniform float uDpr;
out vec4 vTone;
out float vR;
flat out ivec2 vCell;
flat out float vPoint;
${kind}
void main() {
  int n = uGrid.x * uGrid.y;
  vPoint = 0.;
  if (gl_VertexID == n) {
    vPoint = 1.;
    vR = uPoint.z;
    vTone = vec4(1.);
    vCell = ivec2(0);
    gl_Position = vec4(uPoint.xy / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    gl_PointSize = (vR * 2. + 2.) * uDpr;
    return;
  }
  ivec2 c = ivec2(gl_VertexID % uGrid.x, gl_VertexID / uGrid.x);
  vec4 tone = texelFetch(uTone, c, 0);
  vec2 home = homeOf(c);
  float r = sizeOf(tone, c);
  if (r <= .02) {
    gl_Position = vec4(9., 9., 9., 1.);
    gl_PointSize = 1.;
    return;
  }
  float own = hash(c + 71);
  float far = distance(home, uFrom);
  float t = (uAge - far / 1500. - own * .32) / (.62 + own * .3);
  vec2 p = home + pushed(home, tone);
  if (t < 1.) {
    if (t <= 0.) {
      gl_Position = vec4(9., 9., 9., 1.);
      gl_PointSize = 1.;
      return;
    }
    float k = 1. - t;
    float e = 1. - k * k * k * (1. + 2.2 * t);
    vec2 way = p - uFrom;
    p = uFrom + way * e + vec2(-way.y, way.x) * (own - .5) * .7 * sin(3.1416 * t) * k;
    r = mix(min(r, .34), r, smoothstep(.55, 1., t));
  }
  vR = r * min(uPitch.x, uPitch.y) * .5;
  vTone = tone;
  vCell = c;
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = (max(uPitch.x, uPitch.y) * max(r, 1.) + 2.) * uDpr;
}
`;

const DOT_F = (kind: string) => `
${SHARED}
uniform vec3 uInk, uGlow;
uniform float uDpr;
in vec4 vTone;
in float vR;
flat in ivec2 vCell;
flat in float vPoint;
out vec4 o;
${kind}
void main() {
  vec2 q;
  float a;
  vec3 col = uGlow;
  if (vPoint > .5) {
    q = (gl_PointCoord - .5) * (vR * 2. + 2.);
    a = smoothstep(.5, -.5, length(q) - vR);
  } else {
    q = (gl_PointCoord - .5) * (max(uPitch.x, uPitch.y) * max(vR / min(uPitch.x, uPitch.y) * 2., 1.) + 2.);
    a = shape(q, vR);
    col = mix(uInk, uGlow, clamp(vTone.g, 0., 1.));
  }
  if (a < .004) discard;
  o = vec4(col * a, a);
}
`;

export function createDots<O extends DotsOptions>(
  kind: DotsKind<O>,
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: O,
): PlayScene<O> | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });

  if (!gl) return null;

  let picture: Program;
  let dot: Program;
  let tone: ReturnType<typeof sheet>;
  let once: ReturnType<typeof sheet> | null = null;
  let room: WebGLTexture;
  /** The options that they were laid for. */
  let laid: O | null = null;
  let none: WebGLVertexArrayObject;
  const waves = new Float32Array(WAVES * 3);
  const more = { age: 0, from: { x: 0, y: 0 }, waves: [] as Dots<O>['waves'], cols: 1, rows: 1 };

  /* What is only known here is laid beside what everything has in common. */
  const own = (play: Play<O>) => ('waves' in play ? play : Object.assign(play, more)) as Dots<O>;

  const give = (dots: Dots<O>, at: Program['at']) => {
    const { x, y, turn = 0 } = kind.grid(dots);
    gl.uniform2f(at('uSize'), dots.w, dots.h);
    gl.uniform2f(at('uPitch'), x, y);
    gl.uniform1f(at('uTurn'), turn);
    gl.uniform2i(at('uGrid'), dots.cols, dots.rows);
    gl.uniform2f(at('uFrom'), dots.from.x, dots.from.y);
    gl.uniform3f(at('uHand'), dots.hand.x, dots.hand.y, dots.hand.k);

    gl.uniform3f(
      at('uPoint'),
      dots.point.x,
      dots.point.y - dots.point.z * 0.55,
      dots.point.on && dots.opt.one ? 5.5 + ((kind.point ?? 5.5) - 5.5) * smooth(0, 0.7, dots.age) : 0,
    );

    gl.uniform1f(at('uAge'), dots.age);
    gl.uniform1f(at('uTime'), dots.t);
    gl.uniform1f(at('uNight'), dots.night);
    gl.uniform1f(at('uDpr'), dots.dpr);

    for (let i = 0; i < WAVES; i++) {
      const wave = dots.waves[i];
      waves.set(wave ? [wave.x, wave.y, wave.age] : [0, 0, 99], i * 3);
    }

    gl.uniform3fv(at('uWaves'), waves);
    kind.give(dots, at, gl);
  };

  /** How many there are, and which of them make room for words. */
  const lay = (dots: Dots<O>) => {
    laid = dots.opt;
    const { x, y, turn = 0 } = kind.grid(dots);
    const s = Math.sin(turn);
    const c = Math.cos(turn);
    dots.cols = Math.ceil((dots.w * Math.abs(c) + dots.h * Math.abs(s)) / x) + 2;
    dots.rows = Math.ceil((dots.w * Math.abs(s) + dots.h * Math.abs(c)) / y) + 2;
    tone.size(dots.cols, dots.rows);
    const [near, far] = kind.room ?? [10, 70];
    const free = new Uint8Array(dots.cols * dots.rows);

    for (let j = 0, index = 0; j < dots.rows; j++)
      for (let i = 0; i < dots.cols; i++, index++) {
        const a = (i + 0.5 - dots.cols / 2) * x;
        const b = (j + 0.5 - dots.rows / 2) * y;

        free[index] =
          255 *
          smooth(near, far, wordsAt(dots.boxes, dots.w / 2 + a * c - b * s, dots.h / 2 + a * s + b * c));
      }

    gl.bindTexture(gl.TEXTURE_2D, room);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, dots.cols, dots.rows, 0, gl.RED, gl.UNSIGNED_BYTE, free);

    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);

    kind.size?.(dots);
  };

  return createPlay<O>(gl, canvas, look, options, {
    build: () => [
      build(gl, ALL_V, TONE(kind.picture)),
      build(gl, DOT_V(kind.place), DOT_F(kind.shape)),
      ...(kind.once ? [build(gl, ALL_V, ONCE_F(kind.once))] : []),
    ],

    setup(play, [first, second, third]) {
      const a = program(gl, first);
      const b = program(gl, second);
      if (!a || !b) return false;
      picture = a;
      dot = b;
      tone = sheet(gl, gl.RGBA8, gl.NEAREST);
      room = gl.createTexture()!;
      none = gl.createVertexArray()!;
      const c = third && program(gl, third);

      if (c) {
        once = sheet(gl, gl.RGBA8, gl.LINEAR);
        once.size(ONCE * 2, ONCE);
        gl.bindVertexArray(none);
        gl.bindFramebuffer(gl.FRAMEBUFFER, once.frame);
        gl.viewport(0, 0, ONCE * 2, ONCE);
        c.use();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      kind.setup?.(own(play));
      return true;
    },

    size: (play) => lay(own(play)),

    begin(play, from) {
      const dots = own(play);
      dots.age = 0;
      dots.from = { ...from };
      kind.begin?.(dots);
    },

    step(play, dt) {
      const dots = own(play);
      dots.age += dt;
      for (const wave of dots.waves) wave.age += dt;
      dots.waves = dots.waves.filter((wave) => wave.age < kind.lasts);
      const busy = kind.step(dots, dt);
      return busy || dots.age < 4 || dots.waves.length > 0;
    },

    press(play, x, y) {
      const dots = own(play);
      dots.waves.push({ x, y, age: 0 });
      if (dots.waves.length > WAVES) dots.waves.shift();
      kind.press?.(dots, x, y);
    },

    rest(play) {
      const dots = own(play);
      dots.age = 99;
      dots.from = { x: dots.point.x, y: dots.point.y };
      dots.waves = [];
      kind.rest(dots);
    },

    paint(play) {
      const dots = own(play);
      if (dots.opt !== laid) lay(dots);
      gl.bindVertexArray(none);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tone.frame);
      gl.viewport(0, 0, dots.cols, dots.rows);
      gl.disable(gl.BLEND);
      picture.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, room);
      gl.uniform1i(picture.at('uRoom'), 0);

      if (once) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, once.tex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(picture.at('uOnce'), 1);
      }

      gl.uniform1f(picture.at('uFade'), 1 - Math.max(0.001, dots.opt.fade));
      give(dots, picture.at);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      dot.use();
      gl.bindTexture(gl.TEXTURE_2D, tone.tex);
      gl.uniform1i(dot.at('uTone'), 0);
      gl.uniform3fv(dot.at('uInk'), dots.ink);
      gl.uniform3fv(dot.at('uGlow'), dots.glow);
      give(dots, dot.at);
      gl.drawArrays(gl.POINTS, 0, dots.cols * dots.rows + 1);
    },
  });
}
