import { cast } from '../../foundation/cast';
import { sheet, type Program } from '../../foundation/matter';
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
import { corner } from '../../foundation/springs';
import { LEAVES, leaves } from './leaves';

export type GlassOptions = ShineOptions & {
  /** How wide one rib of the glass is. */
  rib: number;
  /** Where there is glass, in parts of the whole. */
  pane: { x: number; y: number; w: number; h: number };
  /** How tall the leaves are: 1. */
  tall: number;
  /** Where the light stays, in parts of the pane. */
  light?: { x: number; y: number };
};

/** What stands behind it as words: the element, or none. */
export type Behind = () => HTMLElement | null;

/** The longest side of the picture of the words. */
const SAY = 2048;

/** How far a rib can look past the edge of the pane, in pixels. */
const EDGE = 90;

const ALL =
  'out vec2 vAt; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vAt = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';

/* Every rib is a lens. */
const BEHIND = `
${LIT}
uniform sampler2D uLeaves;
uniform float uGust, uTall;
uniform vec4 uPane;
in vec2 vAt;
out vec4 o;
/** The leaves at a place behind the glass: near, far. They swing on their stems, and most of all at their
   ends. */
vec2 leaf(vec2 a, float blur) {
  float wide = uPane.z / uPane.w;
  a.y = 1. - (1. - a.y) / uTall;
  float high = 1. - a.y;
  float turn = sin(uTime * .55 + a.x * 3.) * .012 + uGust * (.05 + .03 * sin(a.x * 9.));
  float x = (a.x - .5) * max(wide, .62) / max(1., wide * .8) + .5;
  return vec2(textureLod(uLeaves, vec2(x + turn * high * 1.3, a.y), blur).r,
    textureLod(uLeaves, vec2(x - turn * high * .7, a.y * 1.04 - .04), blur + 1.9).g);
}
void main() {
  /* What is behind the glass there: how much light, how much leaf in front of it, and the lamp itself. */
  vec2 q = vec2(uPane.x - ${EDGE}. + vAt.x * (uPane.z + ${EDGE * 2}.), uPane.y + vAt.y * uPane.w);
  float d = distance(q, uPoint.xy);
  float lit = smoothstep(0., .8, uAge);
  o = vec4(min(exp(-d / 74.) * .95 + exp(-d / 250.) * .62, .98) * lit,
    leaf((q - uPane.xy) / uPane.zw, .9 + 3. * (1. - room(q))), smoothstep(34., 27., d) * lit);
}
`;

const FRAG = `
uniform sampler2D uBehind, uSay;
uniform float uRib, uRound, uTold;
uniform vec4 uPane;
vec4 behind(vec2 q) {
  return texture(uBehind, vec2((q.x - uPane.x + ${EDGE}.) / (uPane.z + ${EDGE * 2}.),
    (q.y - uPane.y) / uPane.w));
}
float said(vec2 q) {
  return texture(uSay, q / uSize).r;
}
vec3 shine(vec2 p) {
  vec2 a = p - uPane.xy;
  vec2 m = abs(a - uPane.zw * .5) - uPane.zw * .5 + uRound;
  float in_ = uRound - length(max(m, 0.)) - min(max(m.x, m.y), 0.);
  gone = smoothstep(.6, -.6, in_);
  if (in_ < -1.) return vec3(0.);
  float rib = a.x / uRib;
  float u = fract(rib) * 2. - 1.;
  float quiet = 1. - room(p);
  /* Where there are words, a hand wipes the glass clear. */
  float wiped = uTold * uHand.z * smoothstep(190., 40., distance(p, uHand.xy));
  float bend = -1.55 * uRib * u * (1. - .75 * quiet) * (1. - wiped);
  vec4 one = behind(p + vec2(bend, 0.));
  vec4 red = behind(p + vec2(bend * .93, 0.));
  vec4 blue = behind(p + vec2(bend * 1.07, 0.));
  /* Behind a word there is light, and no lamp. */
  float bulb = 1. - uTold;
  vec3 glow = vec3(red.x + red.w * bulb, one.x + one.w * bulb, blue.x + blue.w * bulb) * (1. - .22 * uTold);
  vec3 near = vec3(red.y, one.y, blue.y);
  vec3 far = vec3(red.z, one.z, blue.z);
  float down = a.y / uPane.w;
  vec3 air, thin, thick;
  if (uNight < .5) {
    air = mix(vec3(.955, .975, .96), mix(vec3(1.), uInk, .3), down * .75);
    thin = mix(air, uInk, .42);
    thick = mix(uInk, uInk * .42, .35 + .3 * down);
  } else {
    air = mix(uInk * .15, uInk * .08, down);
    thin = uInk * .27;
    thick = uInk * .095;
  }
  /* Light goes through a leaf, and comes out as leaf. */
  vec3 halo = clamp(glow, 0., 1.);
  vec3 lamp = clamp(glow - 1., 0., 1.);
  vec3 hot = mix(mix(uGlow, vec3(1., .95, .86), .7), uGlow, halo * halo * .85);
  vec3 through = uNight < .5 ? mix(uInk * 1.5, uGlow, .32) : uInk * mix(vec3(1.), uGlow, .55);
  vec3 c = uNight < .5 ? mix(mix(air, hot, halo), uGlow, lamp) : air + uGlow * glow * 1.1;
  c = mix(c, uNight < .5 ? mix(thin, mix(through, hot, .72), halo * .9) : thin + through * glow * .55,
    far * .8);
  /* The words stand between the far leaves and the near ones, and the light comes through them. */
  if (uTold > .5) {
    /* Large letters stay the right way round, or nobody can read them. */
    float less = bend * .2;
    vec3 word = vec3(said(p + vec2(less * .8, 0.)), said(p + vec2(less, 0.)), said(p + vec2(less * 1.2, 0.)));
    vec3 lit = uNight < .5 ? mix(uInk * .8, uGlow, halo * .8) : uInk * .5 + uGlow * glow * .75;
    c = mix(c, lit, word * .94);
    near *= 1. - word * .7;
  }
  c = mix(c, uNight < .5 ? mix(thick, mix(through, uGlow, halo * .45), halo * .8) : thick
    + through * glow * .34, near * .94);
  /* The glass itself: every rib has a bright side and a dark one, and the light runs down in it. */
  float side = u * .5 + .5;
  float edge = smoothstep(.72, 1., abs(u));
  float shine_ = smoothstep(.16, 0., abs(u + .5));
  float run = exp(-abs(p.x - uPoint.x) / 190.) * smoothstep(0., .8, uAge);
  float much = 1. - .7 * quiet;
  c = mix(c, uNight < .5 ? uInk * .35 : vec3(0.), edge * (uNight < .5 ? .13 : .34) * much);
  c += (uNight < .5 ? vec3(1.) : uGlow) * shine_ * (uNight < .5 ? .16 : .035 + .11 * run) * much;
  c += (uNight < .5 ? vec3(-.02) : vec3(.0)) * side * much;
  /* Its own edge is cut at an angle, and is brighter. */
  float cut = smoothstep(2.2, .6, in_) * step(.5, uRound);
  c = mix(c, uNight < .5 ? vec3(1.) : mix(uInk, uGlow, run) * .7, cut * .85);
  vec3 page = uNight < .5 ? vec3(.965) : vec3(.055, .067, .06);
  return mix(c, mix(c, page, .72), quiet);
}
`;

export function createGlass(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: GlassOptions,
  behindIt: Behind,
) {
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  let words: WebGLTexture;
  let told = 0;
  const middle = { x: 0, y: 0 };
  let back: Program;
  let leaf: WebGLTexture;
  let behind: ReturnType<typeof sheet>;
  const speed = { x: 0, y: 0 };
  let gust = 0;
  let gustSpeed = 0;

  const pane = ({ w, h, opt }: Shine<GlassOptions>) =>
    [opt.pane.x * w, opt.pane.y * h, opt.pane.w * w, opt.pane.h * h] as const;

  /* On its own, the light goes for a walk between the leaves. */
  const walk = (s: Shine<GlassOptions>, t: number) => {
    const [x, y, w, h] = pane(s);
    const { light } = s.opt;
    /* Behind a word it swings a little, and shows one letter after the other. */
    if (told && !light)
      return { x: middle.x + w * 0.16 * Math.sin(t * 0.21), y: middle.y + h * 0.01 * Math.sin(t * 0.37) };
    if (light) {
      return {
        x: x + w * (light.x + 0.03 * Math.sin(t * 0.23)),
        y: y + h * (light.y + 0.05 * Math.sin(t * 0.37)),
      };
    }

    return {
      x: x + w * (0.52 + 0.27 * Math.sin(t * 0.23)),
      y: y + h * (0.42 + 0.13 * Math.sin(t * 0.37 + 1)),
    };
  };

  const kind: ShineKind<GlassOptions> = {
    frag: FRAG,
    room: [4, 46],
    more: [[ALL, BEHIND]],

    setup({ gl }, [made]) {
      back = made;
      behind = sheet(gl, gl.RGBA8, gl.LINEAR);
      leaf = gl.createTexture()!;
      words = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, leaf);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, LEAVES, LEAVES, 0, gl.RG, gl.UNSIGNED_BYTE, leaves());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
    },

    size({ gl, w, h, dpr }) {
      const element = behindIt();
      told = element ? 1 : 0;
      const scale = element ? Math.min(dpr, SAY / Math.max(w, h)) : 0;
      pen.canvas.width = Math.max(1, Math.round(w * scale));
      pen.canvas.height = Math.max(1, Math.round(h * scale));
      if (element) {
        const at = canvas.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        middle.x = rect.left + rect.width / 2 - at.left;
        middle.y = rect.top + rect.height * 0.56 - at.top;
        cast(pen, [element], at, scale);
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, words);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pen.canvas);
      soft(gl);
      gl.activeTexture(gl.TEXTURE0);
    },

    step(s, dt) {
      const { point, hand } = s;
      const home = walk(s, s.t);
      /* A light that has its own place only leans towards the hand. */
      const k = s.opt.light || told ? hand.k * 0.12 : hand.k;
      const to = { x: home.x + (hand.x - home.x) * k, y: home.y + (hand.y - home.y) * k };
      speed.x += ((to.x - point.x) * 34 - speed.x * 11) * dt;
      speed.y += ((to.y - point.y) * 34 - speed.y * 11) * dt;
      point.x += speed.x * dt;
      point.y += speed.y * dt;
      gustSpeed += (-gust * 14 - gustSpeed * 1.5) * dt;
      gust += gustSpeed * dt;
      return true;
    },

    /* Somebody has opened a door. */
    press(s, x) {
      gustSpeed += x > s.point.x ? -6 : 6;
    },

    rest(s) {
      Object.assign(s.point, walk(s, 0));
      gust = gustSpeed = 0;
    },

    before(s) {
      const { gl } = s;
      const [x, y, w, h] = pane(s);
      const part = 0.7 * Math.min(1, s.dpr);
      const size = [(w + 2 * EDGE) * part, h * part].map((side) => Math.max(1, Math.round(side)));
      gl.activeTexture(gl.TEXTURE1);
      behind.size(size[0], size[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, behind.frame);
      gl.viewport(0, 0, size[0], size[1]);
      back.use();
      give(gl, s, back.at);
      gl.uniform1f(back.at('uGust'), gust);
      gl.uniform1f(back.at('uTall'), s.opt.tall);
      gl.uniform4f(back.at('uPane'), x, y, w, h);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, leaf);
      gl.uniform1i(back.at('uLeaves'), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    give(s, at, gl) {
      /* On a small screen the letters are small, and so are the ribs in front of them. */
      gl.uniform1f(at('uRib'), told ? Math.min(s.opt.rib, s.w * 0.028) : s.opt.rib);
      gl.uniform1f(at('uRound'), s.opt.pane.x || s.opt.pane.y ? Math.max(1, corner(28)) : 0);
      gl.uniform4f(at('uPane'), ...pane(s));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, behind.tex);
      gl.uniform1i(at('uBehind'), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, words);
      gl.uniform1i(at('uSay'), 2);
      gl.uniform1f(at('uTold'), told);
      gl.activeTexture(gl.TEXTURE0);
    },
  };

  return createShine(kind, canvas, look, options);
}
