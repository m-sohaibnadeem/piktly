import { NOISE, smooth } from '../../foundation/matter';
import type { Look } from '../../foundation/scene';
import { createSurface, type Kind, type Shared, type Surface } from '../../foundation/surface';

export type PinsOptions = Shared & {
  /** How far apart they stand. */
  gap: number;
  /** What they say, in lines. */
  say: string;
  /** How far down it stands, from 0 to 1. */
  at: number;
};

/* Seen a little from the front, so that a pin that comes up is also a pin that is seen from the side. */
const FRAG = `
in vec2 vAt;
uniform vec2 uSize;
uniform float uDpr, uNight, uFade, uGap;
uniform vec2 uCount;
uniform vec3 uPaper, uGlow;
uniform vec4 uPoint;
uniform highp sampler2D uPins, uSkin;
/* How many rows further down one could stand in front. 0: they are all down. */
uniform int uMuch;
out vec4 o;
${NOISE}
const float LEAN = .62;
vec2 at(ivec2 c) {
  if (c.x < 0 || c.y < 0 || c.x >= int(uCount.x) || c.y >= int(uCount.y)) return vec2(0.);
  return texelFetch(uPins, c, 0).rg;
}
vec2 foot(ivec2 c) {
  return vec2((float(c.x) + (((c.y & 1) == 1) ? 1. : .5)) * uGap, (float(c.y) + .5) * uGap * .866);
}
/** The one that stands nearest to it, in that row. */
int nearest(float x, int row) {
  return int(floor(x / uGap - (((row & 1) == 1) ? .5 : 0.)));
}
void main() {
  vec2 p = vAt * uSize;
  float R = uGap * .37;
  float px = .7 / uDpr;
  vec3 L = normalize(vec3(-.55, -.62, .75));
  int row = int(floor(p.y / (uGap * .866)));
  vec3 col = vec3(0.);
  /* How much of what is behind can still be seen. */
  float left = 1.;
  /* From the front to the back, until nothing more can be seen: whoever stands further to the front covers
     the others. */
  for (int j = max(uMuch, 1); j >= 0 && left > .003; j--) {
    int y = row + j;
    float u = p.x / uGap - (((y & 1) == 1) ? .5 : 0.);
    for (int i = 1; i >= 0; i--) {
      ivec2 k = ivec2(int(floor(u)) + i - ((fract(u) < .5) ? 1 : 0), y);
      if (k.y < 0) continue;
      vec2 f = foot(k);
      float dx = (p.x - f.x) / R;
      if (abs(dx) > 1.15) continue;
      vec2 it = at(k);
      float h = it.x;
      if (h < -50.) continue;
      h = max(h, 0.);
      vec2 top = f - vec2(0., h * LEAN);
      vec2 q = (p - top) / vec2(R, R * .94);
      float r = length(q);
      if (r < 1.2) {
        float cover = 1. - smoothstep(1. - px / R, 1. + px / R, r);
        float z = sqrt(max(0., 1. - r * r * .92));
        vec3 n = normalize(vec3(q * .95, z));
        float l = max(dot(n, L), 0.);
        vec3 hv = normalize(L + vec3(0., .2, 1.));
        float sp = pow(max(dot(n, hv), 0.), 48.);
        float rim = 1. - z;
        rim *= rim * rim;
        vec3 base = uPaper * mix(vec3(.98, .985, 1.), vec3(.8, .9, 1.02), uNight);
        base = mix(base, mix(vec3(.13, .15, .15), vec3(.98, .97, .93) * 1.15, uNight), it.y * .94);
        vec3 t = base * (mix(.7, .42, uNight) + mix(.42, .8, uNight) * l) + sp * mix(.34, .42, uNight)
          - rim * .1 * base;
        t *= 1. + min(h, 40.) * mix(.0016, .012, uNight);
        t *= .985 + .03 * hash(k);
        vec3 lp = vec3(uPoint.xy - f, 0.);
        float ll = length(lp.xy);
        if (uPoint.w > 0.) t += uGlow * mix(.3, 1.1, uNight) * mix(uPaper, vec3(.42), uNight)
          * exp(-ll * ll / mix(1300., 16000., uNight))
          * (.35 + .65 * max(dot(n.xy, lp.xy / max(ll, 1.)), 0.) + .3 * sp);
        col += t * cover * left;
        left *= 1. - cover;
      }
      if (h > .4) {
        float side = 1. - smoothstep(1. - px / R, 1. + px / R, abs(dx));
        float body = side * step(top.y, p.y)
          * (1. - smoothstep(-px, px, p.y - f.y - R * .55 * sqrt(max(0., 1. - dx * dx))));
        if (body > 0.) {
          vec3 n = vec3(dx, 0., sqrt(max(0., 1. - dx * dx)));
          float l = max(dot(n, normalize(vec3(-.6, 0., .8))), 0.);
          float shine = pow(max(dot(n, normalize(vec3(-.42, 0., .9))), 0.), 40.);
          float deep = clamp((p.y - top.y) / 26., 0., 1.);
          vec3 b = uPaper * mix(vec3(.5, .52, .56), vec3(.42, .5, .6), uNight) * (.45 + .75 * l)
            * (1. - .35 * deep) + shine * mix(.3, .2, uNight);
          col += b * body * left;
          left *= 1. - body;
        }
      }
    }
  }
  /* The plate they stand in. */
  if (left > .003) {
    vec3 plate = uPaper * mix(.94, .6, uNight);
    float hole = 1.;
    float dark = 0.;
    int wide = uMuch > 0 ? 1 : 0;
    for (int j = -1; j < 2; j++) {
      ivec2 c = ivec2(nearest(p.x, row + j), row + j);
      for (int i = -wide; i <= wide; i++) {
        ivec2 k = c + ivec2(i, 0);
        float h = at(k).x;
        if (h < -50.) continue;
        h = max(h, 0.);
        vec2 sh = p - foot(k);
        hole = min(hole, smoothstep(R * .96, R * 1.35, length(sh)));
        if (h > 0.) {
          float along = clamp(dot(sh, -L.xy) / dot(L.xy, L.xy) , 0., h * .9 / L.z);
          dark = max(dark, smoothstep(R * 1.35, R * .5, distance(sh, -L.xy * along)) * min(1., h / 7.));
        }
      }
    }
    /* Longer shadows, from pins further away. */
    if (uMuch > 1) for (int s = 2; s < 5; s++) {
      vec2 q = p + L.xy * float(s) * uGap;
      int y = int(floor(q.y / (uGap * .866)));
      float h = at(ivec2(nearest(q.x, y), y)).x;
      dark = max(dark, smoothstep(0., 12., h * .8 - float(s) * uGap * .8) * .8);
    }
    plate *= mix(mix(.66, .5, uNight), 1., hole) * (1. - .42 * dark);
    col += plate * (.985 + .03 * texelFetch(uSkin, ivec2(gl_FragCoord.xy), 0).r) * left;
  }
  if (uPoint.w > 0.) {
    float r = 5.5;
    vec2 a = uPoint.xy - vec2(0., uPoint.z * LEAN + r);
    float d = distance(p, a);
    if (d < 80.) {
      vec3 b3 = vec3((p - a) / r, 0.);
      b3.z = sqrt(max(0., 1. - dot(b3.xy, b3.xy)));
      vec3 ball = mix(uGlow * (.62 + .5 * max(dot(b3, L), 0.)), uGlow * 1.05, uNight);
      col = mix(col, ball, smoothstep(r + .6, r - .6, d));
      col += uNight * uGlow * .22 * exp(-max(d - r, 0.) / 9.) * step(r, d);
    }
  }
  float al = 1. - smoothstep(uFade, 1., vAt.y);
  o = vec4(min(col, 1.) * al, al);
}
`;

const SKIN = `
in vec2 vAt;
uniform vec2 uSize;
out vec4 o;
${NOISE}
void main() {
  o = vec4(noise(vAt * uSize * .7), 0., 0., 1.);
}
`;

export function createPins(canvas: HTMLCanvasElement, look: () => Look, options: PinsOptions) {
  type S = Surface<PinsOptions>;
  let nx = 0;
  let ny = 0;
  let values = new Float32Array(0);
  let data = new Float32Array(0);
  let low = new Float32Array(0);
  let said = new Float32Array(0);
  let both = new Float32Array(0);
  let shown = new Float32Array(0);
  let told = '';
  let paint = new Float32Array(0);
  let tex: WebGLTexture | null = null;
  let waves: { x: number; y: number; r: number; k: number }[] = [];
  let open = false;
  let front = 0;
  const go = { vx: 0, vy: 0 };
  const gap = (surface: S) => surface.opt.gap * Math.min(1, Math.max(0.78, surface.w / 900));
  const fx = (surface: S, i: number, j: number) => (i + (j & 1 ? 1 : 0.5)) * gap(surface);
  const fy = (surface: S, j: number) => (j + 0.5) * gap(surface) * 0.866;

  const words = (surface: S, x: number, y: number) => {
    let d = 1e5;

    for (const box of surface.boxes) {
      const qx = Math.abs(x - box.x - box.w / 2) - box.w / 2;
      const qy = Math.abs(y - box.y - box.h / 2) - box.h / 2;
      d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
    }

    return d;
  };

  const level = (surface: S, x: number, y: number) => {
    const g = gap(surface);
    const i = Math.max(0, Math.min(nx - 1, Math.round(x / g - 0.5)));
    const j = Math.max(0, Math.min(ny - 1, Math.round(y / (g * 0.866) - 0.5)));
    return Math.max(0, values[j * nx + i] ?? 0);
  };

  /**
   * Which pins come up for the words. They are written small, and every pin looks whether there is ink where
   * it stands.
   */
  const spell = (surface: S) => {
    const g = gap(surface);
    said = new Float32Array(nx * ny);
    told = `${surface.opt.say}|${surface.opt.at}|${nx}|${ny}`;
    const lines = surface.opt.say.split('\n').filter(Boolean);
    if (!lines.length) return;
    const element = document.createElement('canvas');
    const k = 3 / g;
    element.width = Math.ceil(surface.w * k);
    element.height = Math.ceil(surface.h * k);
    const context = element.getContext('2d', { willReadFrequently: true })!;

    const font = (px: number) => {
      context.font = `800 ${px}px ${getComputedStyle(canvas).fontFamily}`;
    };

    font(100);
    const wide = Math.max(...lines.map((line) => context.measureText(line).width));
    const px = Math.min((element.width * 0.86 * 100) / wide, (element.height * 0.56) / lines.length);
    font(px);
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    lines.forEach((line, i) =>
      context.fillText(
        line,
        element.width / 2,
        element.height * surface.opt.at + (i - (lines.length - 1) / 2) * px * 0.98,
      ),
    );

    const imageDataArray = context.getImageData(0, 0, element.width, element.height).data;

    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = Math.round(fx(surface, i, j) * k);
        const y = Math.round(fy(surface, j) * k);

        if (x > 0 && y > 0 && x < element.width - 1 && y < element.height - 1) {
          let a = 0;

          for (const [u, v1] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            a += imageDataArray[((y + v1) * element.width + x + u) * 4 + 3];

          said[j * nx + i] = smooth(0.42, 0.6, a / 1275);
        }
      }
  };

  const kind: Kind<PinsOptions> = {
    frag: FRAG,
    skin: SKIN,
    setup(surface) {
      const { gl } = surface;
      tex = gl.createTexture();
      nx = 0;
    },

    size(surface) {
      const { gl } = surface;
      const a = Math.ceil(surface.w / gap(surface)) + 1;
      const b = Math.ceil(surface.h / (gap(surface) * 0.866)) + 1;

      if (a !== nx || b !== ny) {
        nx = a;
        ny = b;
        values = new Float32Array(a * b);
        data = new Float32Array(a * b);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, a, b, 0, gl.RG, gl.FLOAT, null);

        for (const [k, q] of [
          [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
          [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, q);
      }

      if (paint.length !== a * b) {
        paint = new Float32Array(a * b);
        both = new Float32Array(a * b * 2);
        shown = new Float32Array(a * b * 2);
      }

      spell(surface);
      low = new Float32Array(a * b);

      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++) {
          const d = words(surface, fx(surface, i, j), fy(surface, j));
          low[j * a + i] = d < 22 ? -1 : Math.max(0, Math.min(1, (d - 26) / 40));

          if (d < 22) {
            values[j * a + i] = -100;
            data[j * a + i] = 0;
          } else if (values[j * a + i] < -50) values[j * a + i] = 0;
        }
    },

    begin(surface, a) {
      open = true;
      front = 0;
      waves.push({ x: a.x, y: a.y, r: 0, k: 1 });
    },

    step(surface, dt) {
      if (!open) return false;
      let busy = false;
      if (told !== `${surface.opt.say}|${surface.opt.at}|${nx}|${ny}`) spell(surface);
      front += dt * 700;
      const g = gap(surface);

      for (const wave of waves) {
        wave.r += 560 * dt;
        wave.k *= Math.exp(-dt * 1.5);
      }

      waves = waves.filter((wave) => wave.k > 0.03);
      if (waves.length || (surface.opt.say && front < surface.w)) busy = true;

      /* The hand comes from below. The point rolls down from what it lifts. */
      const hx = surface.hand.x;

      const hy = surface.hand.y + 16;
      const hk = surface.hand.k * 46;
      const s2 = 2 * 62 * 62;
      const px = surface.point.x;
      const py = surface.point.y;
      const wide = surface.w / 2;
      const deep = surface.h * surface.opt.at;

      for (let j = 0, index = 0; j < ny; j++) {
        const y = fy(surface, j);
        const under = hk > 0.1 && (y - hy) ** 2 < 40000;
        const by = (y - py) ** 2 < 900;

        for (let i = 0; i < nx; i++, index++) {
          if (low[index] < 0) continue;
          const x = fx(surface, i, j);
          let to = 0;

          if (under) {
            const d = (x - hx) ** 2 + (y - hy) ** 2;
            if (d < 40000) to += hk * Math.exp(-d / s2);
          }

          for (const wave of waves) {
            const d = (x - wave.x) ** 2 + (y - wave.y) ** 2;
            const out = wave.r + 70;
            const inner = Math.max(0, wave.r - 90);

            if (d < out * out && d >= inner * inner) {
              const distance = Math.sqrt(d) - wave.r;
              to += wave.k * 34 * Math.exp(-(distance * distance) / 1100);
            }
          }

          to *= low[index];

          if (said[index] || paint[index]) {
            const word = said[index] && said[index] * smooth(0, 130, front - Math.hypot(x - wide, y - deep));
            to += word * 17;

            if (paint[index] !== word) {
              paint[index] += Math.max(-dt * 5, Math.min(dt * 5, word - paint[index]));
              busy = true;
            }
          }

          if (by) {
            const d = (x - px) ** 2 + (y - py) ** 2;
            if (d < 900) to -= 7 * Math.exp(-d / 220);
          }

          if (to < 0) to = Math.max(to, -values[index]) * 0.9;
          const a = values[index];
          const b = data[index];
          if (a === 0 && b === 0 && to === 0) continue;
          const nv = b + ((to - a) * 420 - b * 25) * dt;
          data[index] = nv;
          values[index] = a + nv * dt;

          if (Math.abs(nv) > 0.6 || Math.abs(to - a) > 0.08) busy = true;
          else if (to === 0) values[index] = data[index] = 0;
        }
      }

      const e = 22;
      const gx = (level(surface, px + e, py) - level(surface, px - e, py)) / (2 * e);
      const gy = (level(surface, px, py + e) - level(surface, px, py - e)) / (2 * e);
      go.vx += (-gx * 2600 - go.vx * 1.5) * dt;
      go.vy += (-gy * 2600 - go.vy * 1.5) * dt;
      const m = 16;
      let x = px + go.vx * dt;
      let y = py + go.vy * dt;

      if (x < m || x > surface.w - m) {
        go.vx *= -0.55;
        x = Math.max(m, Math.min(surface.w - m, x));
      }

      if (y < m || y > surface.h * (1 - surface.opt.fade) - m) {
        go.vy *= -0.55;
        y = Math.max(m, Math.min(surface.h * (1 - surface.opt.fade) - m, y));
      }

      if (words(surface, x, y) < 12) {
        const nx1 = words(surface, x + 2, y) - words(surface, x - 2, y);
        const ny1 = words(surface, x, y + 2) - words(surface, x, y - 2);
        const distance = Math.hypot(nx1, ny1) || 1;
        const k = (go.vx * nx1 + go.vy * ny1) / distance;

        if (k < 0) {
          go.vx -= (1.6 * k * nx1) / distance;
          go.vy -= (1.6 * k * ny1) / distance;
        }

        x = px + go.vx * dt + (nx1 / distance) * 0.6;
        y = py + go.vy * dt + (ny1 / distance) * 0.6;
      }

      const speed = Math.hypot(go.vx, go.vy);

      if (speed < 3 && Math.hypot(gx, gy) < 0.004) go.vx = go.vy = 0;
      else busy = true;

      surface.point.x = x;
      surface.point.y = y;
      surface.point.z += (level(surface, x, y) - surface.point.z) * Math.min(1, dt * 26);
      if (Math.abs(level(surface, x, y) - surface.point.z) > 0.1) busy = true;
      void g;
      return busy;
    },

    press(surface, x, y) {
      waves.push({ x, y, r: 0, k: 1 });
      if (waves.length > 5) waves.shift();
    },

    rest(surface) {
      spell(surface);
      values = values.map((q, i) => (q < -50 ? q : said[i] * 17));
      paint = said.slice();
      data.fill(0);
      waves = [];
      open = true;
    },

    changed(surface, tiles, all) {
      const g = gap(surface);

      for (let j = 0, index = 0; j < ny; j++)
        for (let i = 0; i < nx; i++, index++) {
          const a = values[index];
          const b = (both[index * 2] = a > 0 || a < -50 ? a : 0);
          both[index * 2 + 1] = paint[index];

          if (all) {
            shown[index * 2] = b;
            shown[index * 2 + 1] = paint[index];
            continue;
          }

          const o = shown[index * 2];
          if (Math.abs(o - b) < 0.03 && Math.abs(shown[index * 2 + 1] - paint[index]) < 0.004) continue;
          const h = Math.max(o, b, 0);
          const x = fx(surface, i, j);
          const y = fy(surface, j);
          const far = Math.min(5 * g, 1.5 * g + h * 1.4);
          tiles.mark(x - g, y - h * 0.62 - g, x + far, y + far);
          shown[index * 2] = b;
          shown[index * 2 + 1] = paint[index];
        }
    },

    grade(surface, x0, y0, x1, y1) {
      const g = gap(surface);
      const q = g * 0.866;
      const i1 = Math.min(nx - 1, Math.ceil(x1 / g) + 1);
      const j1 = Math.min(ny - 1, Math.ceil(y1 / q) + 5);
      let h = 0;

      for (let j = Math.max(0, Math.floor(y0 / q) - 5); j <= j1; j++)
        for (let i = Math.max(0, Math.floor(x0 / g) - 5); i <= i1; i++) h = Math.max(h, values[j * nx + i]);

      return h < 0.05 ? 0 : Math.max(1, Math.min(5, Math.floor(1.02 + (0.716 * h) / g)));
    },
    light: (surface) => (surface.night ? [170, 330] : [90, 90]),
    give(surface, run) {
      const { gl } = surface;
      gl.uniform1f(run('uGap'), gap(surface));
      gl.uniform2f(run('uCount'), nx, ny);
      gl.bindTexture(gl.TEXTURE_2D, tex);

      if (nx) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RG, gl.FLOAT, both);
      }
    },
  };

  return createSurface(kind, canvas, look, options);
}
