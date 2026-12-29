/** Digits, five dots wide and seven high. */
const DIGITS = [
  '01110 11011 10001 10001 10001 11011 01110',
  '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00110 01000 10000 11111',
  '11110 00001 00001 01110 00001 00001 11110',
  '10001 10001 10001 11111 00001 00001 00001',
  '11111 10000 11110 00001 00001 10001 01110',
  '01110 10000 11110 10001 10001 10001 01110',
  '11111 00001 00010 00100 00100 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110',
  '01110 10001 10001 01111 00001 00001 01110',
].map((digit) => digit.split(' '));

/** Always the same numbers after the same beginning, so that the server and the page draw the same maze. */
function numbers(seed: string) {
  let a = 2166136261;
  for (const letter of seed) a = Math.imul(a ^ letter.codePointAt(0)!, 16777619);

  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Up, right, down, left. */
export const WAYS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

export type Plan = {
  w: number;
  h: number;
  /** For every cell, the ways that are open, as bits: 1 up, 2 right, 4 down, 8 left. */
  open: Uint8Array;
  start: number;
  /** The cells at the lower edge that lead out. */
  exits: number[];
  /** The walls around the digits, all the others, and the ground of the digits. */
  dark: string;
  light: string;
  ground: string;
};

/** One cell is one unit. `fine` is how many cells wide a stroke of a digit is. */
export function layMaze(text: string, seed: string, count: number, fine: 1 | 2): Plan {
  const digits = [...text].filter((letter) => letter >= '0' && letter <= '9').slice(0, 4);
  const list = digits.length ? digits : ['4', '0', '4'];
  const edge = 2;
  const w = list.length * 5 * fine + (list.length - 1) * fine + edge * 2;
  const h = 7 * fine + edge * 2;
  const next = numbers(`${seed}/${fine}/${list.join('')}`);

  const inside = (x: number, y: number) => {
    const u = Math.floor((x - edge) / fine);
    const v = Math.floor((y - edge) / fine);
    return u >= 0 && v >= 0 && v < 7 && DIGITS[+list[Math.floor(u / 6)]]?.[v]?.[u % 6] === '1';
  };

  const open = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  /* The middle of the digit in the middle. */
  const start = Math.floor(h / 2) * w + Math.floor(w / 2);
  const way = [start];
  seen[start] = 1;

  while (way.length) {
    /* Mostly on from where it is, sometimes from somewhere before: long ways, and not too few turnings. */
    const i = next() < 0.86 ? way.length - 1 : Math.floor(next() * way.length);
    const cell = way[i];
    const x = cell % w;
    const y = (cell - x) / w;
    const ways: number[] = [];

    WAYS.forEach(([dx, dy], d) => {
      const [nx, ny] = [x + dx, y + dy];
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny * w + nx]) ways.push(d);
    });

    if (!ways.length) {
      way.splice(i, 1);
      continue;
    }

    const d = ways[Math.floor(next() * ways.length)];
    const to = cell + WAYS[d][0] + WAYS[d][1] * w;
    open[cell] |= 1 << d;
    open[to] |= 1 << ((d + 2) % 4);
    seen[to] = 1;
    way.push(to);
  }

  const exits = Array.from({ length: count }, (_, i) => (h - 1) * w + Math.floor(((i + 0.5) * w) / count));

  /* Walls in one piece as far as they go. */
  const walls = { dark: '', light: '' };

  const line = (across: boolean, row: number, long: number, kind: (i: number) => 'dark' | 'light' | '') => {
    let from = 0;
    let was: 'dark' | 'light' | '' = '';

    for (let i = 0; i <= long; i++) {
      const now = i < long ? kind(i) : '';
      if (now === was) continue;
      if (was) walls[was] += across ? `M${from} ${row}H${i}` : `M${row} ${from}V${i}`;
      from = i;
      was = now;
    }
  };

  for (let y = 0; y <= h; y++)
    line(true, y, w, (x) => {
      const below = y * w + x;
      if (y === h ? exits.includes((h - 1) * w + x) : y && open[below] & 1) return '';
      return inside(x, y) || inside(x, y - 1) ? 'dark' : 'light';
    });

  for (let x = 0; x <= w; x++)
    line(false, x, h, (y) => {
      if (x && x < w && open[y * w + x] & 8) return '';
      return inside(x, y) || inside(x - 1, y) ? 'dark' : 'light';
    });

  let ground = '';

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const from = x;
      while (inside(x + 1, y)) x++;
      ground += `M${from} ${y}H${x + 1}V${y + 1}H${from}Z`;
    }

  return { w, h, open, start, exits, dark: walls.dark, light: walls.light, ground };
}

/** The way from one cell to another. There is only one. */
export function routeTo({ w, open, start }: Plan, to: number, from = start) {
  const before = new Int32Array(open.length).fill(-1);
  before[from] = from;
  const queue = [from];

  for (const cell of queue) {
    if (cell === to) break;

    WAYS.forEach(([dx, dy], d) => {
      const other = cell + dx + dy * w;
      if (!(open[cell] & (1 << d)) || before[other] >= 0) return;
      before[other] = cell;
      queue.push(other);
    });
  }

  const route = [to];
  while (route[0] !== from) route.unshift(before[route[0]]);
  return route;
}
