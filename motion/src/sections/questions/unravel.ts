import { flatten, lengthOf, spread } from '../../foundation/path';

/** A question mark is a line with a point under it. */
const HOOK = 'M.03 -.7C.02 -.9 .13 -1.03 .29 -1.03C.45 -1.03 .56 -.91 .56 -.77C.56 -.51 .29 -.53 .29 -.27';

const FOOT = [0.29, -0.05] as const;
const STEP = 3;
const round = (x: number) => +x.toFixed(2);
const lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const ease = (u: number) =>
  u < 0.18
    ? (u * u) / 0.36 / 0.82
    : u > 0.72
      ? 1 - (((1 - u) * (1 - u)) / 0.56 / 0.82) * 0.82
      : (u - 0.09) / 0.82;

type Line = { l: number; r: number; top: number; end: number; base: number; from: number; to: number };

type Row = {
  el: HTMLElement;
  words: HTMLElement | null;
  path: SVGPathElement;
  dot: SVGCircleElement;
  xs: Float32Array;
  ys: Float32Array;
  cost: Float32Array;
  hook: number;
  lines: Line[];
  end: { r: number };
  start: number;
  u: number;
  to: 0 | 1;
  time: number;
  seen: number;
  born: number;
  hop: number;
  vh: number;
  ready: boolean;
  /** Where the mark was, seen from where it is now. */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  mx: number;
  my: number;
  /** It is thinking. */
  busy: number;
  wait: boolean;
};

let pen: CanvasRenderingContext2D | null = null;

export function createUnravel(root: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let rows: Row[] = [];
  let raf = 0;
  let last = 0;
  let t = 0;
  let rtl = false;
  let shown = false;
  let weight = 2.4;

  /** Where a letter stands on its line, and how it is made. */
  const metrics = (element: Element, sign: string) => {
    pen ??= document.createElement('canvas').getContext('2d')!;
    const style = getComputedStyle(element);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const textMetrics = pen.measureText(sign);

    return {
      up: textMetrics.fontBoundingBoxAscent,
      all: textMetrics.fontBoundingBoxAscent + textMetrics.fontBoundingBoxDescent,
      left: -textMetrics.actualBoundingBoxLeft,
      right: textMetrics.actualBoundingBoxRight,
      high: textMetrics.actualBoundingBoxAscent,
      low: textMetrics.actualBoundingBoxDescent,
      wide: textMetrics.width,
      size: parseFloat(style.fontSize),
    };
  };

  const measure = (row: Row) => {
    const rect = row.el.getBoundingClientRect();
    const mark = row.el.querySelector<HTMLElement>('[data-mark]')!;
    const box = mark.getBoundingClientRect();
    const item = metrics(mark, 'H');
    const high = item.high * 1.06;
    const turned = mark.textContent === '؟';
    const flip = turned ? -1 : 1;
    const qx = (turned ? box.right : box.left) - rect.left + flip * item.size * 0.1;
    const qy = box.top - rect.top + (box.height - item.all) / 2 + item.up;
    weight = Math.max(2, item.size * 0.085);
    const values: number[] = [];
    const list: number[] = [];
    const cost: number[] = [];

    const add = (d: string, price: number) => {
      const fine = flatten(d);
      const len = lengthOf(fine);
      const k = Math.max(1, Math.ceil(len / STEP));
      const even = spread(fine, k + 1);

      for (let i = values.length ? 1 : 0; i <= k; i++) {
        const c = cost.length ? cost[cost.length - 1] + (len / k) * price : 0;
        values.push(even[i * 2]);
        list.push(even[i * 2 + 1]);
        cost.push(c);
      }
    };

    const at = (x: number, y: number) => `${round(qx + flip * x * high)} ${round(qy + y * high)}`;

    if (row.ready && shown && !calm.matches && row.el.hasAttribute('data-asks')) {
      row.ox += row.mx - qx;
      row.oy += row.my - qy;
    }

    row.mx = qx;
    row.my = qy;

    add(
      HOOK.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, reason, value) => at(+reason, +value)),
      0,
    );

    row.hook = values.length - 1;
    const fx = qx + flip * FOOT[0] * high;
    const fy = qy + FOOT[1] * high;
    add(`M${at(0.29, -0.27)}L${round(fx)} ${round(fy)}`, 0);
    row.start = values.length - 1;
    row.lines = [];
    row.end = { r: high * 0.085 };
    const element = row.words;

    if (element) {
      const range = document.createRange();
      range.selectNodeContents(element);

      for (const bounds of range.getClientRects()) {
        if (bounds.width < 1 || bounds.height < 6) continue;
        const l = bounds.left - rect.left;
        const top = bounds.top - rect.top;
        const was = row.lines[row.lines.length - 1];

        if (
          was &&
          top < was.end - bounds.height * 0.4 &&
          bounds.bottom - rect.top > was.top + bounds.height * 0.4
        ) {
          was.l = Math.min(was.l, l);
          was.r = Math.max(was.r, l + bounds.width);
          was.top = Math.min(was.top, top);
          was.end = Math.max(was.end, bounds.bottom - rect.top);
        } else
          row.lines.push({
            l,
            r: l + bounds.width,
            top,
            end: bounds.bottom - rect.top,
            base: 0,
            from: 0,
            to: 0,
          });
      }

      const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let text: Text | null = null;
      while (walk.nextNode()) if (walk.currentNode.textContent!.trim()) text = walk.currentNode as Text;

      if (text && row.lines.length) {
        const all = text.data.trimEnd();
        const sign = all[all.length - 1];
        const otherRange = document.createRange();
        otherRange.setStart(text, all.length - 1);
        otherRange.setEnd(text, all.length);
        const bounds = otherRange.getBoundingClientRect();
        const entry = metrics(text.parentElement!, sign);
        const up = bounds.top - rect.top + (bounds.height - entry.all) / 2 + entry.up;
        const stops = sign === '.';
        const r = stops ? Math.max(2, (entry.right - entry.left) / 2 + 0.7) : entry.size * 0.1;
        const side = rtl ? -1 : 1;

        const ex = stops
          ? bounds.left - rect.left + (entry.left + entry.right) / 2
          : (rtl ? bounds.left : bounds.right) - rect.left + side * entry.size * 0.24;

        const ey = stops ? up - (entry.high - entry.low) / 2 : up - r;
        row.end.r = r;
        let px = fx;
        let py = fy;

        row.lines.forEach((L, i) => {
          L.base = Math.min(L.end - 2, L.top + entry.up + 2);
          const x0 = rtl ? L.r : L.l;
          const lastOne = i === row.lines.length - 1;
          const x1 = lastOne ? ex : rtl ? L.l : L.r;
          const y1 = lastOne ? ey : L.base;
          const dy = L.base - py;
          const away = Math.min(60, 20 + Math.abs(px - x0) * 0.1) * side;

          /* Down to the beginning of the line, the way a hand goes back, */
          add(
            `M${round(px)} ${round(py)}C${round(px + (i ? away : 0))} ${round(py + (i ? dy * 0.1 : Math.max(18, dy * 0.7)))} ${round(x0 - away)} ${round(L.base - dy * 0.25)} ${round(x0)} ${round(L.base)}`,
            i ? 0.32 : 0.6,
          );

          L.from = cost[cost.length - 1];

          /* and along it. */
          const wide = Math.abs(x1 - x0) || 1;

          add(
            `M${round(x0)} ${round(L.base)}C${round(x0 + side * wide * 0.3)} ${round(L.base)} ${round(x1 - side * Math.min(40, wide * 0.3))} ${round(L.base)} ${round(x1)} ${round(y1)}`,
            1,
          );

          L.to = cost[cost.length - 1];
          px = x1;
          py = y1;
        });
      }
    }

    row.xs = Float32Array.from(values);
    row.ys = Float32Array.from(list);
    row.cost = Float32Array.from(cost);
    row.time = row.lines.length ? lim(0.5 + cost[cost.length - 1] / 1500, 0.75, 1.55) : 0.3;
    row.ready = true;
  };

  const find = (row: Row, c: number) => {
    const values = row.cost;
    let lo = row.start;
    let hi = values.length - 1;

    while (hi - lo > 1) {
      const index = (lo + hi) >> 1;

      if (values[index] <= c) lo = index;
      else hi = index;
    }

    return lo + (values[hi] > values[lo] ? lim((c - values[lo]) / (values[hi] - values[lo]), 0, 1) : 0);
  };

  const on = (row: Row, i: number) => {
    const index = Math.min(row.xs.length - 2, Math.floor(i));
    const f = i - index;

    return [
      row.xs[index] + (row.xs[index + 1] - row.xs[index]) * f,
      row.ys[index] + (row.ys[index + 1] - row.ys[index]) * f,
    ] as const;
  };

  const draw = (row: Row) => {
    if (!row.ready) return;
    const p = row.lines.length ? lim(ease(row.u), 0, 1) : row.u;
    const all = row.cost[row.cost.length - 1];
    const c = p * all;
    const head = row.u <= 0 ? row.start : find(row, c);
    const [hx, hy] = on(row, head);
    const hop = row.hop * (1 - p);

    /* The thread: first it is the question mark, then as long as it likes to be, and in the end nothing. */
    const lead =
      row.u <= 0
        ? row.hook
        : Math.min(head, row.hook + (row.start - row.hook + (head - row.start)) * Math.min(1, row.u * 14));

    const most = 130 * Math.min(1, (1 - p) * 5);

    const tail =
      row.u <= 0
        ? row.hook * (1 - row.seen)
        : lim(lead - Math.max(most, 0), 0, lead) * (row.u >= 1 ? 1 : Math.min(1, row.u * 9));

    let d = '';

    if (lead - tail > 0.4) {
      const wave = 3.2 * Math.min(1, p * 9) * Math.min(1, (1 - p) * 4);

      /* It never leaves its own row: the edge that closes pushes it up. */
      const floor = row.el.offsetHeight - 3;

      const put = (i: number) => {
        const [x, y0] = on(row, i);
        const y = Math.min(y0, floor);
        const far = (lead - i) / Math.max(1, lead - tail);
        const still = row.busy * (1 - p);
        const turn = still * Math.sin(t * 7 - i * 0.16) * 3.4;
        d += `${d ? 'L' : 'M'}${round(x + turn)} ${round(y + Math.sin(i * 0.23 + t * 26) * wave * far + hop * 0.45 + still * Math.cos(t * 7 - i * 0.16) * 1.4)}`;
      };

      put(tail);
      for (let i = Math.ceil(tail + 0.01); i < lead; i++) put(i);
      put(lead);
    }

    row.path.setAttribute('d', d);
    row.path.style.strokeWidth = round(weight * (1 - 0.3 * Math.min(1, p * 8))) + 'px';
    const r0 = weight * 0.72;
    const grown = row.u <= 0 ? Math.min(1, row.seen * 5) : 1;
    const r = (r0 + (row.end.r - r0) * p) * grown * (1 + 0.35 * Math.sin(Math.PI * lim(p, 0, 1)));
    row.dot.setAttribute('cx', String(round(hx)));

    row.path.parentElement!.style.transform =
      row.ox || row.oy ? `translate(${round(row.ox)}px, ${round(row.oy)}px)` : '';

    row.dot.setAttribute(
      'cy',
      String(
        round(
          Math.min(
            hy + hop - row.busy * (1 - p) * Math.abs(Math.sin(t * 5.5)) * 9,
            row.u > 0 && row.u < 1 ? row.el.offsetHeight - 3 : 1e6,
          ),
        ),
      ),
    );

    row.dot.setAttribute('r', String(round(r)));
    row.dot.style.setProperty('--on', round(Math.max(row.busy, Math.min(1, row.u * 12)) * 100) + '%');
    const element = row.words;

    if (element) {
      if (row.u >= 1 || !row.lines.length)
        element.style.maskImage =
          element.style.maskPosition =
          element.style.maskSize =
          element.style.maskRepeat =
            '';
      else {
        const rect = element.getBoundingClientRect();
        const box = row.el.getBoundingClientRect();
        const wl = rect.left - box.left;
        const wt = rect.top - box.top;
        const img: string[] = [];
        const pos: string[] = [];
        const size: string[] = [];

        row.lines.forEach((L, i) => {
          const k = lim((c - L.from) / Math.max(1, L.to - L.from), 0, 1);
          const from = i ? L.top - 2 : wt;
          const to = i < row.lines.length - 1 ? row.lines[i + 1].top - 2 : L.end + 40;
          const x = (rtl ? L.r - k * (L.r - L.l) : L.l + k * (L.r - L.l)) - wl;
          const soft = 34;

          if (k <= 0) img.push('linear-gradient(transparent, transparent)');
          else if (k >= 1 && c > L.to + 20) img.push('linear-gradient(#000, #000)');
          else
            img.push(
              rtl
                ? `linear-gradient(90deg, transparent ${round(x)}px, #000 ${round(x + soft)}px)`
                : `linear-gradient(90deg, #000 ${round(x - soft)}px, transparent ${round(x)}px)`,
            );

          pos.push(`0 ${round(from - wt)}px`);
          size.push(`100% ${round(to - from + 0.5)}px`);
        });

        element.style.maskImage = img.join(',');
        element.style.maskPosition = pos.join(',');
        element.style.maskSize = size.join(',');
        element.style.maskRepeat = 'no-repeat';
      }
    }
  };

  const step = (dt: number) => {
    t += dt;
    let busy = false;

    rows.forEach((row) => {
      if (row.u !== row.to) {
        row.u = row.to
          ? Math.min(1, row.u + dt / row.time)
          : Math.max(0, row.u - dt / Math.max(0.4, row.time * 0.45));

        if (row.u === 0) row.vh = -110;
        busy = true;
      }

      if (shown && row.seen < 1) {
        if (t > row.born) row.seen = Math.min(1, row.seen + dt / 0.5);
        busy = true;
      }

      if (row.wait || row.busy) {
        row.busy = lim(row.busy + (row.wait ? dt : -dt) / 0.3, 0, 1);
        busy = true;
      }

      if (row.ox || row.oy) {
        row.vx += (-row.ox * 420 - row.vx * 27) * dt;
        row.vy += (-row.oy * 420 - row.vy * 27) * dt;
        row.ox += row.vx * dt;
        row.oy += row.vy * dt;

        if (Math.abs(row.ox) + Math.abs(row.oy) < 0.05 && Math.abs(row.vx) + Math.abs(row.vy) < 2)
          row.ox = row.oy = row.vx = row.vy = 0;

        busy = true;
      }

      if (row.hop || row.vh) {
        row.vh += (-row.hop * 900 - row.vh * 17) * dt;
        row.hop += row.vh * dt;
        if (Math.abs(row.hop) < 0.03 && Math.abs(row.vh) < 1) row.hop = row.vh = 0;
        busy = true;
      }
    });

    return busy;
  };

  const frame = (ms: number) => {
    raf = 0;
    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;
    let more = dt < 1e-5;
    for (; dt > 1e-6; dt -= 0.006) more = step(Math.min(dt, 0.006));
    rows.forEach(draw);

    if (more) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const go = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    fit() {
      rtl = getComputedStyle(root).direction === 'rtl';
      const els = [...root.querySelectorAll<HTMLElement>('[data-one]')];

      rows = els.map(
        (element, i) =>
          rows.find((row) => row.el === element) ?? {
            el: element,
            words: element.querySelector<HTMLElement>('[data-words]'),
            path: element.querySelector<SVGPathElement>('[data-thread] path')!,
            dot: element.querySelector<SVGCircleElement>('[data-thread] circle')!,
            xs: new Float32Array(),
            ys: new Float32Array(),
            cost: new Float32Array(),
            hook: 0,
            start: 0,
            lines: [],
            end: { r: 2 },
            u: 0,
            to: 0,
            time: 1,
            seen: shown ? 1 : 0,
            born: i,
            hop: 0,
            vh: 0,
            ready: false,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            mx: 0,
            my: 0,
            busy: 0,
            wait: false,
          },
      );

      rows.forEach(measure);
      rows.forEach(draw);
      if (rows.some((row) => row.ox || row.oy)) go();
    },

    /** Which ones are answered. */
    set(open: (i: number) => boolean, now = false) {
      rows.forEach((row, i) => {
        row.to = open(i) ? 1 : 0;
        if (now || calm.matches) row.u = row.to;
      });

      if (now || calm.matches) rows.forEach(draw);
      else go();
    },

    show(now: boolean) {
      if (shown) return;
      shown = true;

      rows.forEach((row, i) => {
        if (now || calm.matches) row.seen = 1;
        row.born = t + 0.12 + i * 0.09;
      });

      if (now || calm.matches) rows.forEach(draw);
      else go();
    },

    /** These ones are waiting for an answer. */
    wait(is: (i: number) => boolean) {
      rows.forEach((row, i) => {
        row.wait = is(i) && !calm.matches;
        if (calm.matches) row.busy = is(i) ? 1 : 0;
      });

      if (calm.matches) rows.forEach(draw);
      else go();
    },

    /** A hand comes near, and the point jumps. */
    hop(i: number) {
      const row = rows[i];
      if (!row || calm.matches || row.u > 0 || row.to) return;
      row.vh = -120;
      go();
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

export type Unravel = ReturnType<typeof createUnravel>;
