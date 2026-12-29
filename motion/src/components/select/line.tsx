import { useEffect, useRef } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel } from '../../foundation/springs';

/**
 * What the line is at the moment: the arrow of the field, the same arrow upside down, a line under a word,
 * or a tick.
 */
export type Mode = 'arrow' | 'up' | 'word' | 'tick' | 'none';

type Point = [number, number];
const at = (pts: number[][]) => pts.map(([x, y]) => [x * 0.75, y * 0.75 + 13] as Point);

const ARROW = at([
  [6.75, 9.75],
  [12, 15],
  [17.25, 9.75],
]);

const points = at([
  [6.75, 14.25],
  [12, 9],
  [17.25, 14.25],
]);

const TICK = at([
  [4.75, 12.75],
  [9.75, 17.75],
  [19.25, 6.75],
]);

type Spring = { x: number; v: number; to: number };

/**
 * One line of the pen, from under a word on into the tick at the end of its row. Only a part of it is seen:
 * that part runs along it.
 */
export function Line({
  mode,
  row,
  y,
  high,
  flick,
  calm,
  rtl,
  born,
}: {
  mode: Mode;
  /** The row it is in, */
  row: string;
  /** and where that is. */
  y: number;
  high: number;
  /** Counts up when a word in a list of many was taken: it shoots over to the tick and comes back. */
  flick: number;
  calm: boolean;
  rtl: boolean;
  /** What it was before the list opened. */
  born: Mode;
}) {
  const path = useRef<SVGPathElement>(null);

  const w = useRef<{
    s: Record<'y' | 'x0' | 'x1' | 'base' | 'a' | 'b' | 'form', Spring>;
    raf: number;
    last: number;
    wide: number;
    rtl: boolean;
  } | null>(null);

  const back = useRef(0);

  const draw = () => {
    const current = w.current;
    const pathElement = path.current;
    if (!current || !pathElement) return;
    const { s: item } = current;
    const form = item.form.x;
    const wide = current.wide;

    const tail = ARROW.map((point, i) => {
      const to = form > 0 ? TICK[i] : points[i];
      const amount = Math.abs(form);
      const x = point[0] + (to[0] - point[0]) * amount;

      return [
        wide - 34 + (current.rtl ? 18 - x : x),
        item.y.x + point[1] + (to[1] - point[1]) * amount,
      ] as Point;
    });

    if (current.rtl) tail.reverse();
    const middle = item.y.x + item.base.x;
    const from: Point = [Math.max(item.x1.x + 1, wide - 92), middle];
    const [otherPoint] = tail;
    const d = Math.hypot(tail[1][0] - otherPoint[0], tail[1][1] - otherPoint[1]) || 1;
    const nextPoint: Point = [from[0] + (otherPoint[0] - from[0]) * 0.55, middle];

    const thisPoint: Point = [
      otherPoint[0] - ((tail[1][0] - otherPoint[0]) / d) * 11,
      otherPoint[1] - ((tail[1][1] - otherPoint[1]) / d) * 11,
    ];

    const wave: Point[] = [[item.x1.x, middle]];

    for (let i = 0; i <= 18; i++) {
      const share = i / 18;
      const rest = 1 - share;

      const z = (axis: 0 | 1) =>
        rest * rest * rest * from[axis] +
        3 * rest * rest * share * nextPoint[axis] +
        3 * rest * share * share * thisPoint[axis] +
        share * share * share * otherPoint[axis];

      wave.push([z(0), z(1)]);
    }

    const parts: Point[][] = [
      [
        [item.x0.x, middle],
        [item.x1.x, middle],
      ],
      wave,
      tail,
    ];

    const a = Math.max(0, Math.min(item.a.x, item.b.x));
    const b = Math.min(3, Math.max(item.a.x, item.b.x));

    if (b - a < 0.004) {
      pathElement.setAttribute('d', '');
      return;
    }

    let out = '';

    const put = (point: Point) => {
      out += `${out ? 'L' : 'M'}${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
    };

    parts.forEach((part, index) => {
      const lo = Math.max(0, a - index);
      const hi = Math.min(1, b - index);
      if (hi <= lo) return;
      const len = part.slice(1).map((point, i) => Math.hypot(point[0] - part[i][0], point[1] - part[i][1]));
      const all = len.reduce((sum, value) => sum + value, 0) || 1;
      let run = 0;

      for (let i = 0; i < len.length; i++) {
        const long = len[i] / all;
        const start = Math.max(0, (lo - run) / (long || 1));
        const end = Math.min(1, (hi - run) / (long || 1));

        if (end > start) {
          const g = (share: number): Point => [
            part[i][0] + (part[i + 1][0] - part[i][0]) * share,
            part[i][1] + (part[i + 1][1] - part[i][1]) * share,
          ];

          put(g(start));
          put(g(end));
        }

        run += long;
      }
    });

    pathElement.setAttribute('d', out);
  };

  const go = () => {
    const current = w.current!;
    if (current.raf) return;
    current.last = 0;

    const step = (ms: number) => {
      let dt = current.last ? Math.min(0.04, (ms - current.last) / 1000) : 0.012;
      current.last = ms;
      const { pace, bounce } = feel();
      let busy = false;

      for (; dt > 1e-5; dt -= 0.004) {
        const h = Math.min(dt, 0.004) * pace;
        busy = false;

        for (const key in current.s) {
          const spring = current.s[key as 'a'];

          /* The end that goes first pulls the other one along. */
          const first =
            key === 'b'
              ? current.s.b.to >= current.s.b.x
              : key === 'a'
                ? current.s.a.to < current.s.a.x
                : true;

          const stiff = key === 'a' || key === 'b' ? (first ? 420 : 200) : key === 'form' ? 420 : 620;
          const damp = 2 * Math.sqrt(stiff) * 0.92 * (1 - 0.5 * bounce);
          spring.v += ((spring.to - spring.x) * stiff - spring.v * damp) * h;
          spring.x += spring.v * h;
          if (Math.abs(spring.to - spring.x) > 0.003 || Math.abs(spring.v) > 0.03) busy = true;
        }
      }

      if (!busy)
        for (const key in current.s) {
          const spring = current.s[key as 'a'];
          spring.x = spring.to;
          spring.v = 0;
        }

      draw();
      current.raf = busy ? requestAnimationFrame(step) : 0;
    };

    current.raf = requestAnimationFrame(step);
  };

  useIsoLayoutEffect(() => {
    const lie = () => {
      const svg = path.current?.ownerSVGElement;
      if (!svg) return;
      const wide = svg.parentElement!.clientWidth;

      const element = svg.parentElement!.querySelector<HTMLElement>(
        `:scope > [data-row="${CSS.escape(row)}"]`,
      );

      let x0 = 16;
      let long = 40;

      if (element) {
        const target = element.querySelector<HTMLElement>(':scope > span')!;
        const small = element.querySelector<HTMLElement>(':scope > small');
        const otherRange = document.createRange();

        const width = (node: HTMLElement) => {
          otherRange.selectNodeContents(node);
          return Math.min(otherRange.getBoundingClientRect().width, node.clientWidth);
        };

        x0 = rtl ? wide - target.offsetLeft - target.offsetWidth : target.offsetLeft;
        long = Math.max(width(target), small ? width(small) : 0);
      }

      const range: [number, number] =
        mode === 'word'
          ? [0, 1]
          : mode === 'none'
            ? [w.current?.s.a.to ?? 0, w.current?.s.a.to ?? 0]
            : [2, 3];

      const form =
        mode === 'tick'
          ? 1
          : mode === 'up'
            ? -1
            : mode === 'word' || mode === 'none'
              ? (w.current?.s.form.x ?? 0)
              : 0;

      const to = { y, x0, x1: x0 + long, base: high - 9, a: range[0], b: range[1], form };
      const current = w.current;

      if (!current) {
        const one = (value: number): Spring => ({ x: value, v: 0, to: value });

        w.current = {
          s: {
            y: one(y),
            x0: one(x0),
            x1: one(x0 + long),
            base: one(high - 9),
            a: one(born === 'none' ? 0 : 2),
            b: one(born === 'none' ? 0 : 3),
            form: one(0),
          },
          raf: 0,
          last: 0,
          wide,
          rtl,
        };
      }

      const s = w.current!;
      s.wide = wide;
      s.rtl = rtl;

      /* Out of sight it goes to the next word without a way. */
      const hidden = Math.abs(s.s.a.x - s.s.b.x) < 0.02;

      for (const key in to) {
        const spring = s.s[key as 'a'];
        spring.to = to[key as 'a'];

        if (calm || (hidden && (key === 'y' || key === 'x0' || key === 'x1' || key === 'base'))) {
          spring.x = spring.to;
          spring.v = 0;
        }
      }

      draw();
      if (!calm) go();
    };

    lie();

    /* Rows that come in while others go out are there one frame later. */
    const frame = requestAnimationFrame(lie);

    return () => cancelAnimationFrame(frame);
  });

  const seen = useRef(flick);

  useEffect(() => {
    if (seen.current === flick || calm || !w.current) return;
    seen.current = flick;
    const { s: item } = w.current;
    item.form.x = 1;
    item.form.to = 1;
    item.b.to = 3;
    item.b.v = 9;
    go();
    clearTimeout(back.current);

    back.current = window.setTimeout(() => {
      item.b.to = item.a.to === 0 ? 1 : item.a.to;
      go();
    }, 190);
  });

  useEffect(
    () => () => {
      clearTimeout(back.current);

      if (w.current) {
        cancelAnimationFrame(w.current.raf);
        w.current.raf = 0;
      }
    },
    [],
  );

  return (
    <svg className="pkm-pick-ink" data-mode={mode} aria-hidden="true" data-rtl={rtl || undefined}>
      <path ref={path} />
    </svg>
  );
}
