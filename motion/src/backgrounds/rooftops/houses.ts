/** One house, drawn with a pen. Everything is measured from its left foot, up is negative. */
export type Window_ = {
  x: number;
  y: number;
  w: number;
  h: number;
  arch?: boolean;
  round?: boolean;
  seen: boolean;
  lit: number;
  on: number;
  v: number;
};

export type House = {
  x: number;
  y: number;
  s: number;
  w: number;
  h: number;
  r: number;
  d: number;
  row: number;
  flip: boolean;
  kind: Kind;
  roof: number;
  wall: number;
  wins: Window_[];
  pipe: { x: number; y: number } | null;
  smoke: number;
  vane: boolean;
  seed: number;
  up: number;
  vu: number;
  wait: number;
  lift: number;
  vl: number;
  hop: number;
  vh: number;
  paper?: HTMLCanvasElement;
  ink?: HTMLCanvasElement;
};

export type Kind = 'gable' | 'eaves' | 'steps' | 'round' | 'tower';
type P = [number, number];
type C = CanvasRenderingContext2D;
export const PAD = 16;
export const HEAD = 46;
const LEAN = 0.32;

export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function build(kind: Kind, w: number, floors: number, row: number, any: () => number): House {
  const tower = kind === 'tower';
  const h = tower ? 150 + floors * 12 : 14 + floors * 25;

  const r = tower
    ? 74
    : kind === 'eaves'
      ? 26 + any() * 14
      : kind === 'round'
        ? w * 0.42
        : w * (0.46 + any() * 0.22);

  const d = tower ? 13 : kind === 'eaves' ? 0 : 12 + any() * 16;
  const wins: Window_[] = [];

  const add = (x: number, y: number, ww: number, hh: number, box: Partial<Window_> = {}) =>
    wins.push({ x, y, w: ww, h: hh, seen: true, lit: 0, on: 0, v: 0, ...box });

  const cols = Math.max(2, Math.round((w - 8) / 19));
  const arch = any() < 0.22;
  const ww = any() < 0.3 ? 7.5 : 9;

  if (tower) {
    for (let i = 0; i < 4; i++) add(w / 2 - 3.5, -h + 52 + i * 26, 7, 13, { arch: true });
  } else
    for (let i = 0; i < floors; i++)
      for (let j = 0; j < cols; j++) {
        const gap = w / cols;
        add(gap * (j + 0.5) - ww / 2, -h + 9 + i * 25, ww, 13.5, { arch });
      }

  if (kind === 'gable' && w > 50) add(w / 2 - 4, -h - r * 0.42, 8, 8, { round: true });
  if (kind === 'steps' || kind === 'round') {
    add(w / 2 - 4, -h - r * 0.42, 8, 12, { arch: true });

    if (w > 62) {
      add(w / 2 - 18, -h - r * 0.16 - 3, 7, 10, { arch: true });
      add(w / 2 + 11, -h - r * 0.16 - 3, 7, 10, { arch: true });
    }
  }

  if (kind === 'eaves') {
    const n = w > 84 ? 2 : 1;
    for (let i = 0; i < n; i++) add((w * (i + 0.5)) / n - 4, -h - r * 0.62, 8, 10);
  }

  const pipe =
    tower || any() < 0.35
      ? null
      : kind === 'eaves'
        ? { x: any() < 0.5 ? 18 : w - 22, y: -h - r - 9 }
        : { x: w * 0.5 + d * 0.55, y: -h - r - LEAN * d * 0.55 - 7 };

  return {
    x: 0,
    y: 0,
    s: 1,
    w,
    h,
    r,
    d,
    row,
    flip: false,
    kind,
    roof: Math.floor(any() * 4),
    wall: Math.floor(any() * 5),
    wins,
    pipe,
    smoke: pipe && any() < 0.4 ? any() * 6 + 0.5 : 0,
    vane: kind === 'steps' || tower,
    seed: any() * 1e9,
    up: 0,
    vu: 0,
    wait: 0,
    lift: 0,
    vl: 0,
    hop: 0,
    vh: 0,
  };
}

/** How high the roof is there, from its foot, or 0 beside it. */
export function top(house: House, at: number) {
  const x = house.flip ? house.w + house.d - at : at;
  const { w, h, r, d, kind } = house;

  if (kind === 'eaves') {
    const e = r * 0.55;
    if (x < -4 || x > w + 4) return 0;
    return h + r * Math.max(0, Math.min(1, (x + 4) / (e + 4), (w + 4 - x) / (e + 4)));
  }

  if (x < 0 || x > w + d) return 0;
  const m = w / 2;

  if (kind === 'steps') {
    const n = 4;
    const k = Math.floor((1 - Math.abs(x - m) / m) * (n + 0.5));
    const front = x <= w ? h + (r * Math.min(n, k + 0.5)) / n : 0;
    const back = x > m ? h + r * 0.8 * (1 - (x - m - d) / m) + LEAN * d : 0;
    return Math.max(front, x > m + d ? back : 0, h);
  }

  if (kind === 'round') {
    const front = x <= w ? h + r * Math.sqrt(Math.max(0, 1 - ((x - m) / m) ** 2)) : 0;
    return Math.max(front, h);
  }

  if (x <= m) return h + (r * x) / m;
  if (x <= m + d) return h + r + LEAN * (x - m);
  return h + LEAN * d + r * (1 - (x - m - d) / m);
}

const path = (context: C, points: P[]) => {
  context.beginPath();
  points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
};

const front = (house: House): P[] => {
  const { w, h, r, kind } = house;
  const m = w / 2;

  if (kind === 'eaves')
    return [
      [0, 0],
      [0, -h],
      [w, -h],
      [w, 0],
    ];

  if (kind === 'steps') {
    const n = 4;
    const points: P[] = [[0, 0]];

    for (let i = 0; i < n; i++) {
      const x = (m * i) / (n + 0.5);
      const y = -h - (r * (i + 0.5)) / n;
      points.push([x, y], [(m * (i + 1)) / (n + 0.5), y]);
    }

    const list = points.slice(1);
    points.push([(m * n) / (n + 0.5), -h - r], [w - (m * n) / (n + 0.5), -h - r]);
    for (const [x, y] of list.reverse()) points.push([w - x, y]);
    points.push([w, 0]);
    return points;
  }

  if (kind === 'round') {
    const points: P[] = [
      [0, 0],
      [0, -h],
      [2.5, -h],
    ];

    for (let i = 0; i <= 26; i++) {
      const a = Math.PI * (1 - i / 26);
      const k = 1 - 0.1 * Math.abs(Math.sin(a * 3));
      points.push([m + Math.cos(a) * (m - 2.5) * k, -h - Math.sin(a) * r]);
    }

    points.push([w - 2.5, -h], [w, -h], [w, 0]);
    return points;
  }

  return [
    [0, 0],
    [0, -h],
    [m, -h - r],
    [w, -h],
    [w, 0],
  ];
};

const roofOf = (house: House): P[] => {
  const { w, h, r, d, kind } = house;
  const m = w / 2;
  const e = r * 0.55;

  if (kind === 'eaves')
    return [
      [-4, -h],
      [e, -h - r],
      [w - e, -h - r],
      [w + 4, -h],
    ];

  const k = kind === 'steps' || kind === 'round' ? 0.8 : 1;

  return [
    [m, -h - r * k],
    [m + d, -h - r * k - LEAN * d],
    [w + d, -h - LEAN * d],
    [w, -h],
  ];
};

const sideOf = (house: House): P[] => {
  const { w, h, d } = house;

  return [
    [w, 0],
    [w, -h],
    [w + d, -h - LEAN * d],
    [w + d, -LEAN * d],
  ];
};

/** Lines inside a shape. */
const hatch = (context: C, points: P[], turn: number, gap: number, wide: number) => {
  context.save();
  path(context, points);
  context.clip();
  const values = points.map((item) => item[0]);
  const list = points.map((item) => item[1]);
  const x = (Math.min(...values) + Math.max(...values)) / 2;
  const y = (Math.min(...list) + Math.max(...list)) / 2;
  const distance = Math.hypot(Math.max(...values) - x, Math.max(...list) - y) + 2;
  context.translate(x, y);
  context.rotate(turn);
  context.lineWidth = wide;
  context.beginPath();

  for (let i = -distance; i < distance; i += gap) {
    context.moveTo(-distance, i);
    context.lineTo(distance, i);
  }

  context.stroke();
  context.restore();
};

const tiles = (context: C, points: P[], wide: number) => {
  context.save();
  path(context, points);
  context.clip();
  const values = points.map((item) => item[0]);
  const list = points.map((item) => item[1]);
  const x0 = Math.min(...values) - 8;
  const x1 = Math.max(...values) + 8;
  const y0 = Math.min(...list);
  const y1 = Math.max(...list);
  context.lineWidth = wide;
  context.beginPath();
  let k = 0;

  for (let y = y1; y > y0 - 8; y -= 5.4) {
    k++;

    for (let x = x0 + (k % 2 ? 0 : 3.6); x < x1; x += 7.2) {
      context.moveTo(x, y - 4.6);
      context.bezierCurveTo(x + 0.6, y + 1, x + 6.6, y + 1, x + 7.2, y - 4.6);
    }
  }

  context.stroke();
  context.restore();
};

/** Draws it twice: once as a piece of paper that hides what is behind it, and once in ink. */
export function draw(house: House, ink: string, dpr: number, night: boolean) {
  const any = dice(house.seed);
  const W = house.w + house.d + PAD * 2;
  const H = house.h + house.r + LEAN * house.d + HEAD;
  const k = house.s * dpr;

  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(W * k);
    canvas.height = Math.ceil(H * k);
    const context = canvas.getContext('2d')!;
    context.scale(k, k);
    context.translate(house.flip ? W - PAD : PAD, H);
    if (house.flip) context.scale(-1, 1);
    context.lineJoin = context.lineCap = 'round';
    return [canvas, context] as const;
  };

  const points = front(house);
  const roof = roofOf(house);
  const side = house.d ? sideOf(house) : null;
  const [paper, ctx] = make();
  ctx.fillStyle = ctx.strokeStyle = '#000';
  const pipe = house.pipe;
  const lw = 1.25 / house.s;
  ctx.lineWidth = lw;

  for (const list of [side, roof, points])
    if (list) {
      path(ctx, list);
      ctx.fill();
      ctx.stroke();
    }

  if (pipe) ctx.fillRect(pipe.x, pipe.y - 4, 8, 22);
  const [sheet, otherContext] = make();
  otherContext.strokeStyle = otherContext.fillStyle = ink;
  const solid = house.roof === 0;
  const fine = 0.85 / house.s;

  if (pipe) {
    otherContext.lineWidth = lw;
    otherContext.strokeRect(pipe.x, pipe.y, 8, 18);
    otherContext.fillRect(pipe.x - 1.4, pipe.y - 3, 10.8, 3.4);
    otherContext.lineWidth = fine;
    otherContext.beginPath();

    for (let i = 1; i < 4; i++) {
      otherContext.moveTo(pipe.x + 5, pipe.y + i * 3.6);
      otherContext.lineTo(pipe.x + 8, pipe.y + i * 3.6);
    }

    otherContext.stroke();
  }

  if (side) {
    hatch(otherContext, side, Math.PI / 2, night ? 3.4 : 2.5, fine * 1.1);
    otherContext.lineWidth = lw;
    path(otherContext, side);
    otherContext.stroke();
  }

  if (solid && !night) {
    path(otherContext, roof);
    otherContext.fill();
    otherContext.save();
    otherContext.globalCompositeOperation = 'destination-out';
    otherContext.globalAlpha = 0.5;
    tiles(otherContext, roof, fine);
    otherContext.restore();
  } else if (solid) hatch(otherContext, roof, -LEAN, 2.1, fine * 1.25);
  else if (house.roof === 1) tiles(otherContext, roof, fine);
  else if (house.roof === 2)
    hatch(
      otherContext,
      roof,
      house.kind === 'eaves' ? Math.PI / 2 : Math.atan2(house.r, house.w / 2),
      3.3,
      fine,
    );
  else hatch(otherContext, roof, house.kind === 'eaves' ? 0 : -Math.atan(LEAN), 3.2, fine);

  otherContext.lineWidth = lw;
  path(otherContext, roof);
  otherContext.stroke();

  /* The front: paper first, so nothing of the roof shows through. */
  otherContext.save();

  otherContext.globalCompositeOperation = 'destination-out';
  path(otherContext, points);
  otherContext.fill();
  otherContext.restore();

  if (house.kind === 'tower') {
    const list: P[] = [
      [-3, -house.h],
      [house.w / 2, -house.h - house.r],
      [house.w + 3, -house.h],
    ];

    path(ctx, list);
    ctx.fill();
    otherContext.save();
    otherContext.globalCompositeOperation = 'destination-out';
    path(otherContext, list);
    otherContext.fill();
    otherContext.restore();

    if (night) hatch(otherContext, list, 0.5, 2.3, fine * 1.2);
    else {
      path(otherContext, [
        [house.w / 2, -house.h],
        [house.w / 2, -house.h - house.r],
        [house.w + 3, -house.h],
      ]);

      otherContext.fill();
      hatch(otherContext, list, 0, 4.4, fine);
    }

    path(otherContext, list);
    otherContext.stroke();
  }

  if (house.wall === 1) {
    otherContext.lineWidth = fine;
    otherContext.beginPath();

    for (let i = 0; i < house.w * house.h * 0.009; i++) {
      const x = 4 + any() * (house.w - 14);
      const y = -any() * (house.h - 4);
      otherContext.moveTo(x, y);
      otherContext.lineTo(x + 3 + any() * 3, y);
    }

    otherContext.stroke();
  } else if (house.wall === 2 && house.kind !== 'tower') {
    otherContext.lineWidth = 1.9 / Math.max(0.8, house.s);
    otherContext.beginPath();

    for (let y = -house.h; y < 0; y += 25) {
      otherContext.moveTo(0, y);
      otherContext.lineTo(house.w, y);
    }

    const n = Math.max(2, Math.round((house.w - 8) / 19));

    for (let i = 1; i < n; i++) {
      otherContext.moveTo((house.w * i) / n, -house.h);
      otherContext.lineTo((house.w * i) / n, 0);
    }

    otherContext.stroke();
  } else if (house.wall === 3) {
    otherContext.globalAlpha = 0.55;
    hatch(otherContext, points, 0, 5, fine);
    otherContext.globalAlpha = 1;
  }

  otherContext.lineWidth = lw * 1.12;
  path(otherContext, points);
  otherContext.stroke();

  if (house.kind !== 'eaves' && house.kind !== 'gable' && house.wall !== 2) {
    otherContext.lineWidth = lw;
    otherContext.beginPath();
    otherContext.moveTo(-1.5, -house.h);
    otherContext.lineTo(house.w + 1.5, -house.h);
    otherContext.stroke();
  }

  if (house.kind === 'eaves') {
    otherContext.lineWidth = lw * 1.6;
    otherContext.beginPath();
    otherContext.moveTo(-5, -house.h);
    otherContext.lineTo(house.w + 5, -house.h);
    otherContext.stroke();
  }

  if (house.kind === 'gable') {
    otherContext.lineWidth = lw * 1.9;
    otherContext.beginPath();
    otherContext.moveTo(-3.5, -house.h + 3.5 * (house.r / (house.w / 2)));
    otherContext.lineTo(house.w / 2, -house.h - house.r - 0.5);
    otherContext.lineTo(house.w + 3, -house.h + 3 * (house.r / (house.w / 2)));
    otherContext.stroke();
  }

  const shut = house.wall === 0 && any() < 0.6;

  for (const [i, pane] of house.wins.entries()) {
    const up = house.kind === 'eaves' && pane.y < -house.h;

    if (up) {
      /* A window in the roof has a little roof of its own. */
      const list: P[] = [
        [pane.x - 3, pane.y + pane.h + 2],
        [pane.x - 3, pane.y - 1],
        [pane.x + pane.w / 2, pane.y - 8],
        [pane.x + pane.w + 3, pane.y - 1],
        [pane.x + pane.w + 3, pane.y + pane.h + 2],
      ];

      path(ctx, list);
      ctx.fill();
      otherContext.save();
      otherContext.globalCompositeOperation = 'destination-out';
      path(otherContext, list);
      otherContext.fill();
      otherContext.restore();
      otherContext.lineWidth = lw;
      path(otherContext, list);
      otherContext.stroke();
    }

    glass(otherContext, pane);
    otherContext.save();
    otherContext.globalCompositeOperation = 'destination-out';
    otherContext.fill();
    otherContext.restore();
    otherContext.lineWidth = lw;
    otherContext.stroke();
    otherContext.lineWidth = fine;
    otherContext.beginPath();
    otherContext.moveTo(pane.x + pane.w / 2, pane.y);
    otherContext.lineTo(pane.x + pane.w / 2, pane.y + pane.h);
    const bar = pane.y + pane.h * (pane.round ? 0.5 : 0.38);
    otherContext.moveTo(pane.x, bar);
    otherContext.lineTo(pane.x + pane.w, bar);
    otherContext.stroke();

    if (!pane.round && !up) {
      otherContext.lineWidth = lw * 1.3;
      otherContext.beginPath();
      otherContext.moveTo(pane.x - 1.8, pane.y + pane.h + 1);
      otherContext.lineTo(pane.x + pane.w + 1.8, pane.y + pane.h + 1);
      otherContext.stroke();

      if (shut && pane.y >= -house.h) {
        otherContext.fillRect(pane.x - 4.6, pane.y, 3.4, pane.h);
        otherContext.fillRect(pane.x + pane.w + 1.2, pane.y, 3.4, pane.h);
      } else if (pane.y >= -house.h && (i * 7 + Math.floor(house.seed)) % 11 === 0) {
        /* Flowers. */
        otherContext.lineWidth = fine;

        otherContext.beginPath();

        for (let j = 0; j < 5; j++) {
          const x = pane.x - 0.5 + (j * (pane.w + 1)) / 4;
          otherContext.moveTo(x + 1.1, pane.y + pane.h - 1.8 - (j % 2) * 1.5);
          otherContext.arc(x, pane.y + pane.h - 1.8 - (j % 2) * 1.5, 1.1, 0, 7);
        }

        otherContext.fill();
      }
    }
  }

  if (house.vane) {
    const x = house.w / 2;
    const y = -house.h - house.r;
    otherContext.lineWidth = lw;
    otherContext.beginPath();
    otherContext.moveTo(x, y);
    otherContext.lineTo(x, y - 13);
    otherContext.moveTo(x - 5, y - 9);
    otherContext.lineTo(x + 6, y - 9);
    otherContext.lineTo(x + 3.4, y - 11.2);
    otherContext.moveTo(x + 6, y - 9);
    otherContext.lineTo(x + 3.4, y - 6.8);
    otherContext.stroke();
    otherContext.beginPath();
    otherContext.arc(x, y - 1.5, 1.9, 0, 7);
    otherContext.fill();
  }

  if (house.kind === 'tower') {
    otherContext.beginPath();
    otherContext.arc(house.w / 2, -house.h + 24, 14, 0, 7);
    otherContext.save();
    otherContext.globalCompositeOperation = 'destination-out';
    otherContext.fill();
    otherContext.restore();
    otherContext.lineWidth = lw * 1.4;
    otherContext.stroke();
    otherContext.lineWidth = fine * 1.2;
    otherContext.beginPath();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const l = i % 3 ? 11.6 : 10.2;
      otherContext.moveTo(house.w / 2 + Math.sin(a) * 12.8, -house.h + 24 - Math.cos(a) * 12.8);
      otherContext.lineTo(house.w / 2 + Math.sin(a) * l, -house.h + 24 - Math.cos(a) * l);
    }

    otherContext.stroke();
    otherContext.lineWidth = lw;
    otherContext.beginPath();
    otherContext.moveTo(-2, -house.h + 44);
    otherContext.lineTo(house.w + 2, -house.h + 44);
    otherContext.stroke();
  }

  house.paper = paper;
  house.ink = sheet;
}

export const glass = (context: C, pane: Window_) => {
  context.beginPath();

  if (pane.round) context.arc(pane.x + pane.w / 2, pane.y + pane.h / 2, pane.w / 2, 0, 7);
  else if (pane.arch) {
    context.moveTo(pane.x, pane.y + pane.h);
    context.lineTo(pane.x, pane.y + pane.w / 2);
    context.arc(pane.x + pane.w / 2, pane.y + pane.w / 2, pane.w / 2, Math.PI, 0);
    context.lineTo(pane.x + pane.w, pane.y + pane.h);
    context.closePath();
  } else context.rect(pane.x, pane.y, pane.w, pane.h);
};
