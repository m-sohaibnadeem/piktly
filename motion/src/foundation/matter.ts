import { holds, places } from './shader';

/**
 * What the materials have in common. None of them is drawn: the scene keeps how high the surface is, and
 * light falls on it.
 */
export type Program = { use: () => void; at: (name: string) => WebGLUniformLocation | null; p: WebGLProgram };

export type Box = { x: number; y: number; w: number; h: number };

/** It keeps what was painted, so that only what has changed is painted again. */
export const context = (canvas: HTMLCanvasElement) =>
  canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });

/** One that has been built, ready for use. */
export const program = (gl: WebGL2RenderingContext, otherProgram: WebGLProgram): Program | null =>
  holds(gl, otherProgram)
    ? { p: otherProgram, use: () => gl.useProgram(otherProgram), at: places(gl, otherProgram) }
    : null;

/** Something for a shader to write into, and later to read from. */
export function sheet(
  gl: WebGL2RenderingContext,
  kind: number,
  filter: number,
): { tex: WebGLTexture; frame: WebGLFramebuffer; size: (w: number, h: number) => boolean } {
  const tex = gl.createTexture()!;
  const frame = gl.createFramebuffer()!;
  let width = 0;
  let height = 0;

  return {
    tex,
    frame,
    size(w, h) {
      if (w === width && h === height) return false;
      width = w;
      height = h;
      gl.bindTexture(gl.TEXTURE_2D, tex);

      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        kind,
        w,
        h,
        0,
        kind === gl.R16F ? gl.RED : gl.RGBA,
        kind === gl.R16F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null,
      );

      for (const [setting, value] of [
        [gl.TEXTURE_MIN_FILTER, filter],
        [gl.TEXTURE_MAG_FILTER, filter],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, setting, value);

      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return true;
    },
  };
}

/** One triangle over everything. */
export const ALL_V =
  'out vec2 vAt; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vAt = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }';

/** Noise that is the same wherever the canvas stands on the page. */
export const NOISE = `
uint mixed(uvec2 q) { q = q * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return n ^ (n >> 15u); }
float hash(ivec2 p) { return float(mixed(uvec2(p + 100000)) >> 8u) / 16777215.; }
float noise(vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + ivec2(1, 0)), f.x), mix(hash(i + ivec2(0, 1)), hash(i + 1), f.x), f.y); }
`;

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far it is from there to the next word. */
export const wordsAt = (boxes: Box[], x: number, y: number) => {
  let near = 1e5;

  for (const box of boxes)
    near = Math.min(
      near,
      Math.hypot(
        Math.max(Math.abs(x - box.x - box.w / 2) - box.w / 2, 0),
        Math.max(Math.abs(y - box.y - box.h / 2) - box.h / 2, 0),
      ),
    );

  return near;
};

/** Where the words are, line by line, and everything else as it stands. `at` is the corner of the scene. */
export function boxesOf(list: Iterable<Element>, at: { left: number; top: number }): Box[] {
  const out: Box[] = [];
  const range = document.createRange();

  const add = (rect: DOMRect) => {
    if (rect.width > 2 && rect.height > 2)
      out.push({ x: rect.left - at.left, y: rect.top - at.top, w: rect.width, h: rect.height });
  };

  for (const element of list) {
    if (/^(H[1-6]|P|SMALL|SPAN|A|B|LABEL)$/.test(element.tagName) || element.hasAttribute('data-words')) {
      range.selectNodeContents(element);
      for (const rect of range.getClientRects()) add(rect);
    } else if (element.children.length && !element.hasAttribute('data-stone')) {
      for (const box of boxesOf(element.children, at)) out.push(box);
    } else add(element.getBoundingClientRect());
  }

  return out;
}
