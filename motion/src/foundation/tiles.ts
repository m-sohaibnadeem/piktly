/**
 * Only what has changed is painted again. The picture is divided into squares; whoever moves something
 * marks where, and the rest stays as it is.
 */
const TILE = 64;

export type Tiles = {
  size: (w: number, h: number) => void;
  /** Everything, once. */
  all: () => void;
  /** From one corner to the other, in pixels. */
  mark: (x0: number, y0: number, x1: number, y1: number) => void;
  /** All squares that a ring touches. */
  ring: (x: number, y: number, from: number, to: number) => void;
  /** Light that falls off: near by every time, further away in turns, for there it hardly changes. */
  glow: (x: number, y: number, near: number, reach: number) => void;
  /**
   * Draws every marked square. `grade` says how much there is to do in one of them, `set` prepares for that.
   */
  draw: (
    dpr: number,
    grade: (x0: number, y0: number, x1: number, y1: number) => number,
    set: (grade: number) => void,
  ) => void;
};

export function createTiles(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): Tiles {
  let nx = 0;
  let ny = 0;
  let on = new Uint8Array(0);
  let turn = 0;

  const dist = (i: number, j: number, x: number, y: number) =>
    Math.hypot(
      Math.max(i * TILE - x, x - i * TILE - TILE, 0),
      Math.max(j * TILE - y, y - j * TILE - TILE, 0),
    );

  const mark = (x0: number, y0: number, x1: number, y1: number) => {
    const a = Math.max(0, Math.floor(x0 / TILE));
    const b = Math.min(nx - 1, Math.floor(x1 / TILE));
    const d = Math.min(ny - 1, Math.floor(y1 / TILE));

    for (let j = Math.max(0, Math.floor(y0 / TILE)); j <= d; j++)
      for (let i = a; i <= b; i++) on[j * nx + i] = 1;
  };

  return {
    size(w, h) {
      nx = Math.ceil(w / TILE);
      ny = Math.ceil(h / TILE);
      on = new Uint8Array(nx * ny).fill(1);
    },

    all() {
      on.fill(1);
    },
    mark,
    ring(x, y, from, to) {
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++)
          if (
            dist(i, j, x, y) <= to &&
            Math.hypot(
              Math.max(Math.abs(i * TILE - x), Math.abs(i * TILE + TILE - x)),
              Math.max(Math.abs(j * TILE - y), Math.abs(j * TILE + TILE - y)),
            ) >= from
          )
            on[j * nx + i] = 1;
    },

    glow(x, y, near, reach) {
      turn++;

      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const d = dist(i, j, x, y);
          if (d < near || (d < reach && (i + j * 2 + turn) % 5 === 0)) on[j * nx + i] = 1;
        }
    },

    draw(dpr, grade, set) {
      const runs = new Map<number, number[]>();

      for (let j = 0; j < ny; j++)
        for (let i = 0, was = -1; i < nx; i++) {
          if (!on[j * nx + i]) {
            was = -1;
            continue;
          }

          const level = grade(i * TILE, j * TILE, i * TILE + TILE, j * TILE + TILE);
          const values = runs.get(level) ?? [];
          if (!runs.has(level)) runs.set(level, values);
          if (level === was) values[values.length - 1] = i + 1;
          else values.push(j, i, i + 1);

          was = level;
        }

      on.fill(0);
      if (!runs.size) return;
      const height = canvas.height;
      const at = (count: number) => Math.round(count * TILE * dpr);
      gl.enable(gl.SCISSOR_TEST);

      for (const [level, values] of runs) {
        set(level);

        for (let index = 0; index < values.length; index += 3) {
          const x = at(values[index + 1]);
          const y = at(values[index]);
          const y1 = at(values[index] + 1);
          gl.scissor(x, height - y1, at(values[index + 2]) - x, y1 - y);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      }

      gl.disable(gl.SCISSOR_TEST);
    },
  };
}
