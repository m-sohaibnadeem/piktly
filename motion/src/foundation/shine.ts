import { ALL_V, NOISE, program, smooth, wordsAt, type Program } from './matter';
import type { Pace } from './pace';
import { createPlay, type Play, type PlayScene } from './play';
import type { Look } from './scene';
import { build } from './shader';

/**
 * One point of light, and what it does on its way to you. This is what those pictures have in common: every pixel
 * asks what reaches it, and the point is the only thing that shines.
 */
export type Shine<O> = Play<O> & {
  /** How long ago it began to shine, in seconds. */
  age: number;
  /** The last few times that somebody pressed, and how long ago that was. */
  waves: { x: number; y: number; age: number }[];
};

export type ShineOptions = { one: boolean; fade: number };

export type ShineKind<O> = {
  /**
   * `vec3 shine(vec2 p)`: the colour at a place, counted in pixels of the page. It can write `gone`, which is how much of
   * the page behind it is seen there.
   */
  frag: string;
  /** Pictures that it needs first. They are built with it, and drawn by itself in `before`. */
  more?: [vert: string, frag: string][];
  /** How far it stays quiet around words, and how far that is felt. */
  room?: [number, number];
  /** It draws the point by itself. */
  own?: boolean;
  setup?: (s: Shine<O>, more: Program[]) => boolean | void;
  size?: (s: Shine<O>) => void;
  begin?: (s: Shine<O>) => void;
  /** Moves the point. True as long as something is going on. */
  step: (s: Shine<O>, dt: number) => boolean;
  press?: (s: Shine<O>, x: number, y: number) => void;
  /** Everything in its place at once. */
  rest: (s: Shine<O>) => void;
  before?: (s: Shine<O>, pace: Pace) => void;
  give: (s: Shine<O>, at: Program['at'], gl: WebGL2RenderingContext) => void;
};

/** How many waves there can be at once. */
export const PRESSES = 4;

/** From one place to the next in the picture of where the words are, in pixels. */
const STEP = 10;

/** What every one of its shaders may ask for. */
export const LIT = `
uniform vec2 uSize;
uniform vec3 uInk, uGlow, uHand;
uniform vec4 uPoint;
uniform vec3 uWaves[${PRESSES}];
uniform float uDpr, uNight, uTime, uAge;
uniform sampler2D uRoom;
/** 1 where there is room, 0 where words are. */
float room(vec2 p) {
  return texture(uRoom, p / uSize).r;
}
`;

const FRAG = (frag: string, own?: boolean) => `
${NOISE}${LIT}
uniform float uFade;
in vec2 vAt;
out vec4 o;
float gone = 0.;
${frag}
void main() {
  vec2 p = vAt * uSize;
  vec3 c = shine(p);
  ${own ? '' : 'float d = distance(p, uPoint.xy - vec2(0., uPoint.z * .55)); float dot_ = smoothstep(.6, -.6, d - uPoint.w); c = mix(c, uGlow, dot_); gone *= 1. - dot_;'}
  /* Light fades slowly, and a screen has few steps. A little noise hides them. */
  c += (hash(ivec2(gl_FragCoord.xy)) - .5) / 128.;
  float a = (1. - gone) * (1. - smoothstep(uFade, 1., p.y / uSize.y));
  o = vec4(clamp(c, 0., 1.) * a, a);
}
`;

export function createShine<O extends ShineOptions>(
  kind: ShineKind<O>,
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

  let light: Program;
  let room: WebGLTexture;
  let none: WebGLVertexArrayObject;
  const presses = new Float32Array(PRESSES * 3);
  const extra = { age: 0, waves: [] as Shine<O>['waves'] };

  /* What is only known here is laid beside what everything has in common. */
  const own = (play: Play<O>) => ('waves' in play ? play : Object.assign(play, extra)) as Shine<O>;

  const lay = (s: Shine<O>) => {
    const cols = Math.ceil(s.w / STEP);
    const rows = Math.ceil(s.h / STEP);
    const [near, far] = kind.room ?? [8, 90];
    const free = new Uint8Array(cols * rows);

    for (let j = 0, i = 0; j < rows; j++)
      for (let k = 0; k < cols; k++, i++)
        free[i] =
          255 * smooth(near, far, wordsAt(s.boxes, ((k + 0.5) * s.w) / cols, ((j + 0.5) * s.h) / rows));

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, room);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, free);

    soft(gl);

    kind.size?.(s);
  };

  return createPlay<O>(gl, canvas, look, options, {
    build: () => [
      build(gl, ALL_V, FRAG(kind.frag, kind.own)),
      ...(kind.more ?? []).map(([vert, frag]) => build(gl, vert, frag)),
    ],

    setup(play, [first, ...others]) {
      const made = program(gl, first);
      const more = others.map((one) => program(gl, one));
      if (!made || more.some((one) => !one)) return false;
      light = made;
      room = gl.createTexture()!;
      none = gl.createVertexArray()!;
      return kind.setup?.(own(play), more as Program[]) !== false;
    },

    size: (play) => lay(own(play)),

    begin(play) {
      const s = own(play);
      s.age = 0;
      kind.begin?.(s);
    },

    step(play, dt) {
      const s = own(play);
      s.age += dt;
      for (const wave of s.waves) wave.age += dt;
      s.waves = s.waves.filter((wave) => wave.age < 6);
      return kind.step(s, dt) || s.age < 3 || s.waves.length > 0;
    },

    press(play, x, y) {
      const s = own(play);
      s.waves.push({ x, y, age: 0 });
      if (s.waves.length > PRESSES) s.waves.shift();
      kind.press?.(s, x, y);
    },

    rest(play) {
      const s = own(play);
      s.age = 99;
      s.waves = [];
      kind.rest(s);
    },

    paint(play, _, pace) {
      const s = own(play);
      gl.bindVertexArray(none);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, room);
      kind.before?.(s, pace);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      light.use();
      give(gl, s, light.at, presses, s.point.on && s.opt.one ? 5.5 : 0);
      gl.uniform1f(light.at('uFade'), 1 - Math.max(0.001, s.opt.fade));
      kind.give(s, light.at, gl);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  });
}

/** The picture that is bound now is read softly, and ends at its edges or comes again. */
export function soft(gl: WebGL2RenderingContext, edge: number = gl.CLAMP_TO_EDGE) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
}

/** Tells a shader what everything has in common. For the pictures in `more`, too. */
export function give<O>(
  gl: WebGL2RenderingContext,
  s: Shine<O>,
  at: Program['at'],
  presses = new Float32Array(PRESSES * 3),
  r = 5.5,
) {
  for (let i = 0; i < PRESSES; i++) {
    const wave = s.waves[i];
    presses.set(wave ? [wave.x, wave.y, wave.age] : [0, 0, 99], i * 3);
  }

  gl.uniform2f(at('uSize'), s.w, s.h);
  gl.uniform3fv(at('uInk'), s.ink);
  gl.uniform3fv(at('uGlow'), s.glow);
  gl.uniform3f(at('uHand'), s.hand.x, s.hand.y, s.hand.k);
  gl.uniform4f(at('uPoint'), s.point.x, s.point.y, s.point.z, r);
  gl.uniform3fv(at('uWaves'), presses);
  gl.uniform1f(at('uDpr'), s.dpr);
  gl.uniform1f(at('uNight'), s.night);
  gl.uniform1f(at('uTime'), s.t);
  gl.uniform1f(at('uAge'), s.age);
  gl.uniform1i(at('uRoom'), 0);
}
