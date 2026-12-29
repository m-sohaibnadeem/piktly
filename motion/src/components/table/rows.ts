import { useRef } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel } from '../../foundation/springs';

type Row = {
  el: HTMLElement;
  top: number;
  h: number;
  y: number;
  v: number;
  /** How far its line hangs through, in the middle. */
  bow: number;
  vb: number;
  /** How much of its line is inked, from -1 to 1. */
  part: number;
  vp: number;
  to: number;
  wait: number;
};

type Gone = { box: HTMLElement; bottom: number; k: number };
const MANY = 120; // more rows than this are put in their place without walking
const EDGE = 18;

/**
 * Carries the rows. A row is held at the column you pressed, its line hangs through while it moves, and
 * swings when it is there. New rows are dealt from under the head.
 */
export function useRows({
  keys,
  parts,
  calm,
  w,
  rtl,
  by,
  room,
}: {
  keys: string[];
  parts: number[] | null;
  calm: boolean;
  w: number;
  rtl: boolean;
  by?: string;
  room: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const gone = useRef<HTMLDivElement>(null);
  const hair = useRef<SVGPathElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const less = useRef<SVGPathElement>(null);

  const gridRef = useRef({
    rows: new Map<string, Row>(),
    order: [] as string[],
    left: [] as Gone[],
    cells: [] as number[],
    tall: 0,
    vt: 0,
    goal: 0,
    raf: 0,
    last: 0,
    begun: false,
    wide: 0,
  });

  useIsoLayoutEffect(() => {
    const grid = gridRef.current;
    const W = table.current!.offsetWidth;
    grid.wide = W;
    const els = [...body.current!.children] as HTMLElement[];
    const head = table.current!.tHead!.offsetHeight;
    const quiet = calm || !grid.begun || els.length > MANY;
    const was = grid.rows;
    grid.rows = new Map();
    grid.order = keys;

    const hold = by
      ? table.current!.tHead!.querySelector<HTMLElement>(`[data-col="${CSS.escape(by)}"]`)
      : null;

    body.current!.style.setProperty('--_hold', hold ? `${hold.offsetLeft + hold.offsetWidth / 2}px` : '50%');

    /* What is off the screen is not worth a walk, and nobody comes from further than one screen away. */
    const see = body.current!.getBoundingClientRect();

    const zero = see.top - (els[0]?.offsetTop ?? 0);
    const up = -zero - 80;
    const down = innerHeight - zero + 80;
    const fewer = [...was.keys()].some((key) => !keys.includes(key));

    els.forEach((element, i) => {
      const old = was.get(keys[i]);
      const top = element.offsetTop;
      const h = element.offsetHeight;
      const to = parts?.[i] ?? 0;
      was.delete(keys[i]);

      const row: Row = old ?? {
        el: element,
        top,
        h,
        y: quiet ? 0 : head - top - h,
        v: 0,
        bow: 0,
        vb: 0,
        part: 0,
        vp: 0,
        to,
        wait: 0,
      };

      const change = !old || Math.abs(old.top - top) > 1 || Math.abs(old.to - to) > 0.001;
      if (old) row.y += old.top - top;
      if (change) row.wait = fewer ? 0 : Math.min(0.3, i * 0.022);
      Object.assign(row, { el: element, top, h, to });
      if (quiet) Object.assign(row, { y: 0, v: 0, bow: 0, vb: 0, vp: 0, wait: 0, part: to });
      if (!quiet) {
        const from = top + row.y;

        if ((from + h < up || from > down) && (top + h < up || top > down)) {
          Object.assign(row, { y: 0, v: 0, bow: 0, vb: 0, vp: 0, wait: 0, part: to });
          element.style.zIndex = '';
        } else row.y = Math.max(up - h, Math.min(down, from)) - top;
      }

      grid.rows.set(keys[i], row);
    });

    if (!quiet && was.size <= 24)
      for (const row of was.values()) {
        const element = document.createElement('table');
        element.style.cssText = `width:${W}px;top:${row.top + row.y}px;table-layout:fixed`;
        const target = document.createElement('tbody');
        const node = row.el.cloneNode(true) as HTMLElement;
        node.style.cssText = '';

        [...node.children].forEach((otherElement, i) => {
          (otherElement as HTMLElement).style.width = `${grid.cells[i]}px`;
        });

        node.querySelectorAll('[id]').forEach((otherElement) => otherElement.removeAttribute('id'));

        node
          .querySelectorAll('input, button, a')
          .forEach((otherElement) => otherElement.setAttribute('tabindex', '-1'));

        target.append(node);
        element.append(target);
        gone.current!.append(element);
        grid.left.push({ box: element, bottom: row.top + row.y + row.h, k: 1 });
      }

    if (els[0]) grid.cells = ([...els[0].children] as HTMLElement[]).map((element) => element.offsetWidth);

    const pane = table.current!.parentElement!.parentElement!;

    const tall = (px: number | null) => {
      root.current!.style.height = px === null ? '' : `${px.toFixed(1)}px`;
      pane.style.minHeight = px === null ? '' : `${px.toFixed(1)}px`;
    };

    tall(null);
    grid.goal = root.current!.offsetHeight;

    if (quiet) {
      grid.tall = grid.goal;
      grid.vt = 0;
    } else if (Math.abs(grid.tall - grid.goal) > 0.5) tall(grid.tall);

    const full = Math.min(W, pane.clientWidth); // all the way is as far as you can see, also when the table can be scrolled

    const paint = () => {
      const round = (x: number) => (rtl ? W - x : x).toFixed(1);
      let text = '';
      let value = '';
      let letter = '';
      const end = grid.order.length - 1;

      /* A line lies under every row that is in front of its own. */
      const over = [...grid.rows.values()].map((row, i) => ({
        r: row,
        i,
        z: row.y > 2 ? 2 : row.y < -2 ? 1 : 0,
      }));

      const moves = over.some((entry) => entry.r.y);

      grid.order.forEach((key, i) => {
        const row = grid.rows.get(key)!;
        const Y = row.top + row.h + row.y - 0.5;
        const z = over[i].z;

        if (
          moves &&
          over.some(
            (entry) =>
              entry.r !== row &&
              (entry.z > z || (entry.z === z && entry.i > i)) &&
              Y > entry.r.top + entry.r.y + 1 &&
              Y < entry.r.top + entry.r.h + entry.r.y - 1.5,
          )
        )
          return;

        if (i < end || room)
          text += `M${round(0)} ${Y.toFixed(1)}Q${round(W / 2)} ${(Y + 2 * row.bow).toFixed(2)} ${round(W)} ${Y.toFixed(1)}`;

        const p = Math.min(1, Math.abs(row.part));
        if (p < 0.002) return;
        const t0 = EDGE / W;
        const t1 = t0 + (p * (full - 2 * EDGE)) / W;
        const short = (t: number) => (Y + 4 * row.bow * t * (1 - t)).toFixed(2);
        const d = `M${round(t0 * W)} ${short(t0)}Q${round(((t0 + t1) / 2) * W)} ${(Y + 2 * row.bow * (t0 * (1 - t1) + t1 * (1 - t0))).toFixed(2)} ${round(t1 * W)} ${short(t1)}`;

        if (row.part < 0) letter += d;
        else value += d;
      });

      for (const otherGone of grid.left)
        text += `M${round(0)} ${(otherGone.bottom - 0.5).toFixed(1)}H${round(W * Math.min(1, otherGone.k * 1.6))}`;

      hair.current!.setAttribute('d', text);
      ink.current!.setAttribute('d', value);
      less.current!.setAttribute('d', letter);
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.04, grid.last ? (ms - grid.last) / 1000 : 0.016) * feel().pace;
      grid.last = ms;
      let busy = false;
      const soft = 1 - 0.5 * feel().bounce;

      for (const row of grid.rows.values()) {
        if (!row.y && !row.v && !row.bow && !row.vb && !row.vp && row.part === row.to) {
          row.wait = 0;
          continue;
        }

        if (row.wait > 0) {
          row.wait -= dt;
          busy = true;
          if (row.y) row.el.style.transform = `translateY(${row.y.toFixed(2)}px)`;
          continue;
        }

        for (let left = dt; left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          row.v += (-row.y * 210 - row.v * 25 * soft) * h;
          row.y += row.v * h;
          const pull = Math.max(-11, Math.min(11, -row.v * 0.012));
          row.vb += ((pull - row.bow) * 900 - row.vb * 17 * soft) * h;
          row.bow += row.vb * h;
          row.vp += ((row.to - row.part) * 150 - row.vp * 22) * h;
          row.part += row.vp * h;
        }

        if (
          Math.abs(row.y) < 0.15 &&
          Math.abs(row.v) < 3 &&
          Math.abs(row.bow) < 0.06 &&
          Math.abs(row.vb) < 2 &&
          Math.abs(row.to - row.part) < 0.001
        ) {
          Object.assign(row, { y: 0, v: 0, bow: 0, vb: 0, part: row.to, vp: 0 });
          row.el.style.transform = row.el.style.zIndex = '';
          continue;
        }

        busy = true;
        const tilt = Math.max(-5, Math.min(5, row.v * 0.005)) / Math.max(200, W);
        row.el.style.transform = `translateY(${row.y.toFixed(2)}px) rotate(${tilt.toFixed(5)}rad)`;
        row.el.style.zIndex = row.y > 2 ? '2' : row.y < -2 ? '1' : '';
      }

      grid.left = grid.left.filter((candidate) => {
        candidate.k -= dt / 0.3;

        if (candidate.k <= 0) {
          candidate.box.remove();
          return false;
        }

        busy = true;
        const flat = Math.max(0, (candidate.k - 0.45) / 0.55);
        candidate.box.style.transform = `scaleY(${(flat * flat).toFixed(3)})`;
        return true;
      });

      for (let left = dt; left > 0; left -= 0.004) {
        const h = Math.min(left, 0.004);
        grid.vt += ((grid.goal - grid.tall) * 210 - grid.vt * 27) * h;
        grid.tall += grid.vt * h;
      }

      if (Math.abs(grid.goal - grid.tall) < 0.4 && Math.abs(grid.vt) < 4) {
        grid.tall = grid.goal;
        grid.vt = 0;
        tall(null);
      } else {
        busy = true;
        tall(grid.tall);
      }

      paint();

      if (busy) grid.raf = requestAnimationFrame(frame);
      else {
        grid.raf = 0;
        grid.last = 0;
      }
    };

    for (const row of grid.rows.values())
      row.el.style.transform = row.y ? `translateY(${row.y.toFixed(2)}px)` : '';

    paint();
    root.current!.dataset.live = '';
    grid.begun = true;
    grid.last = 0;
    cancelAnimationFrame(grid.raf);
    grid.raf = quiet ? 0 : requestAnimationFrame(frame);

    if (quiet) {
      grid.left.forEach((otherGone) => otherGone.box.remove());
      grid.left = [];
    }

    return () => {
      cancelAnimationFrame(grid.raf);
      grid.raf = 0;
    };
  }, [keys.join('\n'), parts?.map((part) => part.toFixed(4)).join(), calm, w, rtl, by, room]);

  return { root, table, body, gone, hair, ink, less };
}
