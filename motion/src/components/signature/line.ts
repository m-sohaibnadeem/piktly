/**
 * A signature made of the name itself: tall letters get a tall loop, g and y go below the line, and it ends
 * with a sweep.
 */
export type Dot = { x: number; y: number };

type P = readonly [number, number];

const SMALL: P[] = [
  [0.42, 0.5],
  [0.4, 0.98],
  [0.14, 0.76],
  [0.24, 0.12],
  [0.6, 0.06],
];

const HUMP: P[] = [
  [0.16, 0.86],
  [0.34, 0.92],
  [0.42, 0.14],
  [0.62, 0.05],
];

const TALL: P[] = [
  [0.48, 1.4],
  [0.42, 2.25],
  [0.2, 1.85],
  [0.26, 0.25],
  [0.6, 0.05],
];

const LOW: P[] = [
  [0.3, 0.88],
  [0.4, 0.2],
  [0.26, -1.05],
  [0.02, -1.1],
  [0.14, -0.5],
  [0.64, 0.1],
];

/* Three kinds of capitals: round ones, ones with a stem, and ones with peaks. */
const ROUND: P[] = [
  [0.75, 1.95],
  [0.5, 2.3],
  [0.02, 1.3],
  [0.2, 0.05],
  [0.72, 0.1],
  [1.05, 0.45],
];

const STEM: P[] = [
  [-0.05, 1.75],
  [0.35, 2.45],
  [0.55, 2.1],
  [0.3, 0.6],
  [0.02, 0],
  [0.4, -0.12],
  [1.05, 0.4],
];

const PEAK: P[] = [
  [0, 0.05],
  [0.42, 2.2],
  [0.5, 1.9],
  [0.5, 0.35],
  [0.95, 2.15],
  [1.02, 1.7],
  [1.02, 0.12],
  [1.35, 0.35],
];

const LOOPS: P[] = [
  [0.1, 1.5],
  [0.3, 2.35],
  [0.34, 1.2],
  [0.2, 0.05],
  [0.36, 1.9],
  [0.9, 2.2],
  [0.8, 1.2],
  [0.45, 1.05],
  [1.08, 0.15],
];

const capital = (line: string) =>
  /[acegoqsu]/.test(line) ? ROUND : /[mnvwxyzh]/.test(line) ? PEAK : /[bdpr]/.test(line) ? LOOPS : STEM;

export function signature(name: string, w: number, h: number, rtl = false): Dot[] {
  const letters = [...(name.trim() || 'x')].slice(0, 16);
  const pts: Dot[] = [{ x: -0.25, y: 0.5 }];
  let x = 0;
  let start = true;

  for (const letter of letters) {
    if (/\s/.test(letter)) {
      x += 0.35;
      start = true;
      continue;
    }

    const low = letter.toLowerCase();
    const charCode = low.charCodeAt(0);

    const shape = start
      ? capital(low)
      : /[bdfhklt]/.test(low)
        ? TALL
        : /[gjpqyz]/.test(low)
          ? LOW
          : /[imnruvwx]/.test(low)
            ? HUMP
            : /[a-z]/.test(low)
              ? SMALL
              : [SMALL, HUMP, TALL, LOW][charCode % 4];

    const k = 0.9 + ((charCode * 37) % 23) / 100;
    for (const [a, b] of shape) pts.push({ x: x + a, y: b * (start ? 1 : k) });
    x += start ? shape[shape.length - 1][0] : 0.6;
    start = false;
  }

  /* The sweep goes back under the name, and out again. */
  pts.push(
    { x: x + 0.7, y: 0.5 },
    { x: x + 0.9, y: -0.35 },
    { x: x * 0.5, y: -0.85 },
    { x: x * 0.12, y: -0.95 },
    { x: x * 0.4, y: -1.15 },
    { x: x + 1.5, y: -0.55 },
  );

  const all: Dot[] = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const [dot, otherDot, nextDot, thisDot] = [
      pts[Math.max(0, i - 1)],
      pts[i],
      pts[i + 1],
      pts[Math.min(pts.length - 1, i + 2)],
    ];

    for (let j = 0; j < 9; j++) {
      const t = j / 9;

      const f = (p: number, q: number, r: number, s: number) =>
        0.5 *
        (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);

      all.push({
        x: f(dot.x, otherDot.x, nextDot.x, thisDot.x),
        y: f(dot.y, otherDot.y, nextDot.y, thisDot.y),
      });
    }
  }

  all.push(pts[pts.length - 1]);
  for (const dot of all) dot.x += dot.y * 0.24;
  const x0 = Math.min(...all.map((dot) => dot.x));
  const x1 = Math.max(...all.map((dot) => dot.x));
  const s = Math.min((w - 6) / (x1 - x0), h / 3.7);

  return all.map((dot) => ({
    x: rtl ? w - 3 - (dot.x - x0) * s : 3 + (dot.x - x0) * s,
    y: h * 0.67 - dot.y * s,
  }));
}

/** So many points along a line, all as far from one another. */
export function along(line: Dot[], count: number): Dot[] {
  const sums = [0];

  for (let i = 1; i < line.length; i++)
    sums.push(sums[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));

  const all = sums[sums.length - 1] || 1;
  const out: Dot[] = [];
  let j = 0;

  for (let i = 0; i < count; i++) {
    const s = (all * i) / (count - 1);
    while (j < line.length - 2 && sums[j + 1] < s) j++;
    const k = Math.max(0, Math.min(1, (s - sums[j]) / (sums[j + 1] - sums[j] || 1)));

    out.push({
      x: line[j].x + (line[j + 1].x - line[j].x) * k,
      y: line[j].y + (line[j + 1].y - line[j].y) * k,
    });
  }

  return out;
}

export const long = (dots: Dot[]) =>
  dots.reduce((sum, dot, i) => (i ? sum + Math.hypot(dot.x - dots[i - 1].x, dot.y - dots[i - 1].y) : 0), 0);

export const pathOf = (dots: Dot[]) =>
  dots.reduce((result, dot, i) => {
    if (!i) return `M${dot.x.toFixed(1)} ${dot.y.toFixed(1)}`;
    const nextPoint = dots[i + 1];

    return nextPoint
      ? `${result}Q${dot.x.toFixed(1)} ${dot.y.toFixed(1)} ${((dot.x + nextPoint.x) / 2).toFixed(1)} ${((dot.y + nextPoint.y) / 2).toFixed(1)}`
      : `${result}L${dot.x.toFixed(1)} ${dot.y.toFixed(1)}`;
  }, '');
