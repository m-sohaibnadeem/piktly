/**
 * The leaves that stand behind the glass. They are drawn once, in black on nothing, and the glass does the rest. Red has
 * those that lean on it, and green those that stand further back.
 */
export const LEAVES = 1024;

type Point = [number, number];

const on = (a: Point, b: Point, c: Point, t: number): Point => [
  a[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + c[0] * t * t,
  a[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + c[1] * t * t,
];

/** One frond of a palm: a stem that bends under its weight, and a leaf on both sides of it at every step. */
function frond(pen: CanvasRenderingContext2D, from: Point, over: Point, to: Point, wide: number) {
  const steps = 26;
  pen.beginPath();
  pen.moveTo(...from);
  pen.quadraticCurveTo(...over, ...to);
  pen.lineWidth = 5;
  pen.stroke();

  for (let i = 3; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = on(from, over, to, t);
    const [ax, ay] = on(from, over, to, Math.min(1, t + 0.02));
    const [bx, by] = on(from, over, to, t - 0.02);
    const way = Math.atan2(ay - by, ax - bx);
    const long = wide * Math.sin(Math.PI * (0.12 + t * 0.8)) ** 0.7;

    for (const side of [-1, 1]) {
      const angle = way + side * (1.02 - t * 0.55);
      const tip: Point = [x + Math.cos(angle) * long, y + Math.sin(angle) * long + long * 0.2];
      const thick = 5 + long * 0.052;
      const nx = -Math.sin(angle) * thick;
      const ny = Math.cos(angle) * thick;
      const mx = x + (tip[0] - x) * 0.45;
      const my = y + (tip[1] - y) * 0.36;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(mx + nx, my + ny, ...tip);
      pen.quadraticCurveTo(mx - nx, my - ny, x, y);
      pen.fill();
    }
  }
}

/** One large leaf with a point, on a stem of its own. */
function blade(pen: CanvasRenderingContext2D, from: Point, way: number, long: number, wide: number) {
  pen.save();
  pen.translate(...from);
  pen.rotate(way);
  pen.lineWidth = 7;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.quadraticCurveTo(long * 0.3, long * 0.05, long * 0.5, 0);
  pen.stroke();
  pen.beginPath();
  pen.moveTo(long * 0.38, 0);
  pen.bezierCurveTo(long * 0.5, -wide, long * 0.86, -wide * 0.86, long * 1.12, 0);
  pen.bezierCurveTo(long * 0.86, wide * 0.86, long * 0.5, wide, long * 0.38, 0);
  pen.fill();
  pen.restore();
}

export function leaves(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = LEAVES;
  const pen = canvas.getContext('2d')!;
  pen.globalCompositeOperation = 'lighter';
  pen.lineCap = 'round';

  const ink = (colour: string) => {
    pen.fillStyle = pen.strokeStyle = colour;
  };

  ink('#0f0');
  frond(pen, [180, 1060], [250, 420], [640, 300], 210);
  frond(pen, [820, 1080], [900, 560], [560, 330], 190);
  blade(pen, [470, 1050], -1.45, 520, 130);
  frond(pen, [1060, 860], [900, 330], [1010, 60], 170);

  ink('#f00');
  frond(pen, [-30, 1040], [40, 560], [330, 560], 230);
  frond(pen, [1050, 1050], [900, 660], [690, 800], 200);
  blade(pen, [300, 1070], -1.05, 330, 92);
  blade(pen, [720, 1080], -1.9, 300, 84);
  blade(pen, [1040, 560], -2.75, 250, 62);
  return canvas;
}
