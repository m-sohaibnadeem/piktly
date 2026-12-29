/** Where the glass lies: the middle of its ring, its size, and how much larger things are in it. */
import { feel } from '../../foundation/springs';

export type Aim = { x: number; y: number; w: number; h: number; zoom: number };

/** The glass at rest, in the field. The same as the icon. */
export const REST = 10.1;

const HAND = 4.6;
type Q = { x: number; v: number; to: number; k: number; c: number };
const q = (k: number, c: number): Q => ({ x: 0, v: 0, to: 0, k, c });

/** One line: up the handle, once round the ring. The handle hangs from the lower right and swings. */
export function draw(x: number, y: number, w: number, h: number, swing = 0, hand = HAND) {
  const a = w / 2;
  const b = h / 2;
  const r = Math.min(a, b);
  const short = (value: number) => value.toFixed(2);
  const t = Math.PI / 4 + swing;
  const px = x + a - r + r * Math.cos(t);
  const py = y + b - r + r * Math.sin(t);
  const arc = `A${short(r)} ${short(r)} 0 0 1 `;
  const part = `${short(px)} ${short(py)}`;
  const round = `${part}${arc}${short(x + a - r)} ${short(y + b)}L${short(x - a + r)} ${short(y + b)}${arc}${short(x - a)} ${short(y + b - r)}L${short(x - a)} ${short(y - b + r)}${arc}${short(x - a + r)} ${short(y - b)}L${short(x + a - r)} ${short(y - b)}${arc}${short(x + a)} ${short(y - b + r)}L${short(x + a)} ${short(y + b - r)}${arc}${part}`;

  return {
    line: `M${short(px + hand * Math.cos(t))} ${short(py + hand * Math.sin(t))}L${round}`,
    ring: `M${round}Z`,
  };
}

/** A real magnifying glass: `copy` is the page once more, seen only through the ring and a little larger. */
export function createLens(line: SVGPathElement, glass: HTMLElement, copy: HTMLElement) {
  const item = q(330, 27);
  const entry = q(330, 27);
  const spring = q(430, 35);
  const otherSpring = q(430, 35);
  const zoom = q(300, 32);
  const swing = q(240, 13);
  const busy = q(120, 20);
  const all = [item, entry, spring, otherSpring, zoom, swing, busy];
  let raf = 0;
  let last = 0;
  let time = 0;
  let shake = 9;
  let scroll = 0;
  let placed = false;
  let calm = false;

  const paint = () => {
    const no = shake < 1 ? Math.sin(shake * 26) * 3.4 * Math.exp(-shake * 4.6) : 0;
    const cx = item.x + no + busy.x * 2.6 * Math.cos(time * 5.2);
    const cy = entry.x + busy.x * 2 * Math.sin(time * 5.2);
    const ww = Math.max(6, spring.x);
    const hh = Math.max(6, otherSpring.x);

    const record = draw(
      cx,
      cy,
      ww,
      hh,
      swing.x + no * 0.05,
      HAND + Math.max(0, Math.min(1, (hh - REST) / 14)) * 3.2,
    );

    line.setAttribute('d', record.line);
    const on = zoom.x > 1.004;
    glass.style.visibility = on ? 'visible' : 'hidden';

    if (on) {
      glass.style.clipPath = `path('${record.ring}')`;
      copy.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) scale(${zoom.x.toFixed(4)}) translate(${(-cx).toFixed(2)}px, ${(-cy - scroll).toFixed(2)}px)`;
    }
  };

  const land = () => {
    for (const record of all) {
      record.x = record.to;
      record.v = 0;
    }

    shake = 9;
    paint();
  };

  const frame = (now: number) => {
    let dt = Math.min(0.05, last ? ((now - last) / 1000) * feel().pace : 0.016);
    last = now;
    time += dt;
    shake += dt;

    for (; dt > 0; dt -= 0.004) {
      swing.to = Math.max(-0.7, Math.min(0.7, (entry.v - item.v) / 1500));

      for (const record of all) {
        record.v += ((record.to - record.x) * record.k - record.v * record.c) * 0.004;
        record.x += record.v * 0.004;
      }
    }

    if (
      busy.to ||
      shake < 1 ||
      all.some((candidate) => Math.abs(candidate.v) > 0.05 || Math.abs(candidate.to - candidate.x) > 0.02)
    ) {
      paint();
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
      land();
    }
  };

  const go = () => {
    if (calm || !placed) {
      placed = true;
      busy.x = busy.to = 0;
      land();
    } else if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    /** Goes there. `looking`: it moves in small circles, for as long as it takes. */
    to(aim: Aim, looking = false, still = false) {
      calm = still;

      if (
        item.to === aim.x &&
        entry.to === aim.y &&
        spring.to === aim.w &&
        otherSpring.to === aim.h &&
        zoom.to === aim.zoom &&
        busy.to === +looking &&
        placed
      )
        return;

      item.to = aim.x;
      entry.to = aim.y;
      spring.to = aim.w;
      otherSpring.to = aim.h;
      zoom.to = aim.zoom;
      busy.to = +looking;
      go();
    },

    /** What is under it has been scrolled: it stays on the word. */
    scrolled(top: number) {
      entry.x += scroll - top;
      scroll = top;
      paint();

      if (!calm && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    },

    reset() {
      scroll = 0;
    },

    /** Shakes its head: nothing there. */
    no() {
      if (!calm) {
        shake = 0;
        go();
      }
    },

    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
