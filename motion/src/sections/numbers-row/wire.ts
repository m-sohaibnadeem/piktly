/** Figures bent out of one wire, drawn for Piktly. The ground is at 22, on a height of 24. */
type Glyph = {
  /** How wide. */
  w: number;
  /** From the ground, and back to it. */
  d: string;
};

export const FIGURES: Record<string, Glyph> = {
  0: { w: 15, d: 'M0 22H7.5C11.7 22 13.4 17.4 13.4 12S11.7 2 7.5 2S1.6 6.6 1.6 12S3.3 22 7.5 22H15' },
  1: { w: 10, d: 'M0 22H6.6V2L1.8 5.8L6.6 2V22H10' },
  2: {
    w: 15,
    d: 'M0 22H1.9C1.9 15 12.6 13.4 12.6 7.3C12.6 4.1 10.4 2 7.3 2S2 4.2 2 7.6C2 4.2 4.2 2 7.3 2S12.6 4.1 12.6 7.3C12.6 13.4 1.9 15 1.9 22H15',
  },
  3: {
    w: 15,
    d: 'M0 22H7.1C10.8 22 13.2 19.6 13.2 16.4S10.8 11.2 7.6 11.2H6.4H7.6C10.4 11.2 12.4 9.4 12.4 6.6S10.3 2 7.2 2C4.8 2 3 3.1 2.2 5.2C3 3.1 4.8 2 7.2 2C10.3 2 12.4 3.8 12.4 6.6S10.4 11.2 7.6 11.2C10.8 11.2 13.2 13.2 13.2 16.4S10.8 22 7.1 22C4.4 22 2.3 20.6 1.6 18.2C2.3 20.6 4.4 22 7.1 22H15',
  },
  4: { w: 15.4, d: 'M0 22H10.2V2L1.4 16.6H14H10.2V22H15.4' },
  5: {
    w: 15,
    d: 'M0 22H7C10.8 22 13.4 19.3 13.4 15.4S10.9 9.2 7.6 9.2C5.6 9.2 4 9.9 2.9 11.2L3.9 2H12.2H3.9L2.9 11.2C4 9.9 5.6 9.2 7.6 9.2C10.9 9.2 13.4 11.5 13.4 15.4S10.8 22 7 22C4.4 22 2.3 20.7 1.6 18.4C2.3 20.7 4.4 22 7 22H15',
  },
  6: {
    w: 15,
    d: 'M0 22H7.5C3.9 22 1.6 19.4 1.6 15.6C1.6 10 5.6 4.6 11 2C5.6 4.6 1.6 10 1.6 15.6C1.6 12 4 9.4 7.5 9.4S13.4 12 13.4 15.6S11.1 22 7.5 22H15',
  },
  7: { w: 14, d: 'M0 22H4.9L12.4 2H1.8H12.4L4.9 22H14' },
  8: {
    w: 15,
    d: 'M0 22H7.5C11.2 22 13.4 19.8 13.4 16.8C13.4 13.6 10.8 12 7.5 11.2C4.6 10.4 2.6 9.2 2.6 6.6S4.6 2 7.5 2S12.4 4 12.4 6.6S10.4 10.4 7.5 11.2C4.2 12 1.6 13.6 1.6 16.8S3.8 22 7.5 22H15',
  },
  9: {
    w: 15,
    d: 'M0 22H4C9.4 19.4 13.4 14 13.4 8.4C13.4 4.6 11.1 2 7.5 2S1.6 4.6 1.6 8.4S3.9 14.6 7.5 14.6S13.4 12 13.4 8.4C13.4 14 9.4 19.4 4 22H15',
  },
  '%': {
    w: 20,
    d: 'M0 22H4.4L15.4 2C12.6 4 9.4 3.2 8 2.9C7.2 2.3 6.3 2 5.3 2C3.1 2 1.5 3.8 1.5 6.2S3.1 10.4 5.3 10.4S9.1 8.6 9.1 6.2C9.1 4.8 8.7 3.6 8 2.9C9.4 3.2 12.6 4 15.4 2L4.4 22H14.7C12.5 22 10.9 20.2 10.9 17.8S12.5 13.6 14.7 13.6S18.5 15.4 18.5 17.8S16.9 22 14.7 22H20',
  },
  $: {
    w: 15,
    d: 'M0 22H7.5V0V3.4C10 3.4 11.9 4.5 12.8 6.6C11.9 4.5 10 3.4 7.5 3.4C4.6 3.4 2.6 4.9 2.6 7.3C2.6 12.9 12.9 10.9 12.9 16.3C12.9 18.8 10.8 20.4 7.5 20.4C4.8 20.4 2.7 19.2 1.9 16.8C2.7 19.2 4.8 20.4 7.5 20.4V22H15',
  },
  '€': {
    w: 15.6,
    d: 'M0 22H9.2C5.4 22 3.4 18.6 3.2 14.4H10H1.2H3.2C3.1 12.8 3.1 11.2 3.2 9.6H1.2H10.8H3.2C3.4 5.4 5.4 2 9.2 2C11.3 2 12.9 2.9 14 4.6C12.9 2.9 11.3 2 9.2 2C5.4 2 3.4 5.4 3.2 9.6C3.1 11.2 3.1 12.8 3.2 14.4C3.4 18.6 5.4 22 9.2 22C11.3 22 12.9 21.1 14 19.4C12.9 21.1 11.3 22 9.2 22H15.6',
  },
  '£': {
    w: 15,
    d: 'M0 22H2C3.9 20.9 4.9 19 4.9 16.4V12.4H1.8H9.6H4.9V7C4.9 4 6.5 2 9 2C11 2 12.4 3.2 12.8 5.6C12.4 3.2 11 2 9 2C6.5 2 4.9 4 4.9 7V16.4C4.9 19 3.9 20.9 2 22H15',
  },
  k: { w: 12.4, d: 'M0 22H2.4V2V16.4L9.8 8.6L5.6 13L10.8 22H12.4' },
  K: { w: 14.4, d: 'M0 22H2.4V2V14.2L12.2 2L6.2 9.5L12.8 22H14.4' },
  M: { w: 18.6, d: 'M0 22H2.4L3 2L9.3 14.6L15.6 2L16.2 22H18.6' },
  B: {
    w: 14.6,
    d: 'M0 22H2.4V2H7.2C9.9 2 11.6 3.6 11.6 6.4S9.9 11 7.2 11H2.4H7.6C10.8 11 13 13 13 16.4S10.8 22 7.6 22H2.4H14.6',
  },
  '+': { w: 14, d: 'M0 22H1.4C4.6 22 7 20.4 7 17V13H1.6H12.4H7V7.4V17C7 20.4 9.4 22 12.6 22H14' },
  '×': { w: 13, d: 'M0 22H1.8L11 10.6L6.4 16.3L1.8 10.6L11.2 22H13' },
  x: { w: 13, d: 'M0 22H1.8L11 10.6L6.4 16.3L1.8 10.6L11.2 22H13' },
  '.': { w: 5.8, d: 'M0 22H2.9C2.2 22 1.9 21.5 1.9 21S2.3 20 2.9 20S3.9 20.4 3.9 21S3.5 22 2.9 22H5.8' },
  ',': { w: 5.8, d: 'M0 22H3.4L1.5 26.6L3.4 22H5.8' },
  '’': { w: 5.4, d: 'M0 22H5.4' },
  ' ': { w: 6, d: 'M0 22H6' },
  '-': { w: 11, d: 'M0 22H11' },
};

export const SPACE = 1.4;
const known = (text: string) => [...text].every((letter) => letter in FIGURES);

/** What can be written with the wire, and what has to stand beside it as small letters. */
export function spell(before: string, number: string, after: string) {
  const text = known(before) ? before : '';
  const value = after && known(after.trim()) ? after.trim() : '';
  return { run: text + number + value, lead: text ? '' : before.trim(), tail: value ? '' : after.trim() };
}

export const widthOf = (run: string) =>
  [...run].reduce((x, letter) => x + (FIGURES[letter] ?? FIGURES[' ']).w + SPACE, -SPACE);

/** The whole run as one path, for the page before any script has run. */
export const pathOf = (run: string) => {
  let x = 0;
  let d = '';

  for (const letter of run) {
    const glyph = FIGURES[letter] ?? FIGURES[' '];
    const pts = flat(glyph.d);
    d += pts.map(([a, b], i) => `${!d && !i ? 'M' : 'L'}${+(x + a).toFixed(2)} ${+b.toFixed(2)}`).join('');
    x += glyph.w + SPACE;
  }

  return d;
};

const kept = new Map<string, [number, number][]>();

/** A path as points: every corner is one of them, so that nothing gets blunt. */
export function flat(d: string, steps = 16): [number, number][] {
  const have = kept.get(d);
  if (have) return have;
  const out: [number, number][] = [];
  let x = 0;
  let y = 0;
  let cx = 0;
  let cy = 0;

  for (const [, letter, rest] of d.matchAll(/([MHVLCS])([^MHVLCS]*)/g)) {
    const values = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4 }[letter]!;

    for (let i = 0; i < values.length; i += size) {
      const list = values.slice(i, i + size);

      if (letter === 'M' || letter === 'L' || letter === 'H' || letter === 'V') {
        const nx = letter === 'V' ? x : list[0];
        const ny = letter === 'H' ? y : letter === 'V' ? list[0] : list[1];
        const k = letter === 'M' ? 1 : Math.max(1, Math.round(Math.hypot(nx - x, ny - y) / 1.2));
        for (let j = 1; j <= k; j++) out.push([x + ((nx - x) * j) / k, y + ((ny - y) * j) / k]);
        x = cx = nx;
        y = cy = ny;
        continue;
      }

      const [ax, ay, bx, by, ex, ey] = letter === 'C' ? list : [2 * x - cx, 2 * y - cy, ...list];

      for (let j = 1; j <= steps; j++) {
        const t = j / steps;
        const m = 1 - t;

        out.push([
          m * m * m * x + 3 * m * m * t * ax + 3 * m * t * t * bx + t * t * t * ex,
          m * m * m * y + 3 * m * m * t * ay + 3 * m * t * t * by + t * t * t * ey,
        ]);
      }

      cx = bx;
      cy = by;
      x = ex;
      y = ey;
    }
  }

  kept.set(d, out);
  return out;
}

/** A curve through every value that never goes beyond them, so that it does not show what was not there. */
export function curve(values: number[]) {
  const count = values.length;
  const list = values.slice(1).map((value, i) => value - values[i]);

  const otherValues = values.map((_, i) =>
    i === 0
      ? (list[0] ?? 0)
      : i === count - 1
        ? (list[count - 2] ?? 0)
        : list[i - 1] * list[i] <= 0
          ? 0
          : (2 * list[i - 1] * list[i]) / (list[i - 1] + list[i]),
  );

  return (u: number) => {
    if (count < 2) return values[0] ?? 0;
    const x = Math.max(0, Math.min(1, u)) * (count - 1);
    const i = Math.min(count - 2, Math.floor(x));
    const t = x - i;
    const t2 = t * t;
    const t3 = t2 * t;

    return (
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * otherValues[i] +
      (3 * t2 - 2 * t3) * values[i + 1] +
      (t3 - t2) * otherValues[i + 1]
    );
  };
}
