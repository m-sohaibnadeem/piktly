/** A cat in one colour. It walks on four legs, leaps, and sits down with its tail around its feet. */
export type Pose = {
  x: number;
  y: number;
  size: number;
  dir: 1 | -1;
  /** 0 on its feet, 1 sitting. */
  sit: number;
  /** How far through a step. */
  step: number;
  /** How fast it goes, 0 to 1. */
  go: number;
  tilt: number;
  /** In the air, 0 to 1 through the leap. */
  air: number;
  t: number;
  /** Where it looks, from -1 to 1 beside it, up is negative. */
  look: { x: number; y: number };
  blink: number;
  /** The head comes round to you. */
  face: number;
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function drawCat(context: CanvasRenderingContext2D, pose: Pose, ink: string) {
  const s = pose.sit;
  const leap = pose.air > 0 && pose.air < 1 ? Math.sin(Math.PI * pose.air) : 0;
  const bob = Math.sin(pose.step * 2) * 0.5 * pose.go;
  const breath = Math.sin(pose.t * 1.7) * 0.25 * s;
  const hip = { x: mix(-9, -3.5, s) - leap * 2, y: mix(-11.4, -5.4, s) + bob + leap * 1.5 };
  const chest = { x: mix(7.5, 2.6, s) + leap * 2, y: mix(-11.8, -13, s) - bob - leap * 2.4 - breath };

  const head = {
    x: mix(14.2, 4.6, s) + pose.look.x * 1.5 + leap * 2,
    y: mix(-17, -20.6, s) + pose.look.y * 1.6 - leap * 2 - breath,
  };

  const body = () => {
    context.lineCap = context.lineJoin = 'round';
    const back = mix(-1.4, -2, s);

    /* tail */
    const sway = Math.sin(pose.t * 1.9) * mix(2.6, 1.5, s);

    context.lineWidth = 2.7;
    context.beginPath();
    context.moveTo(hip.x - 1, hip.y);

    if (s < 0.5) {
      const k = 1 - s * 2;

      context.bezierCurveTo(
        hip.x - 8,
        hip.y + mix(3, 1, k),
        hip.x - 8 - leap * 6,
        hip.y - 11 * k + leap * 9,
        hip.x - 13 - sway - leap * 4,
        hip.y - 13 * k + leap * 11,
      );
    } else {
      const k = (s - 0.5) * 2;

      context.bezierCurveTo(
        hip.x - 8,
        hip.y + 4.5,
        hip.x - 5 * k,
        -0.4,
        mix(hip.x - 13, 7.5 + sway * 0.6, k),
        -1.2 - Math.max(0, sway) * 1.2 * k,
      );
    }

    context.stroke();
    context.lineWidth = mix(9.6, 11.4, s);
    context.beginPath();
    context.moveTo(hip.x + s, hip.y);

    context.quadraticCurveTo(
      (hip.x + chest.x) / 2 - s * 2.5,
      (hip.y + chest.y) / 2 + back,
      chest.x,
      chest.y + s * 2,
    );

    context.stroke();
    context.lineWidth = mix(6.6, 7.4, s);
    context.beginPath();
    context.moveTo(chest.x, chest.y);
    context.lineTo(head.x - 0.8, head.y + 1.6);
    context.stroke();

    /* legs */
    context.lineWidth = 2.9;

    const leg = (x: number, y: number, phase: number, fore: boolean) => {
      const a = pose.step + phase;
      const reach = 5.6 * pose.go;
      let fx = x + Math.cos(a) * reach;
      let fy = -Math.max(0, Math.sin(a)) * 3.4 * pose.go;

      if (leap) {
        fx = x + (fore ? 8 : -9) * leap;
        fy = -2 - leap * 2.5;
      }

      if (s > 0) {
        fx = mix(fx, fore ? chest.x + 1.6 + (phase > 2 ? 2 : 0) : -1 + (phase > 2 ? 2.4 : 0), s);
        fy = mix(fy, 0, s);
      }

      const kx = (x + fx) / 2 + (fore ? 1.2 : -1.6) * (1 - s);
      const ky = (y + fy) / 2;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(kx, ky, fx, fy - 1.3);
      context.stroke();
    };

    leg(hip.x - 1, hip.y + 2, 0, false);
    leg(hip.x + 1.6, hip.y + 2, Math.PI, false);
    leg(chest.x - 1, chest.y + 2, Math.PI * 1.5, true);
    leg(chest.x + 1.2, chest.y + 2, Math.PI / 2, true);

    /* head */
    context.beginPath();

    context.ellipse(head.x, head.y, 5.5, 4.8, 0, 0, 7);
    context.fill();
    const f = pose.face;

    for (const e of [-1, 1]) {
      const x = head.x + mix(e < 0 ? -3.2 : 1.4, e * 3.3, f);
      const flick = e > 0 && Math.sin(pose.t * 0.9) > 0.985 ? 1 : 0;
      context.beginPath();
      context.moveTo(x - 2.5, head.y - 2.6);
      context.lineTo(x + e * 0.9 * f + flick, head.y - 9.4 + flick);
      context.lineTo(x + 2.5, head.y - 2.6);
      context.closePath();
      context.fill();
    }

    if (f < 0.7) {
      context.beginPath();
      context.ellipse(head.x + 4.4 * (1 - f), head.y + 1.6, 2.3, 1.9, 0, 0, 7);
      context.fill();
    }
  };

  context.save();
  context.translate(pose.x, pose.y);
  context.scale(pose.dir * pose.size, pose.size);
  context.rotate(pose.tilt * pose.dir);

  /* It stands out from what is behind it. */
  context.save();

  context.globalCompositeOperation = 'destination-out';
  context.shadowColor = '#000';

  for (const [x, y] of [
    [-1.6, 0],
    [1.6, 0],
    [0, -1.6],
    [1, -1.2],
    [-1, -1.2],
  ]) {
    context.save();
    context.translate(x, y);
    context.strokeStyle = context.fillStyle = '#000';
    body();
    context.restore();
  }

  context.restore();
  context.strokeStyle = context.fillStyle = ink;
  body();

  if (pose.blink > 0.08) {
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = '#000';
    const f = pose.face;

    for (const e of f > 0.5 ? [-1, 1] : [1]) {
      context.beginPath();

      context.ellipse(
        head.x + mix(2, e * 2.2, f) + pose.look.x * 0.6,
        head.y - 0.2 + pose.look.y * 0.5,
        0.95,
        1.25 * pose.blink,
        0,
        0,
        7,
      );

      context.fill();
    }
  }

  context.restore();
}
