import { createString } from '../../foundation/string';
import { feel } from '../../foundation/springs';

/** The line that catches what you let go of. */
export type Place = { x: number; y: number };

type Sheet = {
  id: string;
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  vs: number;
  lean: number;
  wait: number;
  on: 'fall' | 'fly' | 'back';
  touched: boolean;
  age: number;
};

type Spring = { x: number; v: number; to: number };
export const LINE = 46;

export function createNet({
  box,
  path,
  point,
  home,
  landed,
  calm,
}: {
  box: HTMLElement;
  /** The middle of the plus in the button. */
  point: () => Place;
  path: SVGPathElement;
  /** The middle of the place where this sheet belongs, from the corner of the box. */
  home: (id: string, out: boolean) => Place | null;
  landed: (id: string, out: boolean) => void;
  calm: () => boolean;
}) {
  const str = createString(44, { speed: 250, damp: 4.5 });
  const sheets = new Map<string, Sheet>();
  const P = point();
  const springAt = (x: number): Spring => ({ x, v: 0, to: x });
  const ends = { ax: springAt(P.x), bx: springAt(P.x), y: springAt(P.y) };
  let open = false;
  let press: { x: number; y: number } | null = null;
  let stiff = false;
  let raf = 0;
  let last = 0;
  const top = 56;
  let dead = false;
  let empty: (() => void) | null = null;
  let spare = 0;

  const paint = () => {
    const { ax: spring, bx: otherSpring, y } = ends;
    const w = otherSpring.x - spring.x;
    let d = '';

    if (w > 1.5)
      for (let i = 0; i <= str.n; i++)
        d +=
          (i ? 'L' : 'M') +
          (spring.x + (w * i) / str.n).toFixed(1) +
          ' ' +
          (y.x + str.u[i] * Math.min(1, w / 120)).toFixed(2);

    path.setAttribute('d', d);

    for (const sheet of sheets.values()) {
      sheet.el.style.transform = `translate(${sheet.x.toFixed(2)}px, ${sheet.y.toFixed(2)}px) translate(-50%, -50%) rotate(${sheet.lean.toFixed(2)}deg) scale(${Math.max(0, sheet.s).toFixed(3)})`;
      sheet.el.style.opacity = sheet.wait > 0 ? '0' : '1';
    }
  };

  const step = (h: number) => {
    const pull = (spring: Spring, k: number, d: number) => {
      spring.v += ((spring.to - spring.x) * k - spring.v * d) * h;
      spring.x += spring.v * h;
    };

    pull(ends.ax, 420, 34);
    pull(ends.bx, 420, 34);
    pull(ends.y, 420, 36);
    const w = Math.max(1, ends.bx.x - ends.ax.x);

    if (open && press && !stiff) {
      const t = (press.x - ends.ax.x) / w;
      if (t > 0 && t < 1) str.push(t, 260000);
    }

    for (const sheet of [...sheets.values()]) {
      if (sheet.wait > 0) {
        sheet.wait -= h;
        continue;
      }

      sheet.age += h;

      const grow = (to: number) => {
        sheet.vs += ((to - sheet.s) * 420 - sheet.vs * 32) * h;
        sheet.s += sheet.vs * h;
      };

      if (sheet.on === 'fall') {
        const t = (sheet.x - ends.ax.x) / w;
        const under = ends.y.x + str.at(t);
        const deep = sheet.y + 23 - under;
        grow(1.15);
        sheet.vy += 2600 * h;
        sheet.vx *= 1 - 3 * h;
        let hold = 0;

        if (deep > 0) {
          hold = Math.max(0, deep * 1900 + sheet.vy * 9);
          sheet.touched = true;
          sheet.vy -= hold * h;
          str.push(t, hold * 21);
        }

        sheet.x += sheet.vx * h;
        sheet.y += sheet.vy * h;
        sheet.lean += (-sheet.lean * 60 - 0) * h * 0.12;

        if ((sheet.touched && sheet.vy < -40 && deep < 3) || sheet.age > 1.1) {
          sheet.on = 'fly';
          sheet.age = 0;
        }
      } else {
        const back = sheet.on === 'back';
        const to = home(sheet.id, back);

        if (!to) {
          sheets.delete(sheet.id);
          landed(sheet.id, back);
          continue;
        }

        const soft = back ? 1 : Math.min(1, 0.25 + sheet.age * 4);
        const k = 330 * soft;
        sheet.vx += ((to.x - sheet.x) * k - sheet.vx * 30) * h;
        sheet.vy += ((to.y - sheet.y) * k - sheet.vy * 30) * h;
        sheet.x += sheet.vx * h;
        sheet.y += sheet.vy * h;
        grow(back ? 0.12 : 1);
        sheet.lean += (Math.max(-14, Math.min(14, sheet.vx * 0.016)) - sheet.lean) * Math.min(1, h * 14);
        const far = Math.hypot(to.x - sheet.x, to.y - sheet.y);

        if (back ? far < 7 : (far < 0.7 && Math.hypot(sheet.vx, sheet.vy) < 30) || sheet.age > 2.5) {
          sheets.delete(sheet.id);
          sheet.el.style.opacity = back ? '0' : '1';
          landed(sheet.id, back);
        }
      }
    }

    str.step(h);
  };

  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.034, last ? ((now - last) / 1000) * feel().pace : 0.016);
    last = now;
    for (spare += dt; spare >= 0.002; spare -= 0.002) step(0.002);
    paint();

    if (empty && ![...sheets.values()].some((sheet) => sheet.on === 'fall')) {
      const callback = empty;
      empty = null;
      callback();
    }

    const moving = [ends.ax, ends.bx, ends.y].some(
      (spring) => Math.abs(spring.to - spring.x) > 0.1 || Math.abs(spring.v) > 2,
    );

    if (sheets.size || moving || (open && press) || !str.still) raf = requestAnimationFrame(frame);
    else {
      last = 0;

      if (!open) {
        str.rest();
        path.setAttribute('d', '');
      }
    }
  };

  const go = () => {
    if (!raf && !dead) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const aim = () => {
    const w = box.offsetWidth;
    const place = point();
    ends.ax.to = open ? 20 : place.x;
    ends.bx.to = open ? w - 20 : place.x;
    ends.y.to = open ? top + LINE : place.y;

    if (calm()) {
      for (const spring of [ends.ax, ends.bx, ends.y]) {
        spring.x = spring.to;
        spring.v = 0;
      }

      str.rest();
      paint();
    }
  };

  return {
    open(on: boolean) {
      const place = point();

      if (on && !open && !raf)
        for (const [spring, x] of [
          [ends.ax, place.x],
          [ends.bx, place.x],
          [ends.y, place.y],
        ] as const) {
          spring.x = x;
          spring.v = 0;
        }

      open = on;
      if (!on) press = null;
      aim();
      if (!calm()) go();
    },

    /** Where the hand is, and if what it holds may come in. A line that will not take it stays tight. */
    press(at: { x: number; y: number } | null, takes: boolean) {
      press = at;
      stiff = !takes;
      if (!calm()) go();
    },

    /** Sheets from a hand fall on the line. From anywhere else they fly straight to their place. */
    throw(list: { id: string; el: HTMLElement }[], from: Place, falls: boolean, then: () => void) {
      const count = list.length;
      const wide = box.offsetWidth;

      list.forEach(({ id, el: element }, i) => {
        const off = falls ? (i - (count - 1) / 2) * Math.min(34, (wide - 90) / Math.max(1, count)) : 0;
        const x = falls ? Math.max(44, Math.min(wide - 44, from.x + off)) : from.x;
        const y = falls ? Math.min(from.y, top + LINE - 30) : from.y;

        sheets.set(id, {
          id,
          el: element,
          x,
          y,
          vx: 0,
          vy: falls ? 60 : 0,
          s: falls ? 0.7 : 0.15,
          vs: 0,
          lean: falls ? (i - (count - 1) / 2) * 7 : 0,
          wait: i * (falls ? 0.05 : 0.06),
          on: falls ? 'fall' : 'fly',
          touched: false,
          age: 0,
        });
      });

      empty = then;
      paint();
      go();
    },

    /** Out of the list and back into the point. */
    back(id: string, element: HTMLElement, from: Place) {
      sheets.set(id, {
        id,
        el: element,
        x: from.x,
        y: from.y,
        vx: 0,
        vy: 0,
        s: 1,
        vs: 0,
        lean: 0,
        wait: 0,
        on: 'back',
        touched: false,
        age: 0,
      });

      paint();
      go();
    },
    has: (id: string) => sheets.has(id),
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

export type Net = ReturnType<typeof createNet>;
