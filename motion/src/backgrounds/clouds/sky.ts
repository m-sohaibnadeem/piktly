import { createDots, type Dots, type DotsKind, type DotsOptions } from '../../foundation/dots';
import type { Look } from '../../foundation/scene';

export type CloudsOptions = DotsOptions & {
  /** From one dot to the next. */
  gap: number;
  /** How much of the sky they cover, from 0 to 1. */
  cover: number;
  /** How fast they go by. */
  wind: number;
};

const CLOUDS = 7;
const PUFFS = 11;

/* Every cloud is a heap of round puffs, flat at the foot. */
const PICTURE = `
uniform vec3 uPuffs[${CLOUDS * PUFFS}];
uniform vec4 uClouds[${CLOUDS}];
float fbm(vec2 p) {
  return noise(p) * .55 + noise(p * 2.1 + 5.) * .3 + noise(p * 4.3 + 11.) * .15;
}
vec4 picture(vec2 p) {
  float unit = max(uSize.y, uSize.x * .6);
  vec2 sun = uPoint.xy;
  float away = distance(p, sun);
  float up = 1. - p.y / uSize.y;
  float mass = 0.;
  float bright = 1.;
  for (int i = 0; i < ${CLOUDS}; i++) {
    vec4 cloud = uClouds[i];
    if (cloud.z < 1. || abs(p.x - cloud.x) > cloud.z * .85 || p.y > cloud.y + cloud.z * .1 || p.y < cloud.y
      - cloud.z * .9) continue;
    float w = cloud.z;
    vec2 q = (p - cloud.xy) / w;
    float e = .02;
    vec2 lump = q * 11. + float(i) * 17.;
    float b = fbm(lump);
    vec2 slope = vec2(fbm(lump + vec2(.35, 0.)) - b, fbm(lump + vec2(0., .35)) - b) / .35;
    vec2 at = p + (vec2(noise(q * 7. + 3.), noise(q * 7. + 31.)) - .5) * w * .05;
    float h = -1e4;
    vec2 lean = vec2(0.);
    float soft = w * .035;
    for (int j = 0; j < ${PUFFS}; j++) {
      vec3 puff = uPuffs[i * ${PUFFS} + j];
      if (puff.z < 1.) continue;
      vec2 d = at - puff.xy;
      float high = puff.z - dot(d, d) / puff.z;
      if (high < h - soft * 3.) continue;
      float k = clamp(.5 + .5 * (high - h) / soft, 0., 1.);
      h = mix(h, high, k) + soft * k * (1. - k);
      lean = mix(lean, -2. * d / puff.z, k);
    }
    h += (b - .46) * w * .1;
    float foot = cloud.y + (noise(vec2(q.x * 9., float(i))) - .5) * w * .03 - p.y;
    h = min(h, foot * 1.6 + w * .012);
    float here = smoothstep(0., w * .02, h) * cloud.w;
    if (here <= 0.) continue;
    vec3 n = normalize(vec3(-lean * .9 - slope * 1.5, .85));
    vec2 to = (sun - p) / unit;
    vec3 L = normalize(vec3(to, .42));
    float lit = dot(n, L) * .5 + .5;
    lit = lit * lit * 1.25 * mix(.5, 1., smoothstep(0., w * .3, foot));
    lit += exp(-away / (unit * .22)) * smoothstep(w * .08, 0., h) * .5;
    mass = mix(mass, 1., here);
    bright = mix(bright, clamp(lit, 0., 1.), here);
  }
  float near = exp(-away / (unit * .26));
  float clear = smoothstep(uPoint.z + 3., uPoint.z + 16., away);
  /* By day the sky is printed, and a cloud is bare paper with its shade on it. At night there is only what
     the light touches. */
  float day = mix(mix(.2, .56, smoothstep(.05, 1., up)) - near * .12, .5 * pow(1. - bright, 1.35) * 1.15,
    mass);
  float dark = mix(.035 + near * .3, .05 + bright * .82, mass);
  float warm = mix(near * 1.25 * (1. - mass * .55) - .1, near * 1.5 - .05, uNight);
  return vec4(clamp(mix(day, dark, uNight), 0., .8) * clear, step(hash(ivec2(gl_FragCoord.xy) + 9), warm),
    mass, 1.);
}
`;

const PLACE = `float sizeOf(vec4 tone, ivec2 c) { return tone.r < .02 ? 0. : sqrt(tone.r) * 1.24; } vec2 pushed(vec2 home, vec4 tone) { return vec2(0.); }`;
const SHAPE = `
float shape(vec2 q, float r) {
  return smoothstep(.55, -.55, (length(q) - r) * uDpr);
}
`;

type Puff = {
  /** Its place in the cloud, counted in widths of it. */
  x: number;
  y: number;
  r: number;
  /** How far it has been blown from there, in pixels, and how fast it goes. */
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  /** How much is left of it. */
  k: number;
};

type Cloud = { x: number; y: number; w: number; pace: number; need: number; k: number; puffs: Puff[] };

/** The same ones every time, so that the sky looks as it did on the last visit. */
function heap(): Cloud[] {
  let seed = 11;

  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  /* From far to near: across, how high the foot is, how wide, how fast, and from how much cover on it is there. */
  return [
    [0.12, 0.82, 0.32, 0.3, 0.15],
    [0.62, 0.86, 0.38, 0.34, 0.4],
    [0.93, 0.74, 0.3, 0.4, 0.62],
    [0.36, 0.68, 0.46, 0.52, 0.72],
    [0.8, 0.62, 0.62, 0.66, 0.08],
    [0.16, 0.52, 0.66, 0.8, 0.28],
    [0.5, 1, 0.86, 1, 0.5],
  ].map(([x, y, w, pace, need]) => ({
    x,
    y,
    w,
    pace,
    need,
    k: 0,
    puffs: Array.from({ length: PUFFS }, (_, j) => {
      const wide = j < 7;
      const u = wide ? (j / 6) * 2 - 1 : next() * 1.1 - 0.55;
      const hill = 1 - u * u * 0.9;
      const r = wide ? 0.1 + 0.11 * hill * (0.75 + next() * 0.6) : 0.13 + next() * 0.09;
      const y = wide ? -r * 0.55 : -(0.13 + 0.17 * hill * next()) - r * 0.4;
      return { x: u * 0.4, y, r, dx: 0, dy: 0, vx: 0, vy: 0, k: 1 };
    }),
  }));
}

export function createClouds(canvas: HTMLCanvasElement, look: () => Look, options: CloudsOptions) {
  const clouds = heap();
  const speed = { x: 0, y: 0 };
  const last = { x: 0, y: 0, on: false };
  const puffs = new Float32Array(CLOUDS * PUFFS * 3);
  const heaps = new Float32Array(CLOUDS * 4);
  let sun = { x: 0, y: 0 };

  const unit = (dots: Dots<CloudsOptions>) => Math.max(dots.h, dots.w * 0.6);

  /* They come in on one side long after they have gone on the other, so nobody sees them jump. */
  const across = (dots: Dots<CloudsOptions>, cloud: Cloud) => {
    const span = dots.w + cloud.w * unit(dots) * 2;
    return (((cloud.x % 1) + 1) % 1) * span - cloud.w * unit(dots);
  };

  const wanted = (cloud: Cloud, cover: number) => Math.max(0, Math.min(1, (cover - cloud.need) * 7 + 0.5));

  /** The sun stands where there are no words. */
  const place = (dots: Dots<CloudsOptions>) => {
    const free = ([x, y]: number[]) =>
      Math.min(
        ...dots.boxes.map((box) =>
          Math.hypot(
            Math.max(box.x - x * dots.w, x * dots.w - box.x - box.w, 0),
            Math.max(box.y - y * dots.h, y * dots.h - box.y - box.h, 0),
          ),
        ),
        130,
      );

    const [x, y] = [
      [0.78, 0.26],
      [0.87, 0.34],
      [0.2, 0.26],
      [0.8, 0.14],
      [0.82, 0.62],
    ].reduce((best, spot) => (free(spot) > free(best) + 20 ? spot : best));

    return { x: x * dots.w, y: y * dots.h };
  };

  const kind: DotsKind<CloudsOptions> = {
    grid: ({ opt }) => ({ x: opt.gap, y: opt.gap, turn: 0.42 }),
    picture: PICTURE,
    place: PLACE,
    shape: SHAPE,
    point: 12,
    lasts: 3,
    room: [6, 54],

    size(dots) {
      sun = place(dots);
    },

    step(dots, dt) {
      const { point, hand } = dots;
      const full = unit(dots);
      const settle = Math.min(1, dt * 2.6);
      speed.x += ((sun.x - point.x) * 26 - speed.x * 8.4) * dt;
      speed.y += ((sun.y - point.y) * 26 - speed.y * 8.4) * dt;
      point.x += speed.x * dt;
      point.y += speed.y * dt;

      /* The wind of the hand is as strong as the hand is fast. */
      const fresh = hand.on && last.on;
      const gust = fresh ? { x: (hand.x - last.x) / dt, y: (hand.y - last.y) / dt } : { x: 0, y: 0 };
      Object.assign(last, { x: hand.x, y: hand.y, on: hand.on });
      let busy = dots.opt.wind > 0 || Math.hypot(speed.x, speed.y) > 0.5;

      for (const cloud of clouds) {
        cloud.x += (dots.opt.wind * cloud.pace * 9 * dt) / dots.w;
        const to = wanted(cloud, dots.opt.cover);
        cloud.k += (to - cloud.k) * settle;
        if (Math.abs(to - cloud.k) > 0.003) busy = true;
        const w = cloud.w * full;
        const x0 = across(dots, cloud);

        for (const puff of cloud.puffs) {
          const x = x0 + puff.x * w + puff.dx;
          const y = cloud.y * dots.h + puff.y * w + puff.dy;
          const near = hand.k * Math.exp(-((x - hand.x) ** 2 + (y - hand.y) ** 2) / 11000);
          puff.vx += Math.max(-2600, Math.min(2600, gust.x)) * near * dt * 3.4;
          puff.vy += Math.max(-2600, Math.min(2600, gust.y)) * near * dt * 3.4;
          let left = 1 - near * 0.34;

          for (const wave of dots.waves) {
            const [ox, oy] = [x - wave.x, y - wave.y];
            const far = Math.hypot(ox, oy) || 1;
            const push = Math.exp(-(((far - wave.age * 420) / 110) ** 2)) * Math.exp(-wave.age * 1.4);
            puff.vx += (ox / far) * push * 2600 * dt;
            puff.vy += (oy / far) * push * 2600 * dt;
            left = Math.min(left, 1 - 0.95 * Math.exp(-((far / 170) ** 2)) * Math.exp(-wave.age * 0.9));
          }

          left = Math.min(left, Math.exp(-Math.hypot(puff.dx, puff.dy) / (w * 0.9)));
          puff.vx -= (puff.dx * 2.2 + puff.vx * 2.3) * dt;
          puff.vy -= (puff.dy * 2.2 + puff.vy * 2.3) * dt;
          puff.dx += puff.vx * dt;
          puff.dy += puff.vy * dt;
          puff.k += (left - puff.k) * Math.min(1, dt * (left < puff.k ? 9 : 1.1));
          if (Math.abs(puff.vx) + Math.abs(puff.vy) > 0.6 || puff.k < 0.99) busy = true;
        }
      }

      return busy;
    },

    rest(dots) {
      Object.assign(dots.point, sun);
      last.on = false;

      for (const cloud of clouds) {
        cloud.k = wanted(cloud, dots.opt.cover);
        for (const puff of cloud.puffs) Object.assign(puff, { dx: 0, dy: 0, vx: 0, vy: 0, k: 1 });
      }
    },

    give(dots, at, gl) {
      const full = unit(dots);

      clouds.forEach((cloud, i) => {
        const x = across(dots, cloud);
        const y = cloud.y * dots.h;
        const w = cloud.w * full;
        heaps.set([x, y, cloud.k > 0.01 ? w : 0, Math.min(1, cloud.k * 2)], i * 4);

        cloud.puffs.forEach((puff, j) =>
          puffs.set(
            [x + puff.x * w + puff.dx, y + puff.y * w + puff.dy, puff.r * w * puff.k * cloud.k],
            (i * PUFFS + j) * 3,
          ),
        );
      });

      gl.uniform3fv(at('uPuffs'), puffs);
      gl.uniform4fv(at('uClouds'), heaps);
    },
  };

  return createDots(kind, canvas, look, options);
}
