import { ALL_V, context, program, sheet, type Program } from './matter';
import { createPlay, type Play, type PlayScene } from './play';
import type { Look } from './scene';
import { build } from './shader';
import { createTiles, type Tiles } from './tiles';

/**
 * A material that is one surface: something is at every place, and light falls on it. This is what those
 * have in common.
 */
export type Surface<O> = Play<O>;
export type SurfaceScene<O> = PlayScene<O>;

export type Shared = { one: boolean; fade: number };

export type Kind<O> = {
  frag: string;
  /**
   * What never changes on it, such as its grain, is worked out once for every dot. The shader reads it from
   * uSkin.
   */
  skin?: string;
  /** Once, and again when the context has been lost. */
  setup?: (s: Surface<O>) => void;
  size?: (s: Surface<O>) => void;
  begin: (s: Surface<O>, from: { x: number; y: number }) => void;
  /** True as long as something moves. */
  step: (s: Surface<O>, dt: number) => boolean;
  press: (s: Surface<O>, x: number, y: number) => void;
  /** Marks what is different since the last time. `all` means that it is all painted anyway. */
  changed: (s: Surface<O>, tiles: Tiles, all: boolean) => void;
  give: (s: Surface<O>, u: Program['at']) => void;
  /** How much there is to do in a square: the shader gets it as uMuch. */
  grade: (s: Surface<O>, x0: number, y0: number, x1: number, y1: number) => number;
  /** How far the light of the point reaches: where it matters, and where it ends. */
  light: (s: Surface<O>) => [number, number];
  /** Everything in its place at once. */
  rest: (s: Surface<O>) => void;
};

export function createSurface<O extends Shared>(
  kind: Kind<O>,
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: O,
): SurfaceScene<O> | null {
  const gl = context(canvas);
  if (!gl) return null;

  const tiles = createTiles(gl, canvas);
  let light: Program;
  let grain: Program | null = null;
  let skin: ReturnType<typeof sheet>;
  const was = { x: 0, y: 0, z: 0, on: false, lamp: false };

  return createPlay<O>(gl, canvas, look, options, {
    sheet: true,
    begin: kind.begin,
    step: kind.step,
    press: kind.press,
    rest: kind.rest,
    size: kind.size,
    build: () => [build(gl, ALL_V, kind.frag), ...(kind.skin ? [build(gl, ALL_V, kind.skin)] : [])],

    setup(surface, [first, second]) {
      const made = program(gl, first);
      if (!made) return false;
      light = made;
      grain = second ? program(gl, second) : null;
      skin = sheet(gl, gl.RGBA8, gl.NEAREST);
      kind.setup?.(surface);
      return true;
    },

    paint(surface, all) {
      if (all) tiles.size(surface.w, surface.h);
      const point = surface.point;
      const lit = point.on && surface.opt.one;
      const moved = lit !== was.on || point.x !== was.x || point.y !== was.y || point.z !== was.z;

      if (!all && (moved || was.lamp)) {
        const [near, reach] = kind.light(surface);

        for (const at of [was, point])
          if (at.on)
            tiles.mark(
              at.x - 34 - at.z * 1.3,
              at.y - 34 - at.z,
              at.x + 34 + at.z * 1.3,
              at.y + 34 + at.z * 1.3,
            );

        if (moved) tiles.glow(point.x, point.y, near, reach);
        else tiles.mark(point.x - reach, point.y - reach, point.x + reach, point.y + reach);

        was.lamp = moved;
      }

      Object.assign(was, { x: point.x, y: point.y, z: point.z, on: lit });

      if (all && grain) {
        skin.size(canvas.width, canvas.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, skin.frame);
        gl.viewport(0, 0, canvas.width, canvas.height);
        grain.use();
        gl.uniform2f(grain.at('uSize'), surface.w, surface.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      kind.changed(surface, tiles, all);
      gl.viewport(0, 0, canvas.width, canvas.height);
      light.use();
      const run = light.at;
      gl.uniform2f(run('uSize'), surface.w, surface.h);
      gl.uniform1f(run('uDpr'), surface.dpr);
      gl.uniform1f(run('uNight'), surface.night);
      gl.uniform1f(run('uFade'), 1 - Math.max(0.001, surface.opt.fade));
      gl.uniform3fv(run('uPaper'), surface.ink);
      gl.uniform3fv(run('uGlow'), surface.glow);
      gl.uniform4f(run('uPoint'), point.x, point.y, point.z, lit ? 5.5 : 0);

      if (grain) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, skin.tex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(run('uSkin'), 1);
      }

      kind.give(surface, run);

      tiles.draw(
        surface.dpr,
        (a, b, c, d) => kind.grade(surface, a, b, c, d),
        (level) => gl.uniform1i(run('uMuch'), level),
      );

      /* The light has just come to rest: once more, for all that it reaches. */
      return was.lamp;
    },
  });
}
