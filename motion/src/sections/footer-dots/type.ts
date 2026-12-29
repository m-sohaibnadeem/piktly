import { createEye } from '../../foundation/eye';
import { feel } from '../../foundation/springs';

type Dot = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  r: number;
  wait: number;
};

const REACH = 86;

/** A name made of dots. All of them come out of the last one, its full stop, and are held by a spring from then on. */
export function createType(canvas: HTMLCanvasElement, options: { name: string; gap: number }) {
  const pen = canvas.getContext('2d')!;
  const eye = createEye(canvas);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const hand = { x: -999, y: -999, on: false };
  let dots: Dot[] = [];
  let stop = { x: 0, y: 0, r: 0 };
  let [w, h, raf, last, time] = [0, 0, 0, 0, 0];
  let out = false;
  let ink = '#000';
  let glow = '#000';

  /** Sets the name in the font of the page, and puts a dot wherever there is ink. */
  const set = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sheet = document.createElement('canvas');
    sheet.width = Math.ceil(w);
    sheet.height = Math.ceil(h);
    const type = sheet.getContext('2d', { willReadFrequently: true })!;
    const { fontFamily, direction } = getComputedStyle(canvas);
    const font = (size: number) => `700 ${size}px ${fontFamily}`;
    type.font = font(100);
    const wide = type.measureText(options.name).width + 20;
    const size = Math.min((w / wide) * 100, h * 1.02);
    const step = Math.max(4, Math.min(options.gap, size / 17));
    type.font = font(size);
    type.textBaseline = 'alphabetic';
    const width = (wide * size) / 100;
    const left = direction === 'rtl' ? w - width : 0;
    const base = h * 0.5 + size * 0.27;
    type.fillText(options.name, left, base);
    const { data } = type.getImageData(0, 0, sheet.width, sheet.height);
    stop = { x: left + width - size * 0.1, y: base - size * 0.075, r: size * 0.075 };
    dots = [];

    for (let y = step / 2; y < h; y += step)
      for (let x = step / 2; x < w; x += step) {
        let full = 0;

        /* Nine looks at the place of each dot tell how much ink there is. */
        for (let i = 0; i < 9; i++) {
          const a = Math.round(x + ((i % 3) - 1) * step * 0.33);
          const b = Math.round(y + (Math.floor(i / 3) - 1) * step * 0.33);
          full += data[(b * sheet.width + a) * 4 + 3] ?? 0;
        }

        full /= 9 * 255;
        if (full < 0.16) continue;
        const far = Math.hypot(x - stop.x, y - stop.y);

        dots.push({
          x: out ? x : stop.x,
          y: out ? y : stop.y,
          homeX: x,
          homeY: y,
          vx: 0,
          vy: 0,
          r: step * 0.46 * Math.sqrt(full),
          wait: 0.05 + (far / w) * 0.55 + ((x * 7 + y * 13) % 10) * 0.012,
        });
      }

    colours();
    paint();
  };

  const colours = () => {
    const style = getComputedStyle(canvas);
    ink = style.color;
    glow = style.accentColor;
  };

  const paint = () => {
    pen.clearRect(0, 0, w, h);
    const moved: Dot[] = [];
    pen.fillStyle = ink;
    pen.beginPath();

    for (const dot of dots) {
      if (!out) break;

      if (Math.abs(dot.x - dot.homeX) + Math.abs(dot.y - dot.homeY) > 5) {
        moved.push(dot);
        continue;
      }

      pen.moveTo(dot.x + dot.r, dot.y);
      pen.arc(dot.x, dot.y, dot.r, 0, 7);
    }

    pen.fill();
    pen.fillStyle = glow;
    pen.beginPath();

    for (const dot of moved) {
      pen.moveTo(dot.x + dot.r, dot.y);
      pen.arc(dot.x, dot.y, dot.r, 0, 7);
    }

    pen.moveTo(stop.x + stop.r, stop.y);
    pen.arc(stop.x, stop.y, stop.r, 0, 7);
    pen.fill();
  };

  const step = (dt: number) => {
    let busy = false;
    time += dt;

    for (const dot of dots) {
      if (time < dot.wait) {
        busy = true;
        continue;
      }

      const [dx, dy] = [dot.x - hand.x, dot.y - hand.y];
      const far = dx * dx + dy * dy;

      if (hand.on && far < REACH * REACH) {
        const l = Math.sqrt(far) + 0.01;
        const push = (1 - l / REACH) ** 2 * 5200 * dt;
        dot.vx += (dx / l) * push;
        dot.vy += (dy / l) * push;
      }

      dot.vx += ((dot.homeX - dot.x) * 88 - dot.vx * 12.5) * dt;
      dot.vy += ((dot.homeY - dot.y) * 88 - dot.vy * 12.5) * dt;
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      if (Math.abs(dot.vx) + Math.abs(dot.vy) > 1.2) busy = true;
    }

    return busy;
  };

  const frame = (ms: number) => {
    const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    step(dt / 2);
    const busy = step(dt / 2);
    paint();

    if (busy) raf = eye.next(frame) || 1;
    else {
      raf = 0;
      last = 0;
    }
  };

  const wake = () => {
    if (!out) return;

    if (calm.matches) {
      for (const dot of dots) Object.assign(dot, { x: dot.homeX, y: dot.homeY });
      paint();
    } else if (!raf) raf = eye.next(frame) || 1;
  };

  return {
    set() {
      set();
      wake();
    },

    /** Lets them out. */
    open(at_once: boolean) {
      if (out) return;
      out = true;
      if (at_once) for (const dot of dots) Object.assign(dot, { x: dot.homeX, y: dot.homeY });
      wake();
    },

    hand(x: number, y: number, on: boolean) {
      Object.assign(hand, { x, y, on });
      wake();
    },

    /** Everything flies away from there. */
    blow(x: number, y: number) {
      for (const dot of dots) {
        const [dx, dy] = [dot.x - x, dot.y - y];
        const l = Math.hypot(dx, dy) + 1;
        const push = 900 * Math.exp(-l / 190);
        dot.vx += (dx / l) * push;
        dot.vy += (dy / l) * push;
      }

      wake();
    },

    colours() {
      colours();
      paint();
    },

    end() {
      eye.end();
    },
  };
}

export type Type = ReturnType<typeof createType>;
