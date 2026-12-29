import { createDots, type Dots, type DotsKind, type DotsOptions } from '../../foundation/dots';
import type { Look } from '../../foundation/scene';

export type MoonOptions = DotsOptions & {
  /** From one dot to the next. */
  gap: number;
  /** Where its middle is, and how large it is, counted in widths and heights of the scene. */
  at: { x: number; y: number };
  size: number;
};

/** How many craters somebody can add. */
const HITS = 8;

const BOWL = `
/** A bowl with a wall around it, by how far it is from the middle. */
float bowl(float d) {
  return d < 1. ? mix(-.62, (d * d - 1.) * .9, smoothstep(.3, .55, d)) + .34 * smoothstep(.62, 1., d)
    : .34 * exp(-(d - 1.) * 5.);
}
`;

/* The ground itself never changes. How steep it is everywhere, and where the dark seas are, is laid down once. */
const GROUND = `
${BOWL}
float hash3(ivec3 p) {
  return hash(p.xy + p.z * ivec2(157, 113));
}
float noise3(vec3 p) {
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 a = vec4(hash3(i), hash3(i + ivec3(1, 0, 0)), hash3(i + ivec3(0, 1, 0)), hash3(i + ivec3(1, 1, 0)));
  vec4 b = vec4(hash3(i + ivec3(0, 0, 1)), hash3(i + ivec3(1, 0, 1)), hash3(i + ivec3(0, 1, 1)),
    hash3(i + ivec3(1, 1, 1)));
  vec4 m = mix(a, b, f.z);
  vec2 n = mix(m.xz, m.yw, f.x);
  return mix(n.x, n.y, f.y);
}
float sea(vec3 p) {
  return smoothstep(.5, .62, noise3(p * 1.6 + 4.) * .72 + noise3(p * 4.5 + 9.) * .28);
}
/** Of all those that reach a place, the one that lies nearest to it. */
float craters(vec3 p, float many, float some, float size) {
  vec3 q = p * many;
  ivec3 c = ivec3(floor(q));
  float best = 2.4;
  float h = 0.;
  for (int k = 0; k < 27; k++) {
    ivec3 n = c + ivec3(k % 3, (k / 3) % 3, k / 9) - 1;
    float r = hash3(n + 5);
    if (r > some) continue;
    vec3 at = normalize(vec3(n) + vec3(hash3(n), hash3(n + 31), hash3(n + 67))) * many;
    float own = hash3(n + 201);
    r = size * (.35 + .65 * own * own);
    float d = distance(q, at) / r;
    if (d < best) {
      best = d;
      h = bowl(d) * r / many * smoothstep(2.4, 1.6, d);
    }
  }
  return h;
}
float high(vec3 p) {
  float calm = 1. - sea(p) * .75;
  return craters(p, 2.1, .26, .5) * .46 + craters(p, 4.4, .24, .5) * .5
    + (craters(p, 9., .3, .5) * .5 + (noise3(p * 6.) - .5) * .012) * calm;
}
vec4 once(vec2 uv) {
  float a = uv.x * 6.283185;
  float b = (uv.y - .5) * 3.141593;
  vec3 s = vec3(cos(b) * sin(a), sin(b), cos(b) * cos(a));
  float e = .0045;
  vec3 up = abs(s.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
  vec3 x = normalize(cross(up, s));
  vec3 y = cross(s, x);
  float h = high(s);
  vec3 steep = (x * (high(normalize(s + x * e)) - h) + y * (high(normalize(s + y * e)) - h)) / e;
  return vec4(steep * .25 + .5, sea(s));
}
`;

/* One bit: a dot is there, or it is not. What looks grey is only how many of them there are. */
const PICTURE = `
uniform vec3 uMoon, uLight;
uniform mat3 uSpin;
uniform vec4 uHits[${HITS}];
${BOWL}
vec4 picture(vec2 p) {
  vec2 q = (p - uMoon.xy) / uMoon.z;
  float d = length(q);
  float edge = uMoon.z * (d - 1.);
  float to = distance(p, uPoint.xy);
  ivec2 cell = ivec2(gl_FragCoord.xy);
  float lamp = exp(-to / 42.) * .9 * step(uPoint.z + 7., to);
  if (d > 1.) {
    float r = hash(cell + 401);
    float star = step(.9965, r) * (.5 + .5 * sin(uTime * (.6 + r * 900. - 897.) + r * 9e3));
    float ring = .34 * exp(-edge / (uMoon.z * .2)) * (1. - uNight);
    return vec4(max(max(step(.35, star), lamp), ring), step(.3, lamp), step(.35, star), 1.);
  }
  vec3 n = vec3(q, sqrt(max(0., 1. - d * d)));
  vec3 s = uSpin * n;
  vec4 ground = textureLod(uOnce,
    vec2(fract(atan(s.x, s.z) / 6.283185), asin(clamp(s.y, -1., 1.)) / 3.141593 + .5), 0.);
  vec3 steep = (ground.xyz - .5) * 4.;
  for (int i = 0; i < ${HITS}; i++) {
    vec4 hit = uHits[i];
    if (hit.w <= 0.) continue;
    vec3 way = s - hit.xyz;
    float l = length(way);
    float far = l / hit.w;
    if (far > 2.4) continue;
    way = way - s * dot(way, s);
    steep = mix(steep, steep * .15, smoothstep(1.2, .7, far))
      + way / max(l, 1e-4) * (bowl(far + .03) - bowl(far - .03)) / .06 * .8;
  }
  vec3 m = normalize(n - transpose(uSpin) * steep);
  float side = dot(n, uLight);
  float lit = max(0., dot(m, uLight)) * smoothstep(-.1, .14, side);
  lit = pow(lit, .75) * mix(1.16, .5, ground.a);
  return vec4(mix(clamp((1. - lit) * .95, 0., 1.), clamp(lit + .025, 0., 1.), uNight), 0., 0., 1.);
}
`;

/* The pattern of the threshold is the same for every four by four of them, and then again for those. */
const PLACE = `float bayer(ivec2 c) { int n = 0; for (int i = 0; i < 3; i++) { int x = (c.x >> i) & 1; int y = (c.y >> i) & 1; n = n * 4 + ((x ^ y) * 2 + y); } return (float(n) + .5) / 64.; }
float sizeOf(vec4 tone, ivec2 c) { if (tone.b > .5) return tone.r * .9; return tone.r > bayer(c) ? .86 : 0.; }
vec2 pushed(vec2 home, vec4 tone) { vec2 by = vec2(0.); for (int i = 0; i < 4; i++) { vec3 w = uWaves[i]; if (w.z > 2.) continue; vec2 d = home - w.xy; float l = length(d) + .01; float own = hash(ivec2(home)); float up = max(0., 1. - w.z / (.5 + own * .7)); by += d / l * exp(-l / 46.) * (30. + 130. * own) * sin(min(1., w.z / (.5 + own * .7)) * 3.1416) + vec2(0., -1.) * exp(-l * l / 2600.) * 120. * own * up * sin(min(1., w.z * 2.) * 3.1416); } return by; }`;

const SHAPE = `
float shape(vec2 q, float r) {
  vec2 d = abs(q) - r;
  return smoothstep(.5, -.5, max(d.x, d.y) * uDpr);
}
`;

type Hit = { x: number; y: number; z: number; r: number; to: number };

export function createMoon(canvas: HTMLCanvasElement, look: () => Look, options: MoonOptions) {
  let hits: Hit[] = [];
  let turn = 0.4;
  let round = -2.3;
  let held = 0;
  const speed = { x: 0, y: 0 };
  const now = { x: options.at.x, y: options.at.y, size: options.size };
  const list = new Float32Array(HITS * 4);

  const ball = (dots: Dots<MoonOptions>) => ({
    x: now.x * dots.w,
    y: now.y * dots.h,
    r: (now.size * Math.min(dots.h, dots.w * 1.1)) / 2,
  });

  /* From the ball as it is seen to the ball as it was made: it leans a little, and turns. */
  const spin = () => {
    const lean = 0.32;
    const [c, s, k, l] = [Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)];

    return [
      [c * k, -c * l, s],
      [l, k, 0],
      [-s * k, s * l, c],
    ];
  };

  /** The light goes around it, unless a hand has it. */
  const orbit = (dots: Dots<MoonOptions>) => {
    const { x, y, r } = ball(dots);
    const [ox, oy] = [Math.cos(round) * r * 1.26, Math.sin(round) * r * 0.86 - r * 0.24];

    return {
      x: Math.max(24, Math.min(dots.w - 24, x + ox)),
      y: Math.max(40, Math.min(dots.h - 30, y + oy)),
    };
  };

  const kind: DotsKind<MoonOptions> = {
    grid: ({ opt }) => ({ x: opt.gap, y: opt.gap }),
    once: GROUND,
    picture: PICTURE,
    place: PLACE,
    shape: SHAPE,
    point: 7,
    lasts: 1.6,
    room: [8, 40],

    begin(dots) {
      const { x, y } = ball(dots);
      round = Math.atan2(dots.point.y - y, dots.point.x - x);
    },

    step(dots, dt) {
      const { point, hand, opt } = dots;
      turn += dt * 0.035;
      round += dt * 0.09 * (1 - hand.k);
      now.x += (opt.at.x - now.x) * Math.min(1, dt * 4);
      now.y += (opt.at.y - now.y) * Math.min(1, dt * 4);
      now.size += (opt.size - now.size) * Math.min(1, dt * 4);
      held += ((hand.on ? 1 : 0) - held) * Math.min(1, dt * 5);
      const home = orbit(dots);
      const to = { x: home.x + (hand.x - home.x) * held, y: home.y + (hand.y - home.y) * held };
      speed.x += ((to.x - point.x) * 46 - speed.x * 12) * dt;
      speed.y += ((to.y - point.y) * 46 - speed.y * 12) * dt;
      point.x += speed.x * dt;
      point.y += speed.y * dt;

      if (hand.on) {
        const { x, y } = ball(dots);
        round = Math.atan2((point.y - y) / 0.86, (point.x - x) / 1.26);
      }

      for (const hit of hits) hit.r += (hit.to - hit.r) * Math.min(1, dt * 14);
      return true;
    },

    /** What falls on it leaves a crater there for good. */
    press(dots, px, py) {
      const { x, y, r } = ball(dots);
      const q = [(px - x) / r, (py - y) / r];
      const far = Math.hypot(...q);
      if (far > 0.97) return;
      const n = [...q, Math.sqrt(1 - far * far)];
      const [a, b, c] = spin().map((row) => row[0] * n[0] + row[1] * n[1] + row[2] * n[2]);
      hits = [...hits, { x: a, y: b, z: c, r: 0, to: 0.075 + (hits.length % 3) * 0.028 }].slice(-HITS);
    },

    rest(dots) {
      Object.assign(now, { x: dots.opt.at.x, y: dots.opt.at.y, size: dots.opt.size });
      held = 0;
      round = -2.3;
      for (const hit of hits) hit.r = hit.to;
      Object.assign(dots.point, orbit(dots));
    },

    give(dots, at, gl) {
      const { x, y, r } = ball(dots);
      gl.uniform3f(at('uMoon'), x, y, r);
      const rows = spin();
      gl.uniformMatrix3fv(at('uSpin'), true, rows.flat());

      /* It is a lamp in front of the ball while it is near its middle, and behind it far outside. */
      const [lx, ly] = [(dots.point.x - x) / r, (dots.point.y - y) / r];
      const far = Math.hypot(lx, ly);
      const lz = 0.95 - far * 0.62;
      const len = Math.hypot(lx, ly, lz);
      gl.uniform3f(at('uLight'), lx / len, ly / len, lz / len);
      list.fill(0);
      hits.forEach((hit, i) => list.set([hit.x, hit.y, hit.z, hit.r], i * 4));
      gl.uniform4fv(at('uHits'), list);
    },
  };

  return createDots(kind, canvas, look, options);
}
