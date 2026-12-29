import { NOISE, smooth, wordsAt } from '../../foundation/matter';
import type { Look } from '../../foundation/scene';
import { createSurface, type Kind, type Shared, type Surface } from '../../foundation/surface';

export type KnitOptions = Shared & {
  /** How wide a stitch is. */
  size: number;
  /** The pattern, as rows of a chart: every sign that is not a dot or a blank is a stitch in the second colour. */
  chart: string[];
};

/** How much lower than wide a stitch is, and how steep its two halves stand. */
const TALL = 0.8;
const STEEP = 0.95;

const FRAG = `
in vec2 vAt;
uniform vec2 uSize;
uniform float uDpr, uNight, uFade, uCell, uFront;
uniform vec3 uPaper, uGlow, uFrom, uHand;
uniform vec4 uPoint;
uniform highp sampler2D uSheet, uSkin;
uniform int uMuch;
out vec4 o;
/** Every stitch is a V: two leaves of wool that lean on each other. x: how far from the middle of the V, y:
   along the column, in stitches. */
vec2 leaf(vec2 p) {
  float x = fract(p.x / uCell);
  float u = abs(x - .5) * 2.;
  return vec2(u, p.y / (uCell * ${TALL}) + u * ${STEEP});
}
float high(vec2 p) {
  vec2 q = leaf(p);
  float f = fract(q.y);
  float a = 2. * q.x - 1.;
  float b = 2. * f - 1.;
  float over = sqrt(max(0., 1. - a * a));
  return over * (.5 + .5 * sqrt(max(0., 1. - b * b * b * b))) + (f - .5) * .16;
}
/** What is known of one stitch: how whole it is, how much of it is mended, how quiet it is there, and the
   pattern. */
vec4 stitch(vec2 id) {
  return texelFetch(uSheet, clamp(ivec2(id), ivec2(0), textureSize(uSheet, 0) - 1), 0);
}
void main() {
  vec2 at = vAt * uSize;
  vec4 skin = texelFetch(uSkin, ivec2(gl_FragCoord.xy), 0);
  vec2 p = at;
  /* It gives way under the hand, and is stretched there. */
  if (uHand.z > .002) {
    vec2 d = at - uHand.xy;
    float r = 118.;
    float l = dot(d, d) / (r * r);
    p -= d * exp(-l * 2.6) * .3 * uHand.z;
  }
  float tall = uCell * ${TALL};
  vec2 q = leaf(p);
  vec2 id = vec2(floor(p.x / uCell), floor(q.y));
  vec4 st = stitch(id);
  vec2 mid = vec2((id.x + .5) * uCell, (id.y + .5 - ${(STEEP / 2).toFixed(3)}) * tall);
  float far = distance(mid, uFrom.xy);
  float made = smoothstep(-10., -90., far - uFront);
  float whole = st.r * made;
  /* Not knitted yet: the chart that it is knitted from. */
  vec2 g = abs(fract(vec2(at.x / uCell, at.y / tall) + .5) - .5) * vec2(uCell, tall);
  float rule = smoothstep(1., .25, min(g.x, g.y));
  vec3 page = uPaper * (1. + (skin.r - .5) * .03);
  page = mix(page, mix(uPaper * .8, uPaper * 1.5 + .03, uNight), rule * .5);
  page = mix(page, page * mix(.9, 1.35, uNight), stitch(floor(vec2(at.x / uCell, at.y / tall + .5))).a * .7);
  vec3 col = page;
  if (uMuch > 0) {
    float e = .6;
    float z = high(p);
    float quiet = st.b;
    float deep = uCell * mix(mix(.27, .36, uNight), .06, quiet);
    vec3 n = normalize(vec3(-(high(p + vec2(e, 0.)) - high(p - vec2(e, 0.))) * deep / (2. * e),
      -(high(p + vec2(0., e)) - high(p - vec2(0., e))) * deep / (2. * e), 1.));
    n = normalize(n + vec3(skin.gb - .5, 0.) * .3);
    vec3 L = normalize(vec3(-.55, -.62, mix(.8, .7, uNight)));
    float lit = max(dot(n, L), 0.) / L.z;
    lit = lit > 1. ? 1. + (lit - 1.) * .45 : lit;
    lit = mix(lit, 1., mix(.12, 0., uNight));
    vec3 wool = uPaper;
    wool = mix(wool, mix(uPaper * vec3(.66, .72, .78), uPaper * 1.7 + .05, uNight),
      st.a * mix(1., .22, quiet));
    wool = mix(wool, uGlow * mix(1., .92, uNight), st.g);
    /* It is spun from two threads. */
    float side = fract(p.x / uCell) < .5 ? 1. : -1.;
    float ply = sin((q.y * 1.6 + q.x * .9 * side) * 6.2832);
    wool *= 1. + ply * mix(.045, .015, quiet);
    vec3 shade = mix(vec3(1.), mix(vec3(.62, .55, .47), vec3(.42, .46, .52), uNight),
      (1. - smoothstep(-.1, .66, z)) * mix(.72, .1, quiet));
    vec3 sky = mix(vec3(.97, .98, 1.), vec3(.74, .85, 1.02), uNight);
    vec3 sun = mix(vec3(1.03, 1.005, .97), vec3(.86, .94, 1.04), uNight);
    vec3 knit = wool * (sky * .46 + sun * .54 * lit) * shade * (1. + (skin.r - .5) * mix(.2, .28, uNight))
      * (1. + (skin.a - .5) * .12);
    /* A hole: what is behind it, and the loose threads across it. */
    if (whole < .999) {
      vec3 behind = uPaper * mix(.46, .3, uNight);
      float sag = (fract(p.x / uCell) - .5);
      float row = fract(p.y / tall + .5 + sin(id.x * 2.1 + id.y) * .12 + sag * sag * .5) - .5;
      float strand = smoothstep(1.5, .5, abs(row) * tall);
      behind = mix(behind, uPaper * mix(.86, .8, uNight), strand * .9);
      float grown = smoothstep(1. - whole, 1. - whole + .25, z + .1 + whole * .9);
      vec3 torn = mix(behind, knit, grown);
      knit = st.r < .999 ? torn : knit;
    }
    col = mix(page, knit, st.r < .999 ? made : smoothstep(0., .5, made * 1.5 + z * .5 - .5)
      * step(.001, made));
  }
  if (uPoint.w > 0.) {
    float r = uPoint.w;
    vec2 b = uPoint.xy - vec2(0., uPoint.z * .55);
    vec2 sh = at - uPoint.xy - vec2(.6, .75) * (3. + uPoint.z * .9);
    col *= 1. - .36 * (1. - uNight * .4) * smoothstep(r * 1.8, r * .4, length(sh)) / (1. + uPoint.z * .02);
    vec3 lp = vec3(uPoint.xy - at, 16. + uPoint.z);
    float ll = length(lp);
    col += uGlow * mix(.05, .3, uNight) * mix(uPaper, vec3(.34), uNight)
      * smoothstep(mix(150., 360., uNight), 0., ll) / (1. + pow(ll / mix(30., 70., uNight), 2.)) * 1.5;
    float d = distance(at, b);
    vec3 b3 = vec3((at - b) / r, 0.);
    b3.z = sqrt(max(0., 1. - dot(b3.xy, b3.xy)));
    vec3 ball = mix(uGlow * (.62 + .5 * max(dot(b3, normalize(vec3(-.6, -.6, .8))), 0.)), uGlow * 1.05,
      uNight);
    col = mix(col, ball, smoothstep(r + .6, r - .6, d));
  }
  float al = 1. - smoothstep(uFade, 1., vAt.y);
  o = vec4(min(col, 1.) * al, al);
}
`;

/** The hairs of the wool, and how the whole of it lies. */
const SKIN = `
in vec2 vAt;
uniform vec2 uSize;
out vec4 o;
${NOISE}
void main() {
  vec2 p = vAt * uSize;
  o = vec4(noise(p * .85) * .5 + noise(p * vec2(1.9, .5) + 9.) * .3 + noise(p * vec2(.5, 1.9) + 40.) * .2,
    noise(p * 1.2 + 3.), noise(p * 1.2 + 77.), noise(p * .006 + 5.) * .7 + noise(p * .017 + 31.) * .3);
}
`;

type Hole = {
  /** Its stitches, in the order in which they are mended. */
  list: number[];
  /** How far they are from the middle of it, in stitches. */
  far: number[];
  t: number;
  /** How many of them are mended. */
  done: number;
};

/** After so many, the first mends wear in and look like the rest of it. */
const MOST = 12;

export function createKnit(canvas: HTMLCanvasElement, look: () => Look, options: KnitOptions) {
  let front = 0;
  let told = 0;
  let from = { x: 0, y: 0 };
  let open = false;
  let nx = 0;
  let ny = 0;
  /** Four for every stitch: how whole, how much mended, how quiet, and the pattern. */
  let sheet = new Uint8Array(0);
  let tex: WebGLTexture | null = null;
  let holes: Hole[] = [];
  let mended: number[][] = [];
  /** Those that are wearing in. */
  let old: number[] = [];
  let news = new Set<number>();
  let fresh = true;
  let shown = { x: 0, y: 0, k: 0 };
  /** The point goes from one stitch to the next. */
  const go = { k: 1, x0: 0, y0: 0, x1: 0, y1: 0, long: 1, hop: 0 };
  /** The first hole comes by itself, so that everybody sees what happens then. */
  let first = 1.1;

  type S = Surface<KnitOptions>;
  const cell = (surface: S) => surface.opt.size * (surface.w < 700 ? 0.86 : 1);
  const tall = (surface: S) => cell(surface) * TALL;
  const far = (surface: S) => Math.hypot(surface.w, surface.h) + 200;

  const spot = (surface: S, index: number) => ({
    x: ((index % nx) + 0.5) * cell(surface),
    y: (Math.floor(index / nx) + 0.5 - STEEP / 2) * tall(surface),
  });

  const set = (index: number, part: number, value: number) => {
    const next = Math.round(Math.max(0, Math.min(1, value)) * 255);
    if (sheet[index * 4 + part] === next) return;
    sheet[index * 4 + part] = next;
    news.add(index);
  };

  const tear = (surface: S, x: number, y: number, wide = 3.3) => {
    const c = cell(surface);
    /* In the middle of a stitch or between two, so that it is round, and none is left over at its side. */
    const cx = Math.round((x / c) * 2) / 2;
    const cy = Math.round((y / tall(surface) + STEEP / 2) * 2) / 2;
    const rows: { index: number; far: number }[][] = [];

    /* A stitch is wider than it is tall. */
    const flat = tall(surface) / c;
    const high = wide / flat + 1;

    for (let j = Math.floor(cy - high); j <= cy + high; j++) {
      const row: { index: number; far: number }[] = [];

      for (let i = Math.floor(cx - wide - 1); i <= cx + wide + 1; i++) {
        if (i < 0 || j < 1 || i >= nx || j >= ny - 1) continue;
        const index = j * nx + i;
        /* Not two holes in one place, and none under the words. */
        if (sheet[index * 4] < 255 || sheet[index * 4 + 2] > 200) continue;
        const d = Math.hypot(i + 0.5 - cx, (j + 0.5 - cy) * flat);
        const reach = Math.sqrt(Math.max(0, wide * wide - (i + 0.5 - cx) ** 2)) / flat;
        if (d < wide && reach > 1) row.push({ index, far: d });
      }

      if (row.length) rows.push(rows.length % 2 ? row.reverse() : row);
    }

    const list = rows.flat();
    if (list.length < 5) return false;
    holes.push({ list: list.map((one) => one.index), far: list.map((one) => one.far), t: 0, done: 0 });
    return true;
  };

  const send = (surface: S, index: number, hop: number) => {
    const to = spot(surface, index);
    const { x, y } = surface.point;
    const long = Math.hypot(to.x - x, to.y - y);
    Object.assign(go, { k: 0, x0: x, y0: y, x1: to.x, y1: to.y, long, hop: hop * Math.min(1, long / 160) });
  };

  const kind: Kind<KnitOptions> = {
    frag: FRAG,
    skin: SKIN,

    setup(surface) {
      tex = surface.gl.createTexture();
      nx = 0;
    },

    size(surface) {
      const { gl } = surface;
      const c = cell(surface);
      const a = Math.ceil(surface.w / c) + 1;
      const b = Math.ceil(surface.h / tall(surface)) + 2;

      if (a !== nx || b !== ny) {
        nx = a;
        ny = b;
        sheet = new Uint8Array(a * b * 4);
        for (let i = 0; i < a * b; i++) sheet[i * 4] = 255;
        holes = [];
        mended = [];
        old = [];
        go.k = 1;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        for (const [k, q] of [
          [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
          [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, q);
      }

      const chart = surface.opt.chart.filter((row) => row.length);

      for (let index = 0; index < a * b; index++) {
        const { x, y } = spot(surface, index);
        sheet[index * 4 + 2] = Math.round(255 * (1 - smooth(14, 100, wordsAt(surface.boxes, x, y))));
        const row = chart[Math.floor(index / a) % (chart.length || 1)];
        const sign = row?.[(index % a) % row.length] ?? '.';
        sheet[index * 4 + 3] = sign === '.' || sign === ' ' ? 0 : 255;
      }

      fresh = true;
    },

    begin(surface, a) {
      from = { x: a.x, y: a.y };
      front = 1;
      open = true;
    },

    step(surface, dt) {
      let busy = false;

      if (open && front < far(surface)) {
        front += (300 + front * 1.9) * dt;
        busy = true;
      }

      if (open && first > 0) {
        first -= dt;
        busy = true;

        if (first <= 0) {
          /* Where there is room for it, not far from the point. */
          const spots = [
            [0.86, 0.3],
            [0.84, 0.62],
            [0.2, 0.72],
            [0.8, 0.8],
            [0.5, 0.86],
          ].map(([x, y]) => [x * surface.w, y * Math.min(surface.h, 900)]);

          const good = spots.find(([x, y]) => y < surface.h * 0.9 && wordsAt(surface.boxes, x, y) > 100);
          if (good) tear(surface, good[0], good[1], 3.1);
        }
      }

      for (const hole of holes) {
        hole.t += dt;
        const reach = hole.t * 14;

        hole.list.forEach((index, i) => {
          if (i >= hole.done) set(index, 0, 1 - smooth(0, 1.2, reach - hole.far[i]));
        });
      }

      const hole = holes[0];

      if (go.k < 1) {
        const near = go.long < cell(surface) * 2.5;
        go.k = Math.min(1, go.k + dt / (near ? 0.034 : 0.3 + Math.min(0.5, go.long / 1500)));
        const k = near ? go.k : go.k * go.k * (3 - 2 * go.k);
        surface.point.x = go.x0 + (go.x1 - go.x0) * k;
        surface.point.y = go.y0 + (go.y1 - go.y0) * k;
        surface.point.z = Math.sin(Math.PI * k) * go.hop;
        busy = true;
      } else if (hole && hole.t > 0.55) {
        busy = true;
        const index = hole.list[hole.done];
        const at = spot(surface, index);

        if (Math.hypot(at.x - surface.point.x, at.y - surface.point.y) > 1) send(surface, index, 46);
        else {
          /* This one is done, in the colour of the point: a mend may be seen. */
          set(index, 0, 1);
          set(index, 1, 1);
          hole.done++;

          if (hole.done === hole.list.length) {
            holes.shift();
            mended.push(hole.list);
            if (mended.length > MOST) old.push(...mended.shift()!);
            /* It steps aside, so that it can be seen again. */
            const row = Math.floor(index / nx);
            const near = hole.list
              .filter((one) => Math.abs(Math.floor(one / nx) - row) < 3)
              .map((one) => one % nx);

            const free = [Math.max(...near) + 2, Math.min(...near) - 2, Math.max(...near) + 3].find((i) => {
              const at = spot(surface, row * nx + i);
              return at.x > 16 && at.x < surface.w - 16 && wordsAt(surface.boxes, at.x, at.y) > 12;
            });

            if (!holes.length && free !== undefined) send(surface, row * nx + free, 24);
          } else send(surface, hole.list[hole.done], 0);
        }
      }

      if (old.length) {
        busy = true;
        old = old.filter((index) => {
          set(index, 1, sheet[index * 4 + 1] / 255 - dt * 0.8);
          return sheet[index * 4 + 1] > 0;
        });
      }

      return busy || holes.length > 0;
    },

    press(surface, x, y) {
      first = 0;
      if (holes.length < 5) tear(surface, x, y, 2.3 + Math.random() * 0.8);
    },

    rest(surface) {
      from = { x: surface.point.x, y: surface.point.y };
      front = far(surface) * 2;
      open = true;
      first = 0;
      go.k = 1;

      for (const { list } of holes) {
        for (const index of list) {
          set(index, 0, 1);
          set(index, 1, 1);
        }
        mended.push(list);
      }

      holes = [];
    },

    changed(surface, tiles, all) {
      const c = cell(surface);

      if (!all) {
        for (const index of news) {
          const { x, y } = spot(surface, index);
          tiles.mark(x - c, y - c * 1.4, x + c, y + c * 1.4);
        }

        if (told !== front) tiles.ring(from.x, from.y, told - 120, front + 12);
        const { x, y, k } = surface.hand;

        if (k > 0.002 || shown.k > 0.002)
          for (const at of [shown, { x, y }]) tiles.mark(at.x - 170, at.y - 170, at.x + 170, at.y + 170);
      }

      if (news.size) fresh = true;
      news = new Set();
      told = front;
      shown = { x: surface.hand.x, y: surface.hand.y, k: surface.hand.k };
    },

    /* As far as it is knitted. */
    grade(surface, x0, y0, x1, y1) {
      const dx = Math.max(x0 - from.x, from.x - x1, 0);
      const dy = Math.max(y0 - from.y, from.y - y1, 0);
      return Math.hypot(dx, dy) < front ? 1 : 0;
    },

    light: (surface) => (surface.night ? [180, 360] : [150, 150]),

    give(surface, run) {
      const { gl } = surface;
      gl.bindTexture(gl.TEXTURE_2D, tex);

      if (fresh) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
        fresh = false;
      }

      gl.uniform1f(run('uCell'), cell(surface));
      gl.uniform1f(run('uFront'), front);
      gl.uniform3f(run('uFrom'), from.x, from.y, 0);
      gl.uniform3f(run('uHand'), surface.hand.x, surface.hand.y, surface.hand.k);
    },
  };

  return createSurface(kind, canvas, look, options);
}
