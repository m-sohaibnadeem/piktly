import { createDots, type Dots, type DotsKind, type DotsOptions } from '../../foundation/dots';
import type { Look } from '../../foundation/scene';

export type WhaleOptions = DotsOptions & {
  /** What is written there. */
  text: string;
  /** From one line to the next. */
  line: number;
  /** How long it is, as a part of the width. */
  size: number;
};

/** How many bones there are in its back. */
const BONES = 9;

/** How bold a letter can be, from thin to thick. */
const WEIGHTS = [250, 380, 560, 760, 900];

/** One letter in the sheet of letters, in pixels. */
const CELL = 64;
const ACROSS = 16;

/* The letters stay where they are, so that everything can still be read. */
const PICTURE = `
uniform vec3 uBack[${BONES}];
uniform float uFat[${BONES}];
uniform vec3 uSide[2];
uniform vec3 uFins[4];
uniform float uUnit, uBreath;
uniform vec2 uMiddle;
uniform vec4 uAround;
float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
/** A cone with two round ends. */
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}
/** The same, but flat, as a fin is. It is thin in the way of up. */
float blade(vec3 p, vec3 a, vec3 b, float ra, float rb, vec3 up) {
  vec3 pa = p - a;
  pa += up * dot(pa, up) * 2.6;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h) * (1. - .25 * h * h)) * .42;
}
float body(vec3 p) {
  float d = 9.;
  for (int i = 0; i < ${BONES - 1}; i++) d = melt(d, limb(p, uBack[i], uBack[i + 1], uFat[i], uFat[i + 1]),
    .07);
  vec3 up = uSide[1];
  vec3 tail = uBack[${BONES - 1}];
  vec3 flat_ = normalize(cross(uSide[0], uBack[${BONES - 1}] - uBack[${BONES - 2}]));
  d = melt(d, blade(p, tail, uFins[2], .05, .012, flat_), .04);
  d = melt(d, blade(p, tail, uFins[3], .05, .012, flat_), .04);
  vec3 root = uBack[2] - up * uFat[2] * .5;
  d = melt(d, blade(p, root + uSide[0] * uFat[2] * .8, uFins[0], .055, .016, up), .03);
  d = melt(d, blade(p, root - uSide[0] * uFat[2] * .8, uFins[1], .055, .016, up), .03);
  return melt(d, blade(p, uBack[5] + up * uFat[5] * .7, uBack[6] + up * uFat[5] * 1.5, .035, .006, uSide[0]),
    .03);
}
/** How far it is from its back and its fins, looked at from the front: where that is far, there is no need to
   look for it. */
float beside(vec2 q, vec2 a, vec2 b) {
  vec2 l = b - a;
  return length(q - a - l * clamp(dot(q - a, l) / max(dot(l, l), 1e-5), 0., 1.));
}
bool near(vec2 q) {
  for (int i = 0; i < ${BONES - 1}; i++) if (beside(q, uBack[i].xy, uBack[i + 1].xy) < .24) return true;
  for (int i = 0; i < 4; i++) if (beside(q, uBack[i < 2 ? 2 : ${BONES - 1}].xy, uFins[i].xy)
    < .19) return true;
  return false;
}
vec4 picture(vec2 p) {
  vec2 q = (p - uMiddle) / uUnit;
  float deep = p.y / uSize.y;
  float t = uTime;
  /* Light from above moves over the ground and over its back. */
  vec2 c = p / 150. + vec2(t * .05, 0.);
  float net = abs(noise(c + noise(c * 1.7 + t * .13) * 1.3) - .5) * 2.;
  float beam = noise(vec2((p.x + p.y * .45) / 95. + t * .06, t * .1)) * (1. - deep);
  float ink = .13 + .1 * smoothstep(.25, 0., net) + .16 * smoothstep(.55, .95, beam) - deep * .04;
  float warm = 0.;
  if (q.x > uAround.x && q.y > uAround.y && q.x < uAround.z && q.y < uAround.w && near(q)) {
    vec3 o_ = vec3(q, 1.2);
    float z = 0.;
    float d = 1.;
    for (int i = 0; i < 34; i++) {
      d = body(o_ - vec3(0., 0., z));
      if (d < .003 || z > 2.4) break;
      z += d;
    }
    if (d < .008) {
      vec3 s = o_ - vec3(0., 0., z);
      vec2 e = vec2(.006, 0.);
      vec3 n = normalize(vec3(body(s + e.xyy) - d, body(s + e.yxy) - d, body(s + e.yyx) - d));
      float top = dot(n, normalize(vec3(-.25, -.85, .5)));
      float belly = dot(s - uBack[2], uSide[1]);
      ink = .42 + .5 * max(0., top) + .25 * smoothstep(.3, 0., net) * max(0., -n.y);
      /* The furrows under its chin. */
      float along_ = dot(s - uBack[1], uSide[0]);
      if (belly < -uFat[2] * .28 && distance(s, uBack[1]) < .3) ink -= .3 * step(.5, fract(along_ * 34.));
      vec3 eye = uBack[1] - uSide[1] * uFat[1] * .3;
      ink = clamp(ink, .3, 1.);
      float lamp = exp(-distance(p, uPoint.xy) / 120.);
      ink = min(1., ink + lamp * .3);
      warm = lamp * .9;
    } else ink *= .72 + .28 * smoothstep(.0, .09, d);
  }
  float lamp = distance(p, uPoint.xy);
  warm = max(warm, exp(-lamp / 60.) * .95);
  ink = max(ink, exp(-lamp / 44.) * .8);
  for (int i = 0; i < 4; i++) {
    vec3 w = uWaves[i];
    if (w.z > 9.) continue;
    float r = distance(p, w.xy) - w.z * 360.;
    ink += .55 * exp(-r * r / 1100.) * exp(-w.z * 1.3);
  }
  return vec4(clamp(ink, 0., 1.), clamp(warm, 0., 1.), 0., 1.) * step(uPoint.z + 5., lamp);
}
`;

const PLACE = `
uniform highp usampler2D uText;
flat out uint vLetter;
float sizeOf(vec4 tone, ivec2 c) {
  vLetter = texelFetch(uText, c, 0).r;
  return vLetter == 0u || tone.r < .004 ? 0. : 1.;
}
vec2 pushed(vec2 home, vec4 tone) {
  vec2 by = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec3 w = uWaves[i];
    if (w.z > 4.) continue;
    vec2 d = home - w.xy;
    float l = length(d) + .01;
    float r = (l - w.z * 360.) / 70.;
    by += d / l * 16. * exp(-r * r) * exp(-w.z * 1.2);
  }
  return by;
}
`;

const SHAPE = `
uniform sampler2D uLetters;
flat in uint vLetter;
float shape(vec2 q, float r) {
  vec2 at = q / max(uPitch.x, uPitch.y) * .78 + .5;
  if (abs(at.x - .5) > .36 || abs(at.y - .5) > .5) return 0.;
  float bold = clamp(vTone.r, 0., 1.) * ${WEIGHTS.length - 1}.;
  float n = float(vLetter - 1u);
  float low = min(floor(bold), ${WEIGHTS.length - 2}.);
  vec2 sheet = vec2(${ACROSS}., ${ACROSS * (WEIGHTS.length - 1)}.);
  vec2 tile = vec2(mod(n, ${ACROSS}.), floor(n / ${ACROSS}.));
  vec2 two = texture(uLetters, (tile + at + vec2(0., low * ${ACROSS}.)) / sheet).rg;
  float ink = mix(two.r, two.g, bold - low);
  return smoothstep(.06, .66, ink) * mix(.26, 1., smoothstep(.08, .62, vTone.r))
    * smoothstep(0., .06, vTone.r);
}
`;

type Vec = [number, number, number];
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const even = (a: Vec): Vec => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

/** How thick it is from its mouth to where the tail begins. */
const FAT = [0.03, 0.074, 0.094, 0.092, 0.076, 0.055, 0.036, 0.022, 0.013];
const STEP = 0.112;

/** It is seen a little from above, so that its tail and both of its fins show. */
const UP: Vec = [0, -0.76, -0.65];

export function createWhale(canvas: HTMLCanvasElement, look: () => Look, options: WhaleOptions) {
  /* Where its head is, which way it swims, and how fast. Counted in lengths of it. */
  const head = { x: -0.9, y: 0.05, way: 0, climb: 0, deep: 0.4 };
  const speed = { x: 0, y: 0 };
  let beat = 0;
  let effort = 0.3;
  let known = '';
  let letters: WebGLTexture;
  let text: WebGLTexture;
  const track: { x: number; y: number; z: number }[] = [];
  let back: Vec[] = [];
  let fins: Vec[] = [];
  let side: Vec = [0, 0, 1];
  let up: Vec = [0, -1, 0];

  const unit = (dots: Dots<WhaleOptions>) => dots.opt.size * Math.max(dots.w, dots.h * 0.8);
  const signs = (dots: Dots<WhaleOptions>) =>
    [...new Set(dots.opt.text.replace(/\s+/g, ''))].slice(0, ACROSS * ACROSS);

  /** The letters that are needed, in the font of the page. Red has one weight and green the next: one look is enough. */
  const cut = (dots: Dots<WhaleOptions>) => {
    const { gl } = dots;
    const sheet = document.createElement('canvas');
    sheet.width = ACROSS * CELL;
    sheet.height = ACROSS * CELL * (WEIGHTS.length - 1);
    const pen = sheet.getContext('2d')!;
    const { fontFamily } = getComputedStyle(canvas);
    pen.globalCompositeOperation = 'lighter';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';

    WEIGHTS.forEach((weight, k) => {
      pen.font = `${weight} ${CELL * 0.74}px ${fontFamily}`;

      const lay = (letter: string, i: number, layer: number) =>
        pen.fillText(
          letter,
          ((i % ACROSS) + 0.5) * CELL,
          (Math.floor(i / ACROSS) + layer * ACROSS + 0.72) * CELL,
          CELL * 0.72,
        );

      signs(dots).forEach((letter, i) => {
        pen.fillStyle = '#f00';
        if (k < WEIGHTS.length - 1) lay(letter, i, k);
        pen.fillStyle = '#0f0';
        if (k > 0) lay(letter, i, k - 1);
      });
    });

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, letters);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    gl.activeTexture(gl.TEXTURE0);
  };

  /** Line under line, and from the beginning again when it is over. */
  const write = (dots: Dots<WhaleOptions>) => {
    const { gl, cols, rows } = dots;
    const all = signs(dots);
    const said = [...`${dots.opt.text.trim().replace(/\s+/g, ' ')} `];
    const cells = new Uint16Array(cols * rows);
    for (let i = 0; i < cells.length; i++) cells[i] = all.indexOf(said[i % said.length]) + 1;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, text);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, cols, rows, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, cells);

    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);

    gl.activeTexture(gl.TEXTURE0);
  };

  /** Lays the body along the way that the head has gone. */
  const bend = () => {
    const from = (far: number) => {
      let left = far;

      for (let i = 0; i < track.length - 1; i++) {
        const [a, b] = [track[i], track[i + 1]];
        const step = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        if (step >= left) {
          const k = left / (step || 1);
          return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k] as Vec;
        }
        left -= step;
      }

      const end = track.at(-1)!;
      return [end.x, end.y, end.z] as Vec;
    };

    const plain = Array.from({ length: BONES }, (_, i) => from(i * STEP));
    const along = even(add(plain[1], plain[4], -1));
    side = even(cross(along, UP));
    up = even(cross(side, along));

    /* A fish waves from side to side. A whale goes up and down, and most of it at the end. */
    back = plain.map((bone, i) => {
      const k = i / (BONES - 1);
      return add(bone, up, Math.sin(beat - k * 3.1) * (0.012 + 0.1 * k * k) * (0.35 + effort));
    });

    const tail = back[BONES - 1];
    const last = even(add(tail, back[BONES - 2], -1));
    const flap = Math.sin(beat * 0.5 + 0.6) * 0.07 * (0.4 + effort);
    const root = back[2];

    fins = [1, -1].map((s) => add(add(add(root, side, s * 0.27), up, -0.07 + flap), along, -0.17));

    fins.push(...[1, -1].map((s) => add(add(tail, side, s * 0.185), last, 0.095)));
  };

  const swim = (dots: Dots<WhaleOptions>, dt: number) => {
    const full = unit(dots);
    const { point } = dots;
    const to = { x: (point.x - dots.w / 2) / full, y: (point.y - dots.h / 2) / full };
    const [dx, dy] = [to.x - head.x, to.y - head.y];
    const far = Math.hypot(dx, dy);

    /* It turns towards you or away from you, as it can't go through itself. */
    const want = dx >= 0 ? 0 : Math.PI;
    let turn = want - head.way;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    if (Math.abs(dx) < 0.12) turn = 0;
    head.way += Math.max(-1, Math.min(1, turn * 1.2)) * dt * (0.5 + effort);
    const steep = Math.max(-0.75, Math.min(0.75, Math.atan2(dy, Math.abs(dx) + 0.25)));
    head.climb += (steep - head.climb) * Math.min(1, dt * 1.1);
    effort += (Math.min(1, 0.22 + far * 0.55) - effort) * Math.min(1, dt * 0.9);
    beat += dt * (1.2 + effort * 2.6);
    const go = (0.05 + effort * 0.27) * dt;
    head.x += Math.cos(head.way) * Math.cos(head.climb) * go;
    head.y += Math.sin(head.climb) * go;
    head.deep += Math.sin(head.way) * Math.cos(head.climb) * go;
    head.deep += (0 - head.deep) * Math.min(1, dt * 0.12);
    track.unshift({ x: head.x, y: head.y, z: head.deep });
    let left = STEP * BONES + 0.1;
    let i = 1;

    for (; i < track.length && left > 0; i++)
      left -= Math.hypot(
        track[i].x - track[i - 1].x,
        track[i].y - track[i - 1].y,
        track[i].z - track[i - 1].z,
      );

    track.length = i;
  };

  /** It lies as it would lie if it had come from one side. */
  const lie = (x: number, y: number) => {
    Object.assign(head, { x, y, way: 0, climb: 0, deep: 0 });
    track.length = 0;
    for (let i = 0; i < 60; i++)
      track.push({ x: x - i * 0.02, y: y + 0.05 * Math.sin(i * 0.05), z: i * 0.004 });
  };

  /** Where there is most room: above the words when they stand low, and otherwise below. */
  const free = (dots: Dots<WhaleOptions>) => {
    const last = dots.boxes.at(-1);
    return last && last.y > dots.h * 0.62 ? 0.3 : 0.62;
  };

  /* The point goes for a walk on its own, in a long figure of eight. */
  const walk = (dots: Dots<WhaleOptions>) => {
    const t = dots.t * 0.075;
    const { w, h } = dots;

    return {
      x: w * (0.5 + 0.4 * Math.sin(t * 2 + 0.6)),
      y: h * (free(dots) + 0.16 * Math.sin(t * 3.1)),
    };
  };

  const kind: DotsKind<WhaleOptions> = {
    grid: ({ opt }) => ({ x: opt.line * 0.64, y: opt.line }),
    picture: PICTURE,
    place: PLACE,
    shape: SHAPE,
    point: 6,
    lasts: 3.2,
    room: [4, 26],

    setup(dots) {
      letters = dots.gl.createTexture()!;
      text = dots.gl.createTexture()!;
      known = '';
      lie(-0.62, 0.1);
      bend();
    },

    size(dots) {
      if (known !== dots.opt.text) {
        known = dots.opt.text;
        cut(dots);
      }

      write(dots);
    },

    begin(dots) {
      lie(-0.62, ((free(dots) - 0.5) * dots.h) / unit(dots));
    },

    step(dots, dt) {
      const { point, hand } = dots;
      const home = walk(dots);
      const to = { x: home.x + (hand.x - home.x) * hand.k, y: home.y + (hand.y - home.y) * hand.k };
      speed.x += ((to.x - point.x) * 9 - speed.x * 6) * dt;
      speed.y += ((to.y - point.y) * 9 - speed.y * 6) * dt;
      point.x += speed.x * dt;
      point.y += speed.y * dt;
      swim(dots, dt);
      return true;
    },

    rest(dots) {
      Object.assign(dots.point, { x: dots.w * 0.84, y: dots.h * free(dots) });
      const full = unit(dots);
      lie((dots.w * 0.3) / full, (dots.h * (free(dots) - 0.5)) / full);
      beat = 1.2;
      effort = 0.6;
    },

    give(dots, at, gl) {
      bend();
      const around = [9, 9, -9, -9];

      [...back, ...fins].forEach(([x, y]) => {
        around[0] = Math.min(around[0], x - 0.17);
        around[1] = Math.min(around[1], y - 0.17);
        around[2] = Math.max(around[2], x + 0.17);
        around[3] = Math.max(around[3], y + 0.17);
      });

      gl.uniform3fv(at('uBack'), back.flat());
      gl.uniform1fv(at('uFat'), FAT);
      gl.uniform3fv(at('uSide'), [...side, ...up]);
      gl.uniform3fv(at('uFins'), fins.flat());
      gl.uniform1f(at('uUnit'), unit(dots));
      gl.uniform2f(at('uMiddle'), dots.w / 2, dots.h / 2);
      gl.uniform4fv(at('uAround'), around);
      gl.uniform1i(at('uLetters'), 2);
      gl.uniform1i(at('uText'), 3);
    },
  };

  return createDots(kind, canvas, look, options);
}
