import { clamp } from '../../foundation/base';
import { createEye } from '../../foundation/eye';
import { feel } from '../../foundation/springs';
import { place, plane, type Face, type Point3, type Turns } from './fold';
import { inkOf } from './ink';

type Spot = { x: number; y: number };
type Leg = 'lies' | 'folds' | 'flies' | 'home' | 'unfolds' | 'leaves' | 'gone';

export type FlightOptions = {
  /** Where it goes when it has been sent, and comes from when there is a new one. In pixels of the window. */
  land: () => Spot | null;
  /** The paper is in the page again, or the canvas has it. */
  onHold: (held: boolean) => void;
  /** It has arrived, and is only a point. */
  onLand: () => void;
};

const soft = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

const between = (t: number, a: number, b: number) => soft((t - a) / (b - a));

/** All four folds, from a sheet at 0 to a plane at 1. */
const turnsAt = (f: number): Turns => ({
  corner: Math.PI * between(f, 0, 0.32),
  /* Nothing is folded that does not lie flat yet. */
  side: Math.PI * between(f, 0.32, 0.6),
  half: -1.36 * between(f, 0.6, 0.9),
  wing: 1.5 * between(f, 0.64, 0.97),
});

const FOLD = 1.25;

/** Folds a sheet that is in the page, flies it around, and brings it back, or away. */
export function createFlight(sheet: HTMLElement, canvas: HTMLCanvasElement, options: FlightOptions) {
  const ctx = canvas.getContext('2d')!;
  const eye = createEye(sheet.parentElement!);
  const at = { x: 0, y: 0, s: 1, turn: 0, roll: 0, tilt: 0, fold: 0 };
  let from = { ...at };
  let leg: Leg = 'lies';
  let faces: Face[] = [];
  let ink: HTMLCanvasElement | null = null;
  let w = 0;
  let h = 0;
  let edge = { left: 0, top: 0, right: 0, bottom: 0 };
  let time = 0;
  let last = 0;
  let runs = false;
  let speed = 0;
  let most = 330;
  let phase = 0;
  let small = 0.2;
  let trail: Spot[] = [];
  let density = 1;
  let color = { ink: '#141815', front: '#fff', back: '#f2efe7', glow: '#ee5a36', dark: false };

  /** The canvas is as much larger than the sheet as there is room, and never wider than the window. */
  const measure = () => {
    const rect = sheet.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    const wide = document.documentElement.clientWidth;

    edge = {
      left: clamp(rect.left, 0, 260),
      right: clamp(wide - rect.right, 0, 260),
      top: 150,
      bottom: 90,
    };

    density = Math.min(devicePixelRatio || 1, 2);
    const cw = w + edge.left + edge.right;
    const ch = h + edge.top + edge.bottom;
    canvas.width = Math.round(cw * density);
    canvas.height = Math.round(ch * density);

    Object.assign(canvas.style, {
      left: `${-edge.left}px`,
      top: `${-edge.top}px`,
      width: `${cw}px`,
      height: `${ch}px`,
    });

    const css = getComputedStyle(canvas);

    color = {
      ink: css.color,
      front: css.borderLeftColor,
      back: css.borderTopColor,
      glow: css.outlineColor,
      dark: css.borderRightColor !== 'rgb(255, 255, 255)',
    };

    small = clamp(Math.min(w, 420) * 0.34, 104, 150) / h;
    faces = plane(w, h);
    most = clamp(w * 0.68, 200, 330);
  };

  const home = () => ({ x: edge.left + w / 2, y: edge.top + h / 2 });

  const goal = (): Spot => {
    const spot = options.land();
    if (!spot) return home();
    const rect = canvas.getBoundingClientRect();
    return { x: spot.x - rect.left, y: spot.y - rect.top };
  };

  const paint = () => {
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    /* Where it has been, as a line of stitches. */
    ctx.strokeStyle = color.ink;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';

    for (let i = 1; i < trail.length; i += 2) {
      ctx.globalAlpha = 0.34 * (i / trail.length);
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    const turns = turnsAt(at.fold);
    const [sr, cr] = [Math.sin(at.roll), Math.cos(at.roll)];
    const [sh, ch] = [Math.sin(at.turn), Math.cos(at.turn)];
    const [st, ct] = [Math.sin(at.tilt), Math.cos(at.tilt)];

    /* Into the air, and from there onto the screen: it leans, it is turned, and it is seen from a little below. */
    const seen = ([x0, y0, z0]: Point3): Point3 => {
      const y1 = y0 - h / 2;
      const x1 = x0 * cr + z0 * sr;
      const z1 = z0 * cr - x0 * sr;
      const x2 = x1 * ch - y1 * sh;
      const y2 = x1 * sh + y1 * ch;
      return [at.x + x2 * at.s, at.y + (y2 * ct - z1 * st) * at.s, (y2 * st + z1 * ct) * at.s];
    };

    const list = faces.map((face) => {
      const mirror = face.left ? -1 : 1;
      const dots = face.dots.map(({ u, v }) => seen(place(face, u, v, turns)));
      const [a, b, c] = [
        seen(place(face, 0, 0, turns)),
        seen(place(face, 100, 0, turns)),
        seen(place(face, 0, 100, turns)),
      ];
      const [ax, ay, az] = [(b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (b[2] - a[2]) / 100];
      const [bx, by, bz] = [(c[0] - a[0]) / 100, (c[1] - a[1]) / 100, (c[2] - a[2]) / 100];
      const normal = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx].map(
        (value) => (value * mirror) / (at.s * at.s || 1),
      );

      return { face, dots, a, ax: ax * mirror, ay: ay * mirror, bx, by, normal, up: normal[2] > 0 };
    });

    /* The body is always under the wings, and what was folded last lies on top. */
    const by = turns.side > Math.PI / 2 ? 'layer' : 'early';
    const last = turns.side > Math.PI / 2;
    list.sort((one, two) => (last ? +one.face.wing - +two.face.wing : 0) || one.face[by] - two.face[by]);

    const outline = new Path2D();

    for (const { dots } of list) {
      let area = 0;
      dots.forEach(([x, y], i) => {
        const [nx, ny] = dots[(i + 1) % dots.length];
        area += x * ny - nx * y;
      });
      (area > 0 ? dots : [...dots].reverse()).forEach(([x, y], i) =>
        i ? outline.lineTo(x, y) : outline.moveTo(x, y),
      );
      outline.closePath();
    }

    ctx.save();
    ctx.shadowColor = color.dark ? 'rgb(0 0 0 / .5)' : 'rgb(24 44 32 / .2)';
    ctx.shadowBlur = 22 * density;
    ctx.shadowOffsetY = (10 + 16 * at.fold) * density;
    ctx.fillStyle = color.front;
    ctx.fill(outline);
    ctx.restore();

    for (const { face, dots, a, ax, ay, bx, by, normal, up } of list) {
      const path = new Path2D();
      const cx = dots.reduce((sum, [x]) => sum + x, 0) / dots.length;
      const cy = dots.reduce((sum, [, y]) => sum + y, 0) / dots.length;

      /* A little larger than it is, so that nothing shines through where two pieces meet. */
      dots.forEach(([x, y], i) => {
        const more = 1 + 0.7 / Math.max(1, Math.hypot(x - cx, y - cy));
        path[i ? 'lineTo' : 'moveTo'](cx + (x - cx) * more, cy + (y - cy) * more);
      });

      path.closePath();
      ctx.fillStyle = color.back;
      if (!up) ctx.fill(path);

      if (up && ink && at.s > 0.12) {
        ctx.save();
        ctx.clip(path);
        ctx.transform(ax, ay, bx, by, a[0], a[1]);
        ctx.drawImage(ink, -w / 2, 0, w, h);
        ctx.restore();
      }

      /* Light from the upper left. Flat paper is as bright as the page. */
      const long = Math.hypot(...normal) || 1;
      const light = Math.abs(normal[0] * -0.34 + normal[1] * -0.42 + normal[2] * 0.84) / long;
      const shade = clamp((0.84 - light) * 0.36, 0, 0.2) + (up ? 0 : 0.02 * Math.min(1, at.fold * 4));
      ctx.fillStyle = `rgb(0 0 0 / ${shade.toFixed(3)})`;
      if (shade > 0.004) ctx.fill(path);
      ctx.strokeStyle = color.ink;
      ctx.lineWidth = Math.min(1.35, 9 * at.s);

      /* A crease is only there when the paper has been folded at it. */
      dots.forEach(([x, y], i) => {
        const { crease } = face.dots[i];
        const seen = crease ? Math.abs(turns[crease]) : at.fold * 5;
        if (seen < 0.01) return;
        const [nx, ny] = dots[(i + 1) % dots.length];
        ctx.globalAlpha = Math.min(1, seen * 1.4) * (color.dark ? 0.6 : 0.8);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      });

      ctx.globalAlpha = 1;
    }

    /* Far away, it is only a point. */
    const far = 1 - at.s / (small * 0.4);

    if (far > 0) {
      ctx.fillStyle = color.glow;
      ctx.beginPath();
      ctx.arc(at.x, at.y, 5.5 * Math.min(1, far * 1.5), 0, 7);
      ctx.fill();
    }
  };

  const steer = (to: Spot, h: number, sharp: number) => {
    const wish = Math.atan2(to.x - at.x, at.y - to.y);
    const off = Math.atan2(Math.sin(wish - at.turn), Math.cos(wish - at.turn));
    const rate = clamp(off * 4.5, -sharp, sharp);
    at.turn += rate * h;
    at.roll += (clamp(rate * 0.24, -0.85, 0.85) - at.roll) * Math.min(1, h * 7);
    at.x += Math.sin(at.turn) * speed * h;
    at.y -= Math.cos(at.turn) * speed * h * 0.86;
  };

  /** A figure of eight in the room that the sheet has left. */
  const around = (): Spot => {
    const middle = home();
    const rx = Math.min(w / 2 + Math.min(edge.left, edge.right) - 96, 330);
    return {
      x: middle.x + rx * Math.sin(phase),
      y: middle.y + Math.min(h * 0.34, 170) * Math.sin(phase * 2),
    };
  };

  const step = (dt: number) => {
    time += dt;

    if (leg === 'folds') {
      const t = time / FOLD;
      at.fold = clamp(t, 0, 1);
      const k = between(t, 0.3, 1);
      at.s = 1 + (small - 1) * k;
      at.tilt = 0.8 * between(t, 0.45, 1);
      speed = most * between(t, 0.72, 1.25);
      steer(around(), dt, 2.6 * between(t, 0.6, 1.1));
      if (t >= 1.25) leg = 'flies';
    } else if (leg === 'flies') {
      speed += (most - speed) * Math.min(1, dt * 3);
      phase += dt * 1.45;
      /* Near the edge of the window it turns sooner. */
      const out = Math.max(0, 70 - at.x, at.x - (w + edge.left + edge.right - 70)) / 30;
      steer(around(), dt, 3.3 + Math.min(4, out * 2));
      at.s = small * (1 + 0.14 * Math.sin(phase + 0.6));
    } else if (leg === 'leaves') {
      const to = goal();
      const far = Math.hypot(to.x - at.x, to.y - at.y);
      speed += (clamp(far * 2.2, 150, 460) - speed) * Math.min(1, dt * 4);
      steer(to, dt, 3 + time * 5);
      at.s = Math.min(at.s, small * Math.max(0.02, clamp(far / 230, 0, 1) ** 1.2));

      if (far < 7 || time > 3.2) {
        leg = 'gone';
        trail = [];
        at.x = to.x;
        at.y = to.y;
        return false;
      }
    } else if (leg === 'home') {
      speed += (most * 0.8 - speed) * Math.min(1, dt * 3);
      const to = home();
      steer(to, dt, 3 + time * 4);

      if (Math.hypot(to.x - at.x, to.y - at.y) < 70 || time > 2) {
        leg = 'unfolds';
        time = 0;
        from = { ...at, turn: Math.atan2(Math.sin(at.turn), Math.cos(at.turn)) };
      }
    } else if (leg === 'unfolds') {
      const t = time / FOLD;
      const k = between(t, 0, 0.85);
      const to = home();
      at.x = from.x + (to.x - from.x) * k;
      at.y = from.y + (to.y - from.y) * k;
      at.turn = from.turn * (1 - between(t, 0, 0.7));
      at.roll = from.roll * (1 - between(t, 0, 0.5));
      at.tilt = from.tilt * (1 - between(t, 0.1, 0.8));
      at.s = from.s + (1 - from.s) * k;
      at.fold = from.fold * (1 - clamp((t - 0.05) / 0.95, 0, 1));

      if (t >= 1) {
        leg = 'lies';
        return false;
      }
    }

    trail.push({ x: at.x, y: at.y });

    return true;
  };

  const frame = (ms: number) => {
    const dt = last ? Math.min(0.05, (ms - last) / 1000) * feel().pace : 0.016;
    last = ms;
    let goes = true;
    for (let left = dt; left > 1e-6 && goes; left -= 0.008) goes = step(Math.min(left, 0.008));

    /* Every few pixels one dot, so that two of them are a stitch. */
    trail = trail.filter(
      (spot, i) =>
        !i || i === trail.length - 1 || Math.hypot(spot.x - trail[i - 1].x, spot.y - trail[i - 1].y) > 7,
    );

    const long = leg === 'flies' || leg === 'folds' ? 46 : Math.max(0, trail.length - 3);
    if (trail.length > long) trail = trail.slice((trail.length - long + 1) & ~1);

    if (goes) {
      paint();
      eye.next(frame);
      return;
    }

    runs = false;
    last = 0;

    if (leg === 'lies') {
      options.onHold(false);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      options.onLand();
    }
  };

  const go = (next: Leg) => {
    leg = next;
    time = 0;

    if (!runs) {
      runs = true;
      last = 0;
      eye.next(frame);
    }
  };

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    /** It is folded and goes up, and flies until somebody knows more. */
    send() {
      if (calm()) {
        leg = 'flies';
        return;
      }

      if (leg !== 'lies') return go('flies');
      measure();
      ink = inkOf(sheet, density);
      Object.assign(at, { ...home(), s: 1, turn: 0, roll: 0, tilt: 0, fold: 0 });
      trail = [];
      phase = 0.5;
      speed = 0;
      paint();
      options.onHold(true);
      go('folds');
    },

    /** It has been sent: it flies away and arrives as a point. */
    leave() {
      if (calm()) {
        leg = 'gone';
        options.onHold(true);
        options.onLand();
      } else if (leg !== 'gone' && leg !== 'leaves') {
        /* It is folded to the end first. */
        const wait = leg === 'folds' ? Math.max(0, FOLD * 1.25 - time) * 1000 : 0;
        setTimeout(() => go('leaves'), wait / feel().pace);
      }
    },

    /** It comes back and is opened again, with everything on it. From far away it is a new one. */
    open() {
      if (leg === 'lies' || leg === 'home' || leg === 'unfolds') return;

      if (calm()) {
        leg = 'lies';
        options.onHold(false);
      } else if (leg === 'gone') {
        const spot = goal();
        measure();
        ink = inkOf(sheet, density);
        from = { ...at, x: spot.x, y: spot.y, s: 0.004, turn: 0.7, roll: 0.5, tilt: 0.8, fold: 1 };
        trail = [];
        Object.assign(at, from);
        go('unfolds');
      } else if (leg === 'folds') {
        const wait = Math.max(0, FOLD * 1.25 - time) * 1000;
        setTimeout(() => go('home'), wait / feel().pace);
      } else go('home');
    },

    end() {
      eye.end();
    },
  };
}
