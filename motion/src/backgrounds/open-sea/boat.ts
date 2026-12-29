import type { Kit } from './waves';

/** How high the eye is above the water. */
export const CAM = 158;

/* From the sea to the screen. The eye looks straight ahead, so the horizon is a straight line. */
export const SEE = `
uniform vec2 uSize;
uniform float uHor, uF;
vec4 see(vec3 p) {
  return vec4(p.x * uF * 2. / uSize.x, (uHor * p.z - uF * (${CAM}. - p.y)) * 2. / uSize.y, p.z - 240., p.z);
}
`;

/**
 * A small boat, drawn as an engraver would: the hull is solid ink with one bare plank, the big sail is a
 * colour with its seams left open, and the small one is an outline.
 */
export type Pose = {
  x: number;
  y: number;
  z: number;
  /** Where it is going, from straight ahead. */
  turn: number;
  /** Over to the side. */
  heel: number;
  /** Bow up. */
  dive: number;
  size: number;
  /** How far the sails are up. */
  hoist: number;
  /** On which side the sails are, and how far out. */
  swing: number;
  t: number;
};

export const BOAT_V = `#version 300 es
precision highp float;
in vec3 a;
in vec4 m;
out vec4 vM;
out vec3 vN;
uniform vec3 uAt;
uniform vec4 uPose;
uniform vec3 uSail;
uniform float uT;
${SEE}
void main() {
  vec3 p = a;
  vM = m;
  if (m.x > 1.5) {
    float foot = 9.;
    p.y = foot + (p.y - foot) * (m.x > 3.5 ? 1. : uSail.x);
    float out_ = uSail.y;
    float belly = m.w * 9. * (1. + .05 * sin(uT * 7. + p.y * .12)) * min(1., uSail.x);
    if (m.x < 2.5) {
      float l = 4. - p.z;
      float s = out_;
      p = vec3(sin(s) * l, p.y, 4. - cos(s) * l) + vec3(cos(s), 0., sin(s)) * belly * sign(out_);
    } else if (m.x < 3.5) p.x += belly * 1.2 * sign(out_);
  }
  p *= uPose.w;
  float c = cos(uPose.y), s = sin(uPose.y);
  p = vec3(p.x * c + p.y * s, p.y * c - p.x * s, p.z);
  c = cos(uPose.z);
  s = sin(uPose.z);
  p = vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s);
  c = cos(uPose.x);
  s = sin(uPose.x);
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  gl_Position = see(uAt + p);
}
`;

export const BOAT_F = `#version 300 es
precision highp float;
in vec4 vM;
out vec4 o;
uniform vec3 uInk, uGlow;
uniform float uDpr;
float edge(float d, float w) {
  return clamp((w * uDpr * .5 - d / max(fwidth(d), 1e-5)) + .5, 0., 1.);
}
void main() {
  float a = 1.;
  vec3 c = uInk;
  float u = vM.y;
  float v = vM.z;
  if (vM.x < .5) {
    float px = fwidth(v);
    a = 1. - smoothstep(.20 - px, .20 + px, v) * smoothstep(.36 + px, .36 - px, v);
  } else if (vM.x < 1.5) {
    float at = u * 9.;
    a = max(edge(min(u, 1. - u), 1.6), .0) ;
    a = max(a, clamp((.12 - abs(at - floor(at + .5))) / fwidth(at) + .5, 0., 1.));
  } else if (vM.x < 2.5) {
    c = uGlow;
    float at = v * 5.5 + u * .5;
    float seam = clamp((abs(at - floor(at + .5)) / fwidth(at) - .55 * uDpr) + .5, 0., 1.);
    a = mix(1., seam, .85 * step(.06, v));
  } else if (vM.x < 3.5) {
    float at = v * 11. + u * 3.;
    a = max(max(edge(u, 2.2), edge(v, 2.2)), edge(1. - u - v, 2.2));
    a = max(a, clamp((.17 * smoothstep(.0, .8, u + v * .3) - abs(at - floor(at + .5))) / fwidth(at) + .5, 0.,
      1.));
  }
  o = vec4(c * a, a);
}
`;

/** Half as wide as it is at `s`, from the stern at 0 to the bow at 1. */
const beam = (s: number) =>
  9.5 *
  Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, s - 0.34) / 0.66, 2.1)), 0.75) *
  (0.74 + 0.26 * Math.min(1, s / 0.34));

const rail = (s: number) => 7.2 + 5.2 * Math.pow(s, 2.4) + 1.4 * Math.pow(1 - s, 3);

function body() {
  const out: number[] = [];

  const add = (...list: number[][]) => {
    for (const values of list) out.push(...values);
  };

  const quad = (values: number[], list: number[], otherValues: number[], nextValues: number[]) =>
    add(values, list, otherValues, list, nextValues, otherValues);

  const N = 16;
  const V = 5;

  /* The hull: from the rail down to under the water. */
  for (const side of [-1, 1])
    for (let i = 0; i < N; i++)
      for (let j = 0; j < V; j++) {
        const at = (k: number, l: number) => {
          const s = k / N;
          const v = l / V;
          const b = beam(s) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.6) * 0.86));

          return [
            side * b,
            rail(s) - v * (rail(s) + 7),
            -30 + 66 * s + (s > 0.8 ? (1 - v) * 5 * (s - 0.8) * 5 : 0),
            0,
            s,
            v,
            0,
          ];
        };

        quad(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
      }

  /* The stern and the deck. */
  const stern = (side: number, value: number) => [
    side * beam(0) * Math.sqrt(Math.max(0, 1 - Math.pow(value, 2.6) * 0.86)),
    rail(0) - value * (rail(0) + 7),
    -30,
    0,
    0,
    value,
    0,
  ];

  for (let j = 0; j < V; j++)
    quad(stern(-1, j / V), stern(1, j / V), stern(-1, (j + 1) / V), stern(1, (j + 1) / V));

  for (let i = 0; i < N; i++) {
    const at = (k: number, side: number) => {
      const s = k / N;

      return [
        side * beam(s),
        rail(s) - 0.9,
        -30 + 66 * s + (s > 0.8 ? 5 * (s - 0.8) * 5 : 0),
        1,
        (side + 1) / 2,
        s,
        0,
      ];
    };

    quad(at(i, -1), at(i + 1, -1), at(i, 1), at(i + 1, 1));
  }

  /* Mast, boom and bowsprit: thin posts with four sides. */
  const post = (values: number[], list: number[], r: number, kind: number) => {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ]) {
      const p = (otherValues: number[], k: number) =>
        kind === 5
          ? [otherValues[0] + dx * r * k, otherValues[1] + dy * r * k, otherValues[2]]
          : [otherValues[0] + dx * r * k, otherValues[1], otherValues[2] + dy * r * k];

      const nextValues = [kind, 0, 0, 0];

      quad(
        [...p(values, -1), ...nextValues],
        [...p(values, 1), ...nextValues],
        [...p(list, -1), ...nextValues],
        [...p(list, 1), ...nextValues],
      );
    }
  };

  post([0, 5, 4], [0, 78, 4], 0.62, 4);
  post([0, 10, 32], [0, 13.5, 46], 0.55, 5);

  /* The big sail hangs between mast, gaff and boom; the small one between the bowsprit and the mast. */
  const M = 9;

  for (let i = 0; i < M; i++)
    for (let j = 0; j < M; j++) {
      const at = (k: number, l: number) => {
        const u = k / M;
        const v = l / M;
        const foot = 33;
        const top = 3;
        const wide = foot + (top - foot) * Math.pow(v, 1.25);

        return [
          0,
          12 + v * 62 + u * (1 - v) * 1.5,
          3.2 - u * wide,
          2,
          u,
          v,
          4 * u * (1 - u) * (1 - v * 0.6) * Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.85)),
        ];
      };

      quad(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
    }

  for (let i = 0; i < M; i++)
    for (let j = 0; j < M - i; j++) {
      const at = (k: number, l: number) => {
        const u = k / M;
        const v = l / M;
        const w = 1 - u - v;

        return [
          0,
          14 * w + 13 * u + 69 * v,
          44.5 * w + 8 * u + 5.4 * v,
          3,
          u,
          v,
          9 * u * v * (0.6 + w) + 3 * u * w,
        ];
      };

      add(at(i, j), at(i + 1, j), at(i, j + 1));
      if (j < M - i - 1) add(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }

  return new Float32Array(out);
}

export function createBoat({ gl, p: item }: Kit) {
  const data = body();
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const attribLocation = gl.getAttribLocation(item.p, 'm');
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(attribLocation);
  gl.vertexAttribPointer(attribLocation, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);

  return {
    p: item,
    draw(pose: Pose) {
      gl.uniform3f(item.at('uAt'), pose.x, pose.y, pose.z);
      gl.uniform4f(item.at('uPose'), pose.turn, pose.heel, pose.dive, pose.size);
      gl.uniform3f(item.at('uSail'), pose.hoist, pose.swing, 0);
      gl.uniform1f(item.at('uT'), pose.t);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 7);
    },
  };
}
