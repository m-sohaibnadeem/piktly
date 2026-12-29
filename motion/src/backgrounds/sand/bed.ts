import { ALL_V, context, program, sheet, smooth, type Box, type Program } from '../../foundation/matter';
import { createPace } from '../../foundation/pace';
import { rgb, type Look, type Scene } from '../../foundation/scene';
import { build, whenBuilt } from '../../foundation/shader';
import { createTiles } from '../../foundation/tiles';
import { around, even, far, islands, length, type Loop, type P } from './rings';
import { GRAIN_F, LAMP, LIGHT_F, STROKE_F, STROKE_V, TOOTH } from './shaders';

export type Stone = {
  /** From 0 to 1. */
  x: number;
  y: number;
  /** In pixels, from side to side. */
  size?: number;
  /** How it is turned, in degrees. */
  turn?: number;
};

export type SandOptions = {
  stones: Stone[];
  /** How many times the rake goes around the words. */
  laps: number;
  /** Where the light comes from, from 0 in the morning to 1 in the evening. */
  day: number;
  one: boolean;
  keep: boolean;
  fade: number;
};

export type SandScene = Scene<SandOptions> & {
  /** What must stay smooth, on the page. */
  words: (() => Box[]) | null;
  start: (() => { x: number; y: number } | null) | null;
  left: (() => void) | null;
  /** The canvas stands further down now. */
  place: (top: number, all: number) => void;
  read: () => void;
  drop: (x: number, y: number, size?: number) => void;
  smoothOut: () => void;
};

type Rock = {
  x: number;
  y: number;
  a: number;
  b: number;
  turn: number;
  high: number;
  kind: number;
  fall: number;
  v: number;
  laps: number;
  mine: boolean;
  asked: boolean;
};

type Job = { pts: P[]; mine?: boolean; done?: () => void };
const TEETH = 5;
const WIDTH = TEETH * TOOTH;
const HALF = WIDTH / 2;
const PAD = 20;
const HAND = (3 * TOOTH) / 2;
const FLOATS = 8;

export function createSand(
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: SandOptions,
): SandScene | null {
  const gl = context(canvas);
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  gl.getExtension('OES_texture_float_linear');
  let strokeP: Program;
  let lightP: Program;
  let grainP: Program;
  let grain: ReturnType<typeof sheet>;
  let vao: WebGLVertexArrayObject;
  let data: WebGLBuffer;
  let tex: WebGLTexture;
  let frame0: WebGLFramebuffer;
  let tw = 0;
  let th = 0;
  const tiles = createTiles(gl, canvas);
  const pace = createPace(canvas);
  let built: WebGLProgram[] = [];

  const start = () => {
    built = [
      build(gl, STROKE_V, STROKE_F, ['aLine', 'aMore']),
      build(gl, ALL_V, LIGHT_F),
      build(gl, ALL_V, GRAIN_F),
    ];
  };

  const setup = () => {
    const [otherProgram, nextProgram, thisProgram] = built.map((q) => program(gl, q));
    if (!otherProgram || !nextProgram || !thisProgram) return false;
    strokeP = otherProgram;
    lightP = nextProgram;
    grainP = thisProgram;
    grain = sheet(gl, gl.RGBA8, gl.NEAREST);
    all = ready = true;
    vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    data = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, data);

    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }

    gl.bindVertexArray(null);
    tex = gl.createTexture()!;
    frame0 = gl.createFramebuffer()!;
    tw = 0;
    return true;
  };

  let opt = options;
  let w = 0;
  let h = 0;
  let top = 0;
  let foot = 0;
  let raf = 0;
  let calm = false;
  let on = false;
  let dead = false;
  let begun = false;
  let dpr = 1;
  let ready = false;
  let all = true;
  let sand = [0.9, 0.88, 0.83];
  let glow = [0.93, 0.35, 0.2];
  let night = 0;
  let first = true;
  let day = options.day;
  let sunk = 0;
  let boxes: Box[] = [];
  let loops: Loop[] = [];
  let smoothed: P[][] = [];
  let done = new Set<string>();
  let rocks: Rock[] = [];
  const front = { x: 0, y: 0, r: -1 };
  let base: number[] = [];
  let extra: number[] = [];
  let hands: P[][] = [];
  let fresh = 0;
  let whole = true;
  const was = { x: 0, y: 0, z: 0, on: false, lamp: false, sunk: 0, day: 0, front: 0, falls: false };

  /** The one that rakes. */
  const man = {
    on: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    down: false,
    job: null as Job | null,
    at: 0,
    speed: 0,
    hop: null as { x: number; y: number; X: number; Y: number; t: number; long: number; high: number } | null,
    prev: null as P | null,
    fall: null as { v: number } | null,
  };

  let jobs: Job[] = [];
  const hand = { on: false, x: 0, y: 0, still: 0, laid: null as P[] | null, dir: [1, 0] as P };
  let idle = 0;
  const id = (loop: Loop) => `${loop.of}/${loop.lap}`;
  const outer = () => PAD + WIDTH * opt.laps;

  const toRock = (rock: Rock, x: number, y: number) => {
    const c = Math.cos(rock.turn);
    const s = Math.sin(rock.turn);
    const dx = x - rock.x;
    const dy = y - rock.y;
    const u = dx * c + dy * s;
    const v = dy * c - dx * s;
    const distance = Math.hypot(u, v) || 1;
    const e = (rock.a * rock.b) / Math.hypot((rock.b * u) / distance, (rock.a * v) / distance);
    return distance - e;
  };

  const free = (x: number, y: number, m = 0) =>
    far(boxes, x, y) > PAD - 6 + m && rocks.every((rock) => toRock(rock, x, y) > 5 + m);

  const piece = (out: number[], points: P[], hw: number, tip = true) => {
    for (let i = 1; i < points.length; i++) {
      const previousPoint = points[i - 1];
      const item = points[i];
      const entry = points[i - 2];

      out.push(
        previousPoint[0],
        previousPoint[1],
        item[0],
        item[1],
        entry ? previousPoint[0] - entry[0] : 0,
        entry ? previousPoint[1] - entry[1] : 0,
        hw,
        i === 1 ? 1 : tip && i === points.length - 1 ? 2 : 0,
      );
    }
  };

  const closed = (out: number[], points: P[], hw: number, kind = 0) => {
    const n = points.length - 1;

    for (let i = 0; i < n; i++) {
      const item = points[i];
      const nextPoint = points[i + 1];
      const previousPoint = points[(i + n - 1) % n];

      out.push(
        item[0],
        item[1],
        nextPoint[0],
        nextPoint[1],
        item[0] - previousPoint[0],
        item[1] - previousPoint[1],
        hw,
        kind,
      );
    }
  };

  /** A line from side to side is never quite straight. */
  const row = (k: number, x: number) =>
    k * WIDTH + HALF + Math.sin(x * 0.0041 + k * 1.9) * 1.1 + Math.sin(x * 0.0113 + k * 4.1) * 0.5;

  const line = (k: number, x0: number, x1: number): P[] => {
    const n = Math.max(1, Math.ceil((x1 - x0) / 48));

    return Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      return [x, row(k, x)];
    });
  };

  const ringsOf = (rock: Rock): P[][] =>
    Array.from({ length: rock.laps }, (_, lap) => {
      const e = 7 + HALF + lap * WIDTH;
      const count = Math.round((rock.a + rock.b + 2 * e) * 0.45);
      const c = Math.cos(rock.turn);
      const s = Math.sin(rock.turn);

      return Array.from({ length: count + 1 }, (value, i) => {
        const t = ((i % count) / count) * Math.PI * 2 - Math.PI / 2;
        const nx = rock.b * Math.cos(t);
        const ny = rock.a * Math.sin(t);
        const distance = Math.hypot(nx, ny);
        const u = rock.a * Math.cos(t) + (nx / distance) * e;
        const v = rock.b * Math.sin(t) + (ny / distance) * e;
        return [rock.x + u * c - v * s, rock.y + u * s + v * c] as P;
      });
    });

  /**
   * Everything that lies there now, as strokes: the lines, the smooth places, and the rings that have been
   * raked.
   */
  const gather = () => {
    base = [];
    const from = Math.floor(top / WIDTH) - 1;
    const to = Math.ceil((top + h) / WIDTH);
    for (let k = from; k <= to; k++) piece(base, line(k, -30, w + 30), HALF, false);
    const near = (y: number, H: number) => y + H > top - 200 && y < top + h + 200;

    for (const box of boxes)
      if (near(box.y, box.h))
        base.push(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2, 0, 0, PAD, 3);

    for (const points of smoothed) if (points.some((item) => near(item[1], 0))) closed(base, points, 14, 4);

    for (const loop of loops)
      if (done.has(id(loop)) && loop.pts.some((item) => near(item[1], 0))) closed(base, loop.pts, HALF);

    for (const rock of rocks)
      if (rock.asked && !rock.fall)
        for (const points of ringsOf(rock).slice(0, rock.laps))
          if (
            !jobs.some((job) => job.pts.length && same(job.pts, points)) &&
            !(man.job && same(man.job.pts, points))
          )
            closed(base, points, HALF);

    whole = true;
  };

  const same = (a: P[], b: P[]) =>
    Math.abs(a[0][0] - b[0][0]) + Math.abs(a[0][1] - b[0][1]) < 0.6 && Math.abs(a.length - b.length) < 3;

  const target = () => {
    const k = Math.max(1, Math.min(1.5, dpr));
    const a = Math.max(2, Math.round(w * k));
    const b = Math.max(2, Math.round(h * k));
    if (a === tw && b === th) return;
    tw = a;
    th = b;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, a, b, 0, gl.RED, gl.HALF_FLOAT, null);

    for (const [n, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, n, v);

    gl.bindFramebuffer(gl.FRAMEBUFFER, frame0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    whole = true;
  };

  const lay = (list: number[], from = 0) => {
    const n = list.length / FLOATS - from;
    if (n <= 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(from ? list.slice(from * FLOATS) : list), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  };

  const paint = () => {
    if (!ready || !begun || !w || !h || gl.isContextLost()) return;
    const f = pace.fit(w, h);

    if (f !== dpr) {
      dpr = f;
      all = true;
    }

    target();
    const rising = front.r >= 0;
    const seen = man.on && opt.one;
    if (whole || was.day !== day || was.sunk !== sunk) all = true;
    /* What is different since the last time. Shadows are longer than what throws them. */
    if (all) tiles.size(w, h);
    else {
      if (rising) tiles.ring(front.x, front.y - top, was.front - 140, front.r + 50);

      for (let i = fresh * FLOATS; i < extra.length; i += FLOATS) {
        const m = extra[i + 6] + 16;

        tiles.mark(
          Math.min(extra[i], extra[i + 2]) - m,
          Math.min(extra[i + 1], extra[i + 3]) - m - top,
          Math.max(extra[i], extra[i + 2]) + m,
          Math.max(extra[i + 1], extra[i + 3]) + m - top,
        );
      }

      const falls = rocks.some((rock) => rock.fall > 0);

      if (falls || was.falls)
        for (const rock of rocks)
          if (rock.fall > 0 || rock.v > 0) {
            const m = big(rock) + 90;
            tiles.mark(rock.x - m, rock.y - top - m, rock.x + m, rock.y - top + m);
            if (!rock.fall) rock.v = 0;
          }

      was.falls = falls;
      const moved = seen !== was.on || man.x !== was.x || man.y !== was.y || man.z !== was.z;

      if (moved || was.lamp) {
        for (const q of [was, man])
          if (q.on)
            tiles.mark(
              q.x - 54 - q.z * 2.8,
              q.y - 54 - q.z * 2.8 - top,
              q.x + 54 + q.z * 2.8,
              q.y + 54 + q.z * 2.8 - top,
            );

        if (night) {
          if (moved) tiles.glow(man.x, man.y - top, 200, LAMP);
          else tiles.mark(man.x - LAMP, man.y - LAMP - top, man.x + LAMP, man.y + LAMP - top);
        }

        was.lamp = moved;
      }
    }

    Object.assign(was, { x: man.x, y: man.y, z: man.z, on: seen, sunk, day, front: front.r });
    gl.bindVertexArray(vao);

    if (whole || rising || extra.length / FLOATS > fresh) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame0);
      gl.viewport(0, 0, tw, th);
      strokeP.use();
      gl.uniform4f(strokeP.at('uView'), 0, top, w, h);
      gl.uniform4f(strokeP.at('uFront'), front.x, front.y, rising ? front.r : -1, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      if (whole || rising) {
        gl.clearColor(0.42, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        lay(base);
        gl.uniform4f(strokeP.at('uFront'), 0, 0, -1, 0);
        lay(extra);
      } else lay(extra, fresh);

      fresh = extra.length / FLOATS;
      whole = false;
      gl.disable(gl.BLEND);
    }

    gl.bindVertexArray(null);

    if (all) {
      grain.size(canvas.width, canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, grain.frame);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const key = [top, canvas.width, canvas.height, night, h].join();

      if (key !== grained) {
        grained = key;
        grainP.use();
        gl.uniform4f(grainP.at('uView'), 0, top, w, h);
        gl.uniform1f(grainP.at('uGrain'), Math.min(dpr, 1.6));
        gl.uniform1f(grainP.at('uNight'), night);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      all = false;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    lightP.use();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, grain.tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const run = lightP.at;
    gl.uniform1i(run('uSkin'), 1);
    gl.uniform4f(run('uView'), 0, top, w, h);
    gl.uniform2f(run('uGrain'), Math.min(dpr, 1.6), 0);
    gl.uniform1f(run('uNight'), night);
    gl.uniform1f(run('uFade'), 1 - Math.max(0.001, opt.fade));
    gl.uniform1f(run('uFoot'), foot || h);
    gl.uniform3fv(run('uSand'), sand);
    gl.uniform3fv(run('uGlow'), glow);
    const d = Math.min(1, day + sunk * 0.35);
    const a = -Math.PI * (0.86 - d * 0.72);

    gl.uniform3f(
      run('uSun'),
      Math.cos(a),
      Math.sin(a) * 0.9,
      0.36 + 0.34 * Math.sin(Math.PI * Math.min(1, 0.12 + d * 0.76)),
    );

    gl.uniform4f(run('uPoint'), man.x, man.y, man.z, seen ? 5.5 : 0);
    gl.uniform1f(run('uLamp'), night * (seen ? 1 : 0));
    const list = rocks.filter((rock) => rock.y + 400 > top && rock.y - 400 < top + h).slice(0, 14);
    gl.uniform1i(run('uStones'), list.length);

    if (list.length) {
      gl.uniform4fv(
        run('uStone'),
        list.flatMap((rock) => [rock.x, rock.y, rock.a, rock.b]),
      );

      gl.uniform4fv(
        run('uKind'),
        list.flatMap((rock) => [rock.turn, rock.high, rock.kind, rock.fall]),
      );
    }

    const from = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) =>
      Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(y0 - y, y - y1, 0));

    tiles.draw(
      dpr,
      (x0, y0, x1, y1) =>
        (list.some((rock) => from(rock.x, rock.y - top, x0, y0, x1, y1) < big(rock)) ? 1 : 0) +
        (night && seen && from(man.x, man.y - top, x0, y0, x1, y1) < LAMP ? 2 : 0),
      (g) => gl.uniform1i(run('uMuch'), g),
    );
  };

  let grained = '';

  /** How far from its middle a stone and its shadow can be. */
  const big = (rock: Rock) => Math.max(rock.a, rock.b) * 1.1 + (rock.high + rock.fall) / 0.36 + 20;

  const set = () => {
    const small = Math.min(1, Math.max(0.6, w / 1100));
    const mine = rocks.filter((rock) => rock.mine);
    rocks = [];

    opt.stones.forEach((stone, i) => {
      const a = ((stone.size ?? 90) / 2) * small;
      const rock = make(stone.x * w, stone.y * (foot || h), a, i, stone.turn);
      if (rock) rocks.push(rock);
    });

    for (const rock of mine) if (rock.x < w) rocks.push(rock);
  };

  const make = (x: number, y: number, a: number, kind: number, turn?: number): Rock | null => {
    const b = a * (0.62 + 0.2 * ((kind * 0.37) % 1));

    const rock: Rock = {
      x,
      y,
      a,
      b,
      turn: ((turn ?? ((kind * 47) % 70) - 30) * Math.PI) / 180,
      high: b * 0.72,
      kind: kind + 0.31,
      fall: 0,
      v: 0,
      laps: 2,
      mine: false,
      asked: true,
    };

    const room = far(boxes, x, y) - PAD - a;
    rock.laps = Math.max(0, Math.min(2, Math.floor((room - 4) / WIDTH)));
    return room < WIDTH * 0.7 ? null : rock;
  };

  const measure = () => {
    if (!w) return;
    const now = api.words?.() ?? [];
    const was = JSON.stringify(boxes.map((box) => [box.x, box.y, box.w, box.h].map(Math.round)));

    if (
      was === JSON.stringify(now.map((box) => [box.x, box.y, box.w, box.h].map(Math.round))) &&
      rocks.length + opt.stones.length === rocks.length * 2
    )
      return;

    boxes = now;
    loops = [];
    smoothed = [];

    islands(boxes, outer() * 1.3)
      .sort((a, b) => a[0].y - b[0].y)
      .forEach((list, of) => {
        smoothed.push(...around(list, PAD - 12));

        for (let lap = 0; lap < opt.laps; lap++)
          for (const pts of around(list, PAD + HALF + lap * WIDTH))
            loops.push({ pts, long: length(pts), of, lap });
      });

    set();
  };

  /** Down to here it has been looked at, so it is raked. */
  const visit = () => {
    if (!begun) return;

    for (const loop of loops) {
      if (done.has(id(loop))) continue;
      const values = loop.pts.map((item) => item[1]);
      const a = Math.min(...values);
      const b = Math.max(...values);
      const eye = api_view();

      if (calm || eye[0] > b) {
        jobs = jobs.filter((job) => job.pts !== loop.pts);

        if (man.job?.pts === loop.pts) {
          man.job = null;
          man.down = false;
          man.prev = null;
        }

        done.add(id(loop));
        whole = true;
        gather();
      } else if (
        a < eye[1] - Math.min(160, (b - a) * 0.4) &&
        !jobs.some((job) => job.pts === loop.pts) &&
        man.job?.pts !== loop.pts
      )
        jobs.push({ pts: loop.pts, done: () => done.add(id(loop)) });
    }
  };

  let view: [number, number] = [0, 0];
  const api_view = () => view;

  /** The lines that a hand has gone through, once more. */
  const mend = () => {
    const rows = new Map<number, [number, number][]>();
    const m = HALF + HAND;

    for (const points of hands)
      for (const [x, y] of points)
        for (let k = Math.floor((y - m) / WIDTH); k <= Math.ceil((y + m) / WIDTH); k++) {
          if (Math.abs(row(k, x) - y) > m) continue;
          const list = rows.get(k) ?? [];
          if (!rows.has(k)) rows.set(k, list);
          list.push([x - m, x + m]);
        }

    const out: Job[] = [];
    let back = false;

    for (const k of [...rows.keys()].sort((a, b) => a - b)) {
      const points = rows.get(k)!.sort((a, b) => a[0] - b[0]);
      const one: [number, number][] = [];

      for (const point of points) {
        const lastPoint = one[one.length - 1];

        if (lastPoint && point[0] < lastPoint[1] + 170) lastPoint[1] = Math.max(lastPoint[1], point[1]);
        else one.push([...point]);
      }

      const parts: P[][] = [];

      for (const [a, b] of one) {
        let run: P[] = [];

        for (let x = a; x <= b + 7; x += 8) {
          const y = row(k, x);

          if (
            far(boxes, x, y) > outer() - 6 &&
            rocks.every((rock) => toRock(rock, x, y) > 7 + rock.laps * WIDTH - 8)
          )
            run.push([x, y]);
          else {
            if (run.length > 1) parts.push(run);
            run = [];
          }
        }

        if (run.length > 1) parts.push(run);
      }

      if (back) {
        parts.reverse();
        parts.forEach((part) => part.reverse());
      }

      back = !back;
      for (const part of parts) out.push({ pts: part });
    }

    const all = [
      ...loops.filter((loop) => done.has(id(loop))).map((loop) => loop.pts),
      ...rocks.flatMap(ringsOf),
    ];

    for (const points of all) {
      const hit = points.map(([x, y]) =>
        hands.some((list) =>
          list.some(
            (item) =>
              Math.abs(item[0] - x) < m + 4 &&
              Math.abs(item[1] - y) < m + 4 &&
              Math.hypot(item[0] - x, item[1] - y) < m + 4,
          ),
        ),
      );

      if (!hit.some(Boolean)) continue;
      const n = points.length - 1;

      const wide = hit.map((_, i) => {
        for (let d = -5; d <= 5; d++) if (hit[(i + d + n) % n]) return true;
        return false;
      });

      if (wide.every(Boolean)) {
        out.push({ pts: points });
        continue;
      }

      const index = wide.findIndex((next, i) => !next && wide[(i + 1) % n]);
      let run: P[] = [];

      for (let i = 1; i <= n; i++) {
        const j = (index + i) % n;

        if (wide[j]) run.push(points[j]);
        else {
          if (run.length > 1) out.push({ pts: run });
          run = [];
        }
      }

      if (run.length > 1) out.push({ pts: run });
    }

    const long = out.reduce((sum, job) => sum + length(job.pts), 0);
    man.speed = Math.max(1500, long / 4.2);
    jobs = out;

    if (out.length)
      out[out.length - 1].done = () => {
        hands = [];
        extra = [];
        fresh = 0;
        gather();
      };
  };

  const hop = (x: number, y: number) => {
    const distance = Math.hypot(x - man.x, y - man.y);

    man.hop = {
      x: man.x,
      y: man.y,
      X: x,
      Y: y,
      t: 0,
      long: Math.min(0.55, 0.16 + distance / 2600),
      high: Math.min(70, 10 + distance * 0.14),
    };

    man.down = false;
  };

  const lift = () => {
    if (!man.job) {
      man.down = false;
      man.prev = null;
    }

    if (hand.laid) {
      if (hand.laid.length > 1) hands.push(hand.laid);
      hand.laid = null;
    }
  };

  const step = (dt: number) => {
    let busy = false;

    if (front.r >= 0) {
      const all =
        Math.hypot(Math.max(front.x, w - front.x), Math.max(front.y - top, top + h - front.y)) + 160;

      front.r += (420 + front.r * 2.6) * dt;
      busy = true;

      if (front.r > all) {
        front.r = -1;
        whole = true;
      }
    }

    for (const rock of rocks)
      if (rock.fall > 0) {
        rock.v += 2600 * dt;
        rock.fall = Math.max(0, rock.fall - rock.v * dt);
        busy = true;

        if (!rock.fall) {
          rock.asked = true;
          const rings = ringsOf(rock);
          gather();
          jobs.unshift(...rings.map((pts) => ({ pts, mine: true })));
          base = base.slice();
          gather();
        }
      }

    if (Math.abs(opt.day - day) > 0.0005) {
      day += (opt.day - day) * Math.min(1, dt * 3.4);
      busy = true;
    }

    if (man.fall) {
      man.fall.v += 2400 * dt;
      man.z -= man.fall.v * dt;
      busy = true;

      if (man.z <= 0) {
        man.z = 0;
        man.fall = null;

        if (front.r < 0 && first) {
          first = false;
          front.x = man.x;
          front.y = man.y;
          front.r = 0;
          gather();
        }
      }

      return true;
    }

    if (hand.on && !man.job?.mine) {
      hand.still += dt;

      if (man.job && !man.job.mine) {
        if (man.job.done && !hands.length) {
          jobs.unshift(man.job);
        }

        man.job = null;
        if (hands.length) jobs = jobs.filter((job) => loops.some((loop) => loop.pts === job.pts));
        lift();
        man.hop = null;
      }

      const dx = hand.x - man.x;
      const dy = hand.y - man.y;
      const distance = Math.hypot(dx, dy);
      const over = !free(hand.x, hand.y, HAND * 0.4);
      if (distance > 0.4 || Math.hypot(man.vx, man.vy) > 4) busy = true;
      man.vx += (dx * 260 - man.vx * 31) * dt;
      man.vy += (dy * 260 - man.vy * 31) * dt;
      man.x += man.vx * dt;
      man.y += man.vy * dt;

      const ok =
        opt.keep &&
        !over &&
        hand.still < 0.5 &&
        distance < 260 &&
        free(man.x, man.y, HAND * 0.5) &&
        front.r < 0;

      man.z += ((ok ? 0 : 16) - man.z) * Math.min(1, dt * 16);
      if (Math.abs((ok ? 0 : 16) - man.z) > 0.2) busy = true;
      if (ok && man.z < 5) {
        const item = hand.laid?.[hand.laid.length - 1];

        if (!hand.laid) hand.laid = [[man.x, man.y]];
        else if (Math.hypot(man.x - item![0], man.y - item![1]) > 5) {
          hand.laid.push([man.x, man.y]);
          const count = hand.laid.length;
          const entry = hand.laid[count - 2];
          const record = hand.laid[count - 3];

          extra.push(
            entry[0],
            entry[1],
            man.x,
            man.y,
            record ? entry[0] - record[0] : 0,
            record ? entry[1] - record[1] : 0,
            HAND,
            record ? 0 : 1,
          );
        }
      } else if (hand.laid) lift();

      if (hand.still > 1.4) hand.on = false;
      else busy = true;

      idle = 0;
      return busy;
    }

    if (man.hop) {
      const point = man.hop;
      point.t += dt / point.long;
      const k = Math.min(1, point.t);
      const e = k * k * (3 - 2 * k);
      man.x = point.x + (point.X - point.x) * e;
      man.y = point.y + (point.Y - point.y) * e;
      man.z = Math.sin(Math.PI * k) * point.high;

      if (k >= 1) {
        man.z = 0;
        man.hop = null;
        man.vx = man.vy = 0;
      }

      return true;
    }

    if (man.job) {
      const job = man.job;
      const count = job.pts.length;
      const long = length(job.pts);

      man.at = Math.min(
        long,
        man.at +
          man.speed *
            dt *
            Math.max(0.16, Math.min(1, smooth(0, 90, man.at + 12) * smooth(0, 120, long - man.at + 14))),
      );

      let l = 0;

      for (let i = 1; i < count; i++) {
        const item = job.pts[i - 1];
        const entry = job.pts[i];
        const distance = Math.hypot(entry[0] - item[0], entry[1] - item[1]);

        if (l + distance >= man.at || i === count - 1) {
          const k = Math.min(1, (man.at - l) / (distance || 1));
          man.x = item[0] + (entry[0] - item[0]) * k;
          man.y = item[1] + (entry[1] - item[1]) * k;
          break;
        }

        l += distance;
      }

      const point = (man.prev ??= [man.x, man.y]);

      if (Math.hypot(man.x - point[0], man.y - point[1]) > 6 || man.at >= long) {
        const values = extra;
        const amount = values.length;
        const again = man.down;
        const px = again ? point[0] - values[amount - 8] : point[0] - job.pts[0][0];
        const py = again ? point[1] - values[amount - 7] : point[1] - job.pts[0][1];
        values.push(point[0], point[1], man.x, man.y, px, py, HALF, again ? 0 : 1);
        man.prev = [man.x, man.y];
        man.down = true;
      }

      if (man.at >= long) {
        man.job = null;
        man.down = false;
        man.prev = null;
        job.done?.();

        if (!jobs.length && !hands.length) {
          extra = [];
          fresh = 0;
          gather();
        } else if (job.mine) gather();
      }

      return true;
    }

    if (jobs.length && front.r < 0 && man.on) {
      const job = jobs.shift()!;
      man.job = job;
      man.at = 0;
      man.prev = job.pts[0];
      man.down = false;
      if (!hands.length || job.mine) man.speed = Math.max(1500, length(job.pts) / 1.5);
      if (Math.hypot(job.pts[0][0] - man.x, job.pts[0][1] - man.y) > 14) hop(...job.pts[0]);
      return true;
    }

    if (hands.length && man.on) {
      idle += dt;

      if (idle > 1.1) {
        idle = 0;
        mend();
      }

      return true;
    }

    return busy;
  };

  const go = () => {
    if (!raf && ready && on && !dead && begun && !calm) {
      pace.rest();
      raf = requestAnimationFrame(frame);
    }
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead || !on) return;
    const real = pace.beat(ms);
    let busy = !real;
    for (let dt = Math.min(0.05, real); dt > 1e-6; dt -= 0.008) busy = step(Math.min(0.008, dt)) || busy;
    if (real) paint();
    if (busy || was.lamp) raf = requestAnimationFrame(frame);
    else pace.rest();
  };

  const anew = () => {
    all = true;
    paint();
  };

  start();

  const stop = whenBuilt(gl, built, () => {
    if (!setup()) {
      canvas.parentElement?.setAttribute('data-plain', '');
      return;
    }

    whole = true;
    anew();
    go();
  });

  const lost = (event: Event) => {
    event.preventDefault();
    stop();
    cancelAnimationFrame(raf);
    raf = 0;
    ready = false;
  };

  const again = () => {
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    start();
    grained = '';

    if (setup()) {
      whole = true;
      anew();
      go();
    }
  };

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', again);

  const api: SandScene = {
    words: null,
    start: null,
    left: null,
    size(a, b) {
      if (!a || !b) return;
      const wide = a !== w;
      w = a;
      h = b;
      all = true;

      if (wide) {
        done = new Set([...done]);
        boxes = [];
        hands = [];
        extra = [];
        fresh = 0;
        jobs = [];
        man.job = null;
        man.hop = null;
        man.z = 0;
      }

      measure();
      gather();

      if (begun) {
        visit();
        paint();
        go();
      }
    },

    colours() {
      const otherLook = look();
      sand = rgb(otherLook.ink);
      glow = rgb(otherLook.glow);
      night = sand[0] + sand[1] + sand[2] < 1.5 ? 1 : 0;
      anew();
    },

    options(sandOptions) {
      const more =
        JSON.stringify([sandOptions.stones, sandOptions.laps]) !== JSON.stringify([opt.stones, opt.laps]);

      opt = sandOptions;

      if (more) {
        boxes = [];
        measure();
        gather();
        visit();
      }

      if (calm) day = sandOptions.day;
      if (begun) {
        anew();
        go();
      }
    },

    calm(next) {
      calm = next;

      if (next && begun) {
        cancelAnimationFrame(raf);
        raf = 0;
        front.r = -1;
        jobs = [];
        man.job = null;
        hands = [];
        extra = [];
        day = opt.day;
        visit();
        gather();
        paint();
      } else go();
    },

    awake(next) {
      on = next;

      if (next) go();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    begin() {
      begun = true;
      measure();
      const point = api.start?.() ?? null;
      man.on = true;

      if (calm) {
        first = false;
        visit();
        gather();
        const lastLoop = loops[loops.length - 1];

        if (lastLoop) [man.x, man.y] = lastLoop.pts[0];
        else [man.x, man.y] = [w * 0.5, h * 0.5];

        api.left?.();
        paint();
        return;
      }

      api.left?.();
      man.x = point?.x ?? w * 0.5;
      const under = point ? point.y : h * 0.3;
      let y = under + 24;
      for (let i = 0; i < 80 && !free(man.x, y, 12); i++) y += 12;
      man.y = y;
      man.z = Math.max(30, (y - under) / 0.55);
      man.fall = { v: 0 };
      base = [];
      whole = true;
      setTimeout(visit, 0);
      paint();
      go();
    },

    place(t, all) {
      top = t;

      if (Math.abs(all - foot) > 1) {
        foot = all;
        set();
      }

      gather();
      if (begun) anew();
    },

    read() {
      measure();
      gather();

      if (begun) {
        visit();
        paint();
        go();
      }
    },

    /* In small steps: nobody sees the sun move by less. */
    sink(count) {
      if (Math.abs(count - sunk) < 0.012 && count > 0 && count < 1) return;
      sunk = count;

      if (begun && on && !raf && ready)
        raf = requestAnimationFrame(
          calm
            ? () => {
                raf = 0;
                paint();
              }
            : frame,
        );
    },

    far(next) {
      if (next) {
        cancelAnimationFrame(raf);
        raf = 0;
        pace.drop();
      } else anew();
    },

    move(x, y) {
      y += top;
      if (calm || !opt.keep) return;
      if (Math.hypot(x - hand.x, y - hand.y) < 1.5) return;
      hand.x = x;
      hand.y = y;
      hand.still = 0;
      if (!man.on || man.fall || first) return;
      hand.on = true;
      go();
    },

    leave() {
      hand.on = false;
      lift();
      go();
    },

    press(x, y) {
      if (free(x, y + top, 0)) api.drop(x, y + top);
    },

    drop(x, y, size = 58) {
      if (!begun) return;
      const mine = rocks.filter((rock) => rock.mine);
      if (mine.length > 5) rocks.splice(rocks.indexOf(mine[0]), 1);
      const near = Math.min(far(boxes, x, y) - PAD, ...rocks.map((rock) => toRock(rock, x, y) - 8));
      const a = Math.min(size / 2, near - 4);
      if (a < 10) return;

      const otherRock: Rock = {
        x,
        y,
        a,
        b: a * (0.64 + 0.2 * Math.random()),
        turn: (Math.random() - 0.5) * 2,
        high: a * 0.55,
        kind: Math.random() * 20,
        fall: calm ? 0 : 230,
        v: 0,
        laps: 0,
        mine: true,
        asked: calm,
      };

      otherRock.laps = Math.max(0, Math.min(1, Math.floor((near - a) / (WIDTH * 0.8))));
      rocks.push(otherRock);
      gather();
      hand.on = false;
      lift();

      if (calm) paint();
      else go();
    },

    smoothOut() {
      rocks = rocks.filter((rock) => !rock.mine);
      gather();
      go();
      paint();
    },

    end() {
      dead = true;
      stop();
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', again);
    },
  };

  /** What of it can be seen, on the page. */
  Object.assign(api, {
    see: (a: number, b: number) => {
      view = [a, b];
      visit();
      if (jobs.length) go();
    },
  });

  void even;
  return api;
}
