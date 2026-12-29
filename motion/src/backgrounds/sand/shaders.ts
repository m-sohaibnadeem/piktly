import { NOISE } from '../../foundation/matter';

/** How far apart the teeth of the rake are. */
export const TOOTH = 9;

/** How far the light of the point reaches at night. */
export const LAMP = 640;

export const STROKE_V = `
in vec4 aLine;
in vec4 aMore;
/* x, y: where it came from. z: half its width. w: 0 a stroke, 1 its first piece, 2 its last, 3 a smooth
   place, 4 a smooth stroke. */
uniform vec4 uView;
out vec2 vP;
flat out vec4 vLine;
flat out vec4 vMore;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec2 p;
  if (aMore.w == 3.) p = aLine.xy + q * (aLine.zw + aMore.z + 2.);
  else {
    vec2 d = aLine.zw - aLine.xy;
    float l = max(length(d), .001);
    d /= l;
    float w = aMore.z + 2.;
    p = (aLine.xy + aLine.zw) * .5 + d * q.x * (l * .5 + w) + vec2(-d.y, d.x) * q.y * w;
  }
  vP = p;
  vLine = aLine;
  vMore = aMore;
  gl_Position = vec4((p - uView.xy) / uView.zw * 2. - 1., 0., 1.);
}
`;

export const STROKE_F = `
in vec2 vP;
flat in vec4 vLine;
flat in vec4 vMore;
uniform vec4 uFront;
out vec4 o;
${NOISE}
void main() {
  float hw = vMore.z;
  float a = 1.;
  float d;
  float crumb = (noise(vP * .42) - .5) * 1.5 + (noise(vP * .13) - .5) * .9;
  if (vMore.w == 3.) {
    vec2 q = abs(vP - vLine.xy) - vLine.zw;
    d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    if (d > hw + 1.) discard;
    o = vec4(.42, 0., 0., smoothstep(hw + 1., hw - 1., d));
    return;
  }
  vec2 u = vLine.zw - vLine.xy;
  float l = max(length(u), .001);
  u /= l;
  vec2 r = vP - vLine.xy;
  float t = dot(r, u);
  float s = dot(r, vec2(-u.y, u.x));
  d = s;
  if (t < 0.) {
    if (vMore.w == 1. || dot(r, vMore.xy) < 0.) discard;
    d = sign(s) * length(r);
  } else if (t > l) {
    if (vMore.w != 2.) discard;
    d = sign(s) * length(r - u * l);
  }
  d += crumb;
  float e = abs(d);
  if (e > hw + 1.) discard;
  if (vMore.w == 4.) {
    o = vec4(.42, 0., 0., smoothstep(hw + 1., hw - 1., e));
    return;
  }
  a = smoothstep(hw + 1., hw - .5, e);
  if (vMore.w == 1.) a *= smoothstep(0., 5., t);
  /* Between two teeth the sand is pushed up to an edge, as steep as sand can be. */
  float x = abs(fract(d / ${TOOTH}.) - .5) * 2.;
  float h = 1. - sqrt((1. - x) * (1. - x) + .035);
  h = mix(h, x, .35);
  h = 1. - h;
  if (uFront.z >= 0.) a *= smoothstep(uFront.z, uFront.z - 90., distance(vP, uFront.xy)
    + (noise(vP * .02) - .5) * 60.);
  o = vec4(h, 0., 0., a);
}
`;

/**
 * The grains, every one of which lies a little differently, and the slow waves of the ground. They are
 * worked out once for every dot: how it leans, how light it is, and whether it glints.
 */
export const GRAIN_F = `
in vec2 vAt;
uniform vec4 uView;
uniform float uGrain, uNight;
out vec4 o;
${NOISE}
void main() {
  vec2 p = uView.xy + vAt * uView.zw;
  vec2 cell = floor(p * uGrain);
  float g1 = hash(ivec2(cell));
  float g2 = hash(ivec2(cell) + 7919);
  float lump = noise(p * .012) * .6 + noise(p * .05) * .3;
  vec2 g = (vec2(g1, g2) - .5) * .15 + (vec2(noise(p * .3), noise(p * .3 + 90.)) - .5) * .12
    + (vec2(noise(p * .018), noise(p * .018 + 40.)) - .5) * .05;
  float c = 1. + (lump - .45) * .09 + (g1 - .5) * mix(.075, .2, uNight);
  /* Every so often a dark grain, and one that glints. */
  c *= 1. - .2 * step(.988, g2);
  o = vec4(g / .34 + .5, (c - .65) / .6, step(.9965, g1));
}
`;

export const LIGHT_F = `
in vec2 vAt;
uniform sampler2D uHigh;
uniform highp sampler2D uSkin;
/* 1: there may be a stone. 2: the light of the point gets here. */
uniform int uMuch;
uniform vec4 uView;
/* where on the page, and how large */
uniform vec2 uGrain;
uniform float uNight, uFade, uFoot;
uniform vec3 uSand, uGlow;
uniform vec3 uSun;
/* where it comes from, and how high */
uniform vec4 uPoint;
/* x, y, how high, how large */
uniform float uLamp;
uniform int uStones;
uniform vec4 uStone[14];
/* x, y, long, wide */
uniform vec4 uKind[14];
/* turn, high, which, how far it still has to fall */
out vec4 o;
${NOISE}
const float A = 1.9;
float high(vec2 p) {
  return texture(uHigh, (p - uView.xy) / uView.zw).r * A;
}
vec2 slope(vec2 p) {
  const float e = .75;
  return vec2(high(p + vec2(e, 0.)) - high(p - vec2(e, 0.)), high(p + vec2(0., e)) - high(p - vec2(0., e)))
    / (2. * e);
}
/** How much of the light arrives, when it comes from there. */
float arrives(vec2 p, float h, vec2 to, float rise) {
  float s = 1.;
  for (int i = 1; i < 8; i++) {
    float t = float(i) * 1.25;
    float over = high(p + to * t) - h - t * rise;
    s = min(s, 1. - smoothstep(-.12, .5, over));
  }
  return s;
}
/** The outline of a stone is never quite an ellipse. */
float shape(vec2 q, vec4 k, vec4 s) {
  float a = atan(q.y / s.w, q.x / s.z);
  return length(q / s.zw) * (1. + .05 * sin(a * 3. + k.z * 4.) + .035 * sin(a * 2. - k.z * 7.)
    + .012 * sin(a * 7. + k.z));
}
vec2 turned(vec2 q, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(q.x * c + q.y * s, q.y * c - q.x * s);
}
void main() {
  vec2 p = uView.xy + vAt * uView.zw;
  float h = high(p);
  vec2 g = slope(p);
  vec4 skin = texelFetch(uSkin, ivec2(gl_FragCoord.xy), 0);
  g += (skin.xy - .5) * .34;
  vec3 n = normalize(vec3(-g, 1.));
  float rise = uSun.z;
  vec3 L = normalize(vec3(uSun.xy, rise));
  float flat_ = L.z;
  float lit = max(dot(n, L), 0.) / flat_;
  float open = arrives(p, h, uSun.xy, rise);
  float shade = 1.;
  float close = 1.;
  vec3 stone = vec3(0.);
  float isStone = 0.;
  if ((uMuch & 1) == 1) for (int i = 0; i < uStones; i++) {
    vec4 s = uStone[i];
    vec4 k = uKind[i];
    vec2 d = p - s.xy;
    float big = max(s.z, s.w);
    if (dot(d, d) > pow(big * 1.1 + (k.y + k.w) / rise + 20., 2.)) continue;
    for (int j = 0; j < 9; j++) {
      float z = (float(j) + .5) / 9. * k.y;
      vec2 q = turned(d + uSun.xy * (z + k.w) / rise, k.x);
      float r = shape(q, k, s) / sqrt(max(1. - pow(z / k.y, 2.2), .02));
      float soft = .05 + z / k.y * .12 + k.w * .004;
      shade = min(shade, mix(1., smoothstep(1. - soft, 1. + soft, r), 1. / (1. + k.w * .01)));
    }
    vec2 q = turned(d - vec2(0., -k.w * .55), k.x);
    float r = shape(q, k, s);
    if (k.w < 2.) close *= mix(1., smoothstep(.9, 1.35, r), .5);
    if (r < 1.02) {
      float cover = smoothstep(1.02, 1.02 - 1.8 / min(s.z, s.w), r);
      float e = .8;
      vec2 dr = vec2(shape(q + vec2(e, 0.), k, s) - shape(q - vec2(e, 0.), k, s),
        shape(q + vec2(0., e), k, s) - shape(q - vec2(0., e), k, s)) / (2. * e);
      float rr = min(r, .995);
      float z = pow(1. - pow(rr, 2.6), .5);
      vec2 dz = -k.y * 1.3 * pow(rr, 1.6) / max(z, .16) * dr;
      dz = turned(dz, -k.x);
      vec2 rock = q * .09 + k.z * 31.;
      ivec2 cell = ivec2(floor(p * uGrain.x));
      float g1 = hash(cell);
      float g2 = hash(cell + 7919);
      dz += (vec2(noise(rock * 3.), noise(rock * 3. + 50.)) - .5) * .22 + (vec2(g1, g2) - .5) * .22;
      vec3 m = normalize(vec3(-dz, 1.));
      float vein = smoothstep(.035, 0., abs(noise(rock * .8 + noise(rock * 2.) * .9) - .5))
        * step(.5, fract(k.z * 1.7));
      vec3 body = mix(vec3(.30, .315, .325), vec3(.41, .40, .385), fract(k.z * 2.3));
      body *= .82 + .3 * noise(rock * 1.6) + (g1 - .5) * .2;
      body = mix(body, vec3(.72, .71, .68), vein * .55);
      body = mix(body, body * .5, uNight);
      float ld = max(dot(m, L), 0.);
      vec3 hv = normalize(L + vec3(0., 0., 1.));
      float sp = pow(max(dot(m, hv), 0.), 26.) * .16;
      vec3 c = body * (mix(vec3(.42, .46, .52), vec3(.3, .36, .44), uNight) * (.55 + .45 * m.z)
        + ld * mix(vec3(1.12, 1.06, .96), vec3(.62, .74, .9), uNight))
        + sp * mix(vec3(1.), vec3(.5, .62, .8), uNight);
      vec3 lp = vec3(uPoint.xy - p, 26. + uPoint.z - z * k.y * .3);
      float ll = length(lp);
      c += smoothstep(${LAMP}., 400., ll) * uLamp * body * 3.2 * uGlow * max(dot(m, lp / ll), 0.)
        / (1. + pow(ll / 95., 2.));
      stone = mix(stone, c, cover);
      isStone = max(isStone, cover);
    }
  }
  float sun = lit * open * mix(shade, 1., 0.);
  vec3 warm = mix(vec3(1.02, 1.005, .975), vec3(.88, .97, 1.06), uNight);
  vec3 cool = mix(vec3(.95, .965, 1.), vec3(.84, .94, 1.04), uNight);
  float amb = mix(.6, .42, uNight);
  float valley = mix(.8, 1.04, smoothstep(0., A, h));
  vec3 c = uSand * (cool * amb * valley * close + warm * (1. - amb) * sun * (.7 + .3 * close));
  c *= skin.z * .6 + .65;
  c += skin.w * sun * mix(.12, .16, uNight);
  if ((uMuch & 2) == 2) {
    vec3 lp = vec3(uPoint.xy - p, 15. + uPoint.z);
    float ll = length(lp);
    float ends = smoothstep(${LAMP}., 400., ll);
    vec2 to = lp.xy / max(length(lp.xy), .001);
    float up = lp.z / max(length(lp.xy), 6.);
    float got = arrives(p, h, to, max(up, .06));
    for (int i = 0; i < uStones; i++) {
      vec2 d = p - uStone[i].xy;
      float along = dot(uStone[i].xy - p, to);
      if (along > 0. && along < length(lp.xy)) {
        float miss = abs(dot(d, vec2(-to.y, to.x)));
        float b = min(uStone[i].z, uStone[i].w);
        got *= smoothstep(b * .8, b * 1.25, miss);
      }
    }
    vec3 warm2 = uGlow * (.3 + .7 * uGlow);
    c += ends * uLamp * (dot(uSand, vec3(.33)) + .03) * warm2
      * (max(dot(n, lp / ll), 0.) * got * 5.6 / (1. + pow(ll / 74., 2.))
      + .5 * got / (1. + pow(ll / 230., 2.)));
  }
  c = mix(c, stone, isStone);
  if (uPoint.w > 0.) {
    vec2 sh = p + uSun.xy * (uPoint.z + uPoint.w * .7) / rise - uPoint.xy;
    c *= 1. - .42 * (1. - uNight) * smoothstep(uPoint.w * 1.5, uPoint.w * .5, length(sh * vec2(1., 1.)))
      / (1. + uPoint.z * .02);
    vec2 q = p - uPoint.xy + vec2(0., uPoint.z * .55);
    float d = length(q);
    float ball = smoothstep(uPoint.w + .6, uPoint.w - .6, d);
    vec3 m = vec3(q / uPoint.w, 0.);
    m.z = sqrt(max(0., 1. - dot(m.xy, m.xy)));
    vec3 b = mix(uGlow * (.62 + .5 * max(dot(m, normalize(vec3(uSun.xy, .9))), 0.)), uGlow * 1.05, uNight);
    c = mix(c, b, ball);
    c += uLamp * uGlow * .32 * exp(-max(d - uPoint.w, 0.) / 9.) * (1. - ball);
  }
  float a = 1. - smoothstep(uFade, 1., (p.y) / uFoot) ;
  o = vec4(min(c, 1.) * a, a);
}
`;
