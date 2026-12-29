/**
 * What every scene does before it can draw: its shaders are compiled beside everything else, so the page
 * never stands still for them.
 */
const HEAD = '#version 300 es\nprecision highp float; precision highp int;\n';

/**
 * Begins with it, and asks nothing: every question would have to wait for the answer. `names` get the places
 * 0, 1, 2.
 */
export function build(
  gl: WebGL2RenderingContext,
  vert: string,
  frag: string,
  names: string[] = [],
  /** What its first half works out and leaves in a buffer, for others to read. */
  left?: string[],
): WebGLProgram {
  gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram()!;

  for (const [type, text] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text.startsWith('#version') ? text : HEAD + text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }

  names.forEach((name, i) => gl.bindAttribLocation(program, i, name));
  if (left) gl.transformFeedbackVaryings(program, left, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  return program;
}

/** Whether it can be used. */
export function holds(gl: WebGL2RenderingContext, program: WebGLProgram): boolean {
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return true;
  if (!gl.isContextLost())
    console.error(
      [
        gl.getProgramInfoLog(program),
        ...(gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader)),
      ].join('\n'),
    );

  return false;
}

/** Tells you when all of them are done, on a frame of its own. What it gives back stops the waiting. */
export function whenBuilt(gl: WebGL2RenderingContext, all: WebGLProgram[], then: () => void): () => void {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  let raf = 0;

  const look = () => {
    if (
      ext &&
      !gl.isContextLost() &&
      !all.every((program) => gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR))
    )
      raf = requestAnimationFrame(look);
    else then();
  };

  raf = requestAnimationFrame(look);
  return () => cancelAnimationFrame(raf);
}

/** The places of its uniforms, each asked for once. */
export function places(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const kept = new Map<string, WebGLUniformLocation | null>();

  return (name: string) => {
    if (!kept.has(name)) kept.set(name, gl.getUniformLocation(program, name));
    return kept.get(name)!;
  };
}
