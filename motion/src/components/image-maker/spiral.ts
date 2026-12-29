/**
 * One line, wound out of one point until it fills the frame. While nothing is known it only winds and
 * unwinds at the middle. With progress it reaches as far as the work is done.
 */
import { feel } from '../../foundation/springs';

export type Sheet = {
  img: HTMLImageElement;
  full: HTMLCanvasElement;
  paint?: CanvasPattern;
  /** How wide the line is, in a small grid. Null if the browser may not look at the picture. */
  tone: { w: number; h: number; v: Float32Array } | null;
};

type Pass = {
  kind: 'line' | 'ink' | 'colour' | 'wipe';
  sheet?: Sheet;
  head: number;
  from: number;
  to: number;
  begun: number;
  time: number;
  wait: number;
  follow?: boolean;
  then?: () => void;
};

const swell = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export function createSpiral(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let k = 1;
  let gap = 8;
  let long = 1;
  let turn = 0;
  let passes: Pass[] = [];
  let raf = 0;
  let last = 0;
  let waiting = 0;
  let reach = 0;
  let pen = '#2b50c8';
  let ink = '#141815';
  let dark = false;
  let dead = false;
  let calls: (() => void)[] = [];
  let snake = 0;

  const at = (s: number): [number, number] => {
    const b = gap / (2 * Math.PI);
    const distance = Math.sqrt((2 * Math.max(0, s)) / b);
    const r = b * distance;
    return [w / 2 + r * Math.cos(distance + turn), h / 2 + r * Math.sin(distance + turn)];
  };

  const path = (from: number, to: number) => {
    context.beginPath();
    const point = at(from);
    context.moveTo(point[0], point[1]);

    for (let s = from; s < to;) {
      const distance = Math.sqrt((s * gap) / Math.PI);
      s = Math.min(to, s + Math.max(0.8, Math.min(7, distance * 0.14)));
      const spot = at(s);
      context.lineTo(spot[0], spot[1]);
    }
  };

  const wide = (sheet: Sheet | undefined, x: number, y: number) => {
    const size = sheet?.tone;
    if (!size) return 0.42;
    const i = Math.max(0, Math.min(size.w - 1, Math.floor((x / w) * size.w)));
    const j = Math.max(0, Math.min(size.h - 1, Math.floor((y / h) * size.h)));
    return size.v[j * size.w + i];
  };

  const wipe = (from: number, to: number, spare = 0.8) => {
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'butt';
    context.lineWidth = gap + spare;
    context.strokeStyle = '#000';
    path(from, to);
    context.stroke();
    context.globalCompositeOperation = 'source-over';
  };

  /**
   * Draws one stretch of the line. Everything before it stays as it is, so a frame costs little however long
   * the line is.
   */
  const lay = (otherPass: Pass, from: number, to: number) => {
    if (to <= from) return;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    if (otherPass.kind === 'line') {
      context.lineWidth = 1.5;
      context.strokeStyle = pen;
      path(Math.max(0, from - 1), to);
      context.stroke();
      return;
    }

    if (otherPass.kind === 'wipe') {
      wipe(Math.max(0, from - 3), to, 3);
      return;
    }

    if (otherPass.kind === 'colour') {
      const element = otherPass.sheet!.full;
      let pat = otherPass.sheet!.paint;

      if (!pat) {
        pat = otherPass.sheet!.paint = context.createPattern(element, 'no-repeat')!;
        pat.setTransform(new DOMMatrix([w / element.width, 0, 0, h / element.height, 0, 0]));
      }

      context.lineCap = 'butt';
      context.lineWidth = gap + 1.8;
      context.strokeStyle = pat;
      path(Math.max(0, from - 2), to);
      context.stroke();
      return;
    }

    wipe(Math.max(0, from - 1), to);
    const many = 14;
    const groups: [number, number, number, number][][] = Array.from({ length: many + 1 }, () => []);
    let point = at(Math.max(0, from - 1));

    for (let s = from; s < to;) {
      s = Math.min(to, s + 3);
      const spot = at(s);

      if (spot[0] > -gap && spot[0] < w + gap && spot[1] > -gap && spot[1] < h + gap)
        groups[Math.round(wide(otherPass.sheet, spot[0], spot[1]) * many)].push([
          point[0],
          point[1],
          spot[0],
          spot[1],
        ]);

      point = spot;
    }

    context.strokeStyle = ink;

    groups.forEach((group, i) => {
      if (!group.length) return;
      context.lineWidth = 0.7 + (i / many) * (gap * 0.9 - 0.7);
      context.beginPath();

      for (const [a, b, d, e] of group) {
        context.moveTo(a, b);
        context.lineTo(d, e);
      }

      context.stroke();
    });
  };

  const dot = (s: number) => {
    const [x, y] = at(s);
    context.fillStyle = pen;
    context.beginPath();
    context.arc(x, y, 2.6, 0, 7);
    context.fill();
  };

  const looks = () => {
    const style = getComputedStyle(canvas);
    pen = style.color;
    ink = style.caretColor;
    const values = ink.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
    const m = /srgb/.test(ink) ? 1 : 255;
    dark = (values[0] + values[1] + values[2]) / 3 / m > 0.5;
  };

  const clear = () => context.clearRect(0, 0, w, h);

  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, ((now - (last || now)) / 1000) * feel().pace);
    last = now;

    if (waiting) {
      // Winds out and back in again. It says that there is work, and not how much of it is done.
      const t = (now - waiting) / 1000;

      const most = (Math.PI * Math.min(30, Math.min(w, h) * 0.2) ** 2) / gap;
      const s = most * (0.08 + 0.92 * (0.5 - Math.cos((t * 2 * Math.PI) / 2.6) / 2));
      snake = s;
      turn += dt * 2.4;
      clear();
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = 1.7;
      context.strokeStyle = pen;
      path(0, s);
      context.stroke();
      dot(s);
    }

    for (const otherPass of [...passes]) {
      const was = otherPass.head;

      if (otherPass.follow && now >= otherPass.begun + otherPass.time) {
        const goal = reach * long;

        if (goal > otherPass.head)
          otherPass.head = Math.min(
            goal,
            otherPass.head + Math.max(2, (goal - otherPass.head) * (1 - Math.exp(-dt * 3.2))),
          );
      } else {
        const t = Math.max(0, Math.min(1, (now - otherPass.begun - otherPass.wait) / otherPass.time));
        const distance = Math.sqrt(otherPass.from);
        const r1 = Math.sqrt(otherPass.follow ? Math.max(otherPass.to, reach * long) : otherPass.to);
        const s = (distance + (r1 - distance) * swell(t)) ** 2;
        otherPass.head = otherPass.kind === 'wipe' ? s : Math.max(otherPass.head, s);

        if (t === 1 && !otherPass.follow) {
          passes = passes.filter((candidate) => candidate !== otherPass);

          if (otherPass.kind === 'wipe') lay(otherPass, 0, was);
          else lay(otherPass, was, otherPass.head);

          otherPass.then?.();
          continue;
        }
      }

      if (otherPass.kind === 'wipe') lay(otherPass, otherPass.head, was);
      else lay(otherPass, was, otherPass.head);
    }

    if (
      waiting ||
      passes.some(
        (candidate) =>
          !candidate.follow || now < candidate.begun + candidate.time || candidate.head < reach * long - 0.5,
      )
    )
      raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const go = () => {
    if (!raf && !dead) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const pass = (p: Partial<Pass> & Pick<Pass, 'kind'>) => {
    passes.push({ head: 0, from: 0, to: long, begun: performance.now(), time: 900, wait: 0, ...p });
    go();
  };

  const end = () => {
    settle();
    passes = [];
    waiting = 0;
  };

  /** The small line at the middle stays where it is, and the next one goes on from it. */
  const leave = () => {
    if (!waiting) return 0;
    waiting = 0;
    clear();
    lay({ kind: 'line' } as Pass, 0, snake);
    return snake;
  };

  const settle = () => {
    calls.forEach((call) => call());
    calls = [];
  };

  const promise = (callback: (done: () => void) => void) =>
    new Promise<boolean>((yes) => {
      settle();
      calls.push(() => yes(false));
      callback(() => yes(true));
    });

  const sheet = (img: HTMLImageElement): Sheet => {
    looks();
    const full = document.createElement('canvas');
    full.width = Math.max(1, canvas.width);
    full.height = Math.max(1, canvas.height);

    const cover = (ctx: CanvasRenderingContext2D, a: number, b: number) => {
      const z = Math.max(a / (img.naturalWidth || 4), b / (img.naturalHeight || 3));
      const iw = (img.naturalWidth || 4) * z;
      const ih = (img.naturalHeight || 3) * z;
      ctx.drawImage(img, (a - iw) / 2, (b - ih) / 2, iw, ih);
    };

    cover(full.getContext('2d')!, full.width, full.height);
    let tone: Sheet['tone'] = null;

    try {
      const tw = Math.max(2, Math.round(w / 4));
      const th = Math.max(2, Math.round(h / 4));
      const small = document.createElement('canvas');
      small.width = tw;
      small.height = th;
      const ctx = small.getContext('2d', { willReadFrequently: true })!;
      cover(ctx, tw, th);
      const imageDataArray = ctx.getImageData(0, 0, tw, th).data;
      const values = new Float32Array(tw * th);

      for (let i = 0; i < values.length; i++)
        values[i] =
          (0.3 * imageDataArray[i * 4] +
            0.59 * imageDataArray[i * 4 + 1] +
            0.11 * imageDataArray[i * 4 + 2]) /
          255;

      const order = Float32Array.from(values).sort();
      const lo = order[Math.floor(values.length * 0.03)];
      const hi = order[Math.floor(values.length * 0.97)];

      for (let i = 0; i < values.length; i++) {
        const x = Math.max(0, Math.min(1, (values[i] - lo) / Math.max(0.05, hi - lo)));
        values[i] = (dark ? x : 1 - x) ** 1.6;
      }

      tone = { w: tw, h: th, v: values };
    } catch {
      /* a picture from somewhere else: the line stays even */
    }

    return { img, full, tone };
  };

  return {
    size(nw: number, nh: number) {
      if (Math.abs(nw - w) < 0.5 && Math.abs(nh - h) < 0.5) return;
      const was = long;
      w = nw;
      h = nh;
      k = Math.min(2, window.devicePixelRatio || 1);
      gap = Math.max(5, Math.min(8.5, w / 66));
      long = (Math.PI * (Math.hypot(w, h) / 2 + gap) ** 2) / gap;
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      context.setTransform(k, 0, 0, k, 0, 0);

      passes.forEach((otherPass) => {
        otherPass.head *= long / was;
        otherPass.from *= long / was;
        otherPass.to *= long / was;
        if (otherPass.sheet) otherPass.sheet = sheet(otherPass.sheet.img);
        if (otherPass.kind !== 'wipe') lay(otherPass, 0, otherPass.head);
      });
    },
    sheet,
    wait() {
      end();
      looks();
      clear();
      reach = 0;
      waiting = performance.now();
      go();
    },

    /** So much is done, from 0 to 1. The line follows, and never runs ahead of it. */
    follow(p: number) {
      reach = Math.max(reach, Math.min(1, p));
      if (waiting) pass({ kind: 'line', follow: true, head: leave(), to: 0, time: 500 });
      go();
    },

    /** The whole of it at once, for people who want no movement. */
    still(otherSheet: Sheet) {
      end();
      looks();
      clear();
      lay({ kind: 'ink', sheet: otherSheet } as Pass, 0, long);
    },

    /** Something can be seen already. Drawn in ink only, because it is not the picture yet. */
    sketch(otherSheet: Sheet, known: boolean) {
      looks();
      leave();
      if (!known) reach = 1;
      passes = passes.filter((candidate) => candidate.kind === 'line');
      pass({ kind: 'ink', sheet: otherSheet, follow: true, to: reach * long, time: 1100 });
    },

    finish(otherSheet: Sheet, over = false) {
      return promise((done) => {
        looks();
        leave();
        passes = [];
        if (!over) pass({ kind: 'ink', sheet: otherSheet, time: 1500 });

        pass({
          kind: 'colour',
          sheet: otherSheet,
          time: over ? 850 : 1500,
          wait: over ? 0 : 420,
          then: done,
        });
      });
    },

    /** Back into the point, from the edge inwards. */
    fold(otherSheet?: Sheet) {
      const far = otherSheet
        ? long
        : waiting
          ? leave()
          : Math.max(0, ...passes.map((otherPass) => otherPass.head));

      end();

      return promise((done) => {
        if (otherSheet) context.drawImage(otherSheet.full, 0, 0, w, h);
        if (!far) {
          clear();
          done();
          return;
        }

        pass({
          kind: 'wipe',
          head: far,
          from: far,
          to: 0,
          time: 560,
          then: () => {
            clear();
            done();
          },
        });
      });
    },

    lay(otherSheet: Sheet) {
      context.drawImage(otherSheet.full, 0, 0, w, h);
    },

    clear() {
      end();
      clear();
    },

    stop() {
      end();
      dead = true;
      cancelAnimationFrame(raf);
    },

    start() {
      dead = false;
    },
  };
}

export type Spiral = ReturnType<typeof createSpiral>;
