/**
 * An owl on a branch, seen from the front. Its feet are at 0, 0. It turns its head after you, and lays it on
 * one side to listen.
 */
export type Owl = {
  x: number;
  y: number;
  size: number;
  /** Where it looks, from -1 to 1. */
  look: { x: number; y: number };
  /** How far its head is laid over, in radians. */
  tilt: number;
  /** 1 is open, 0 is shut. */
  eyes: number;
  /** How far it has puffed itself up. */
  puff: number;
  /** How much of it is there. */
  up: number;
};

export function drawOwl(
  context: CanvasRenderingContext2D,
  owl: Owl,
  ink: string,
  glow: string,
  night: boolean,
) {
  context.save();
  context.translate(owl.x, owl.y);
  const s = owl.size * Math.min(1.06, owl.up);
  context.scale(s, s);
  context.lineCap = context.lineJoin = 'round';
  const wide = 1 + owl.puff * 0.16;

  const erase = (callback: () => void) => {
    context.globalCompositeOperation = 'destination-out';
    context.globalAlpha = 1;
    context.beginPath();
    callback();
    context.fill();
    context.globalCompositeOperation = 'source-over';
  };

  context.strokeStyle = context.fillStyle = ink;

  const body = () => {
    context.moveTo(0, -1);
    context.bezierCurveTo(-15 * wide, 0, -18 * wide, -20, -13 * wide, -34);
    context.lineTo(13 * wide, -34);
    context.bezierCurveTo(18 * wide, -20, 15 * wide, 0, 0, -1);
  };

  erase(body);
  context.lineWidth = 1.5;
  context.beginPath();
  body();
  context.stroke();

  /* Wings, and small marks on its breast. */
  context.lineWidth = 1.15;

  context.beginPath();

  for (const a of [-1, 1]) {
    context.moveTo(a * 13.4 * wide, -33);
    context.bezierCurveTo(a * 9.4 * wide, -22, a * 8.6 * wide, -12, a * 11 * wide, -3.4);

    for (let i = 0; i < 6; i++) {
      const y = -29 + i * 4.3;
      context.moveTo(a * (11.6 - i * 0.35) * wide, y);
      context.lineTo(a * (15.2 - Math.abs(i - 2.4) * 0.35) * wide, y + 3.4);
    }
  }

  for (let r = 0; r < 5; r++)
    for (let i = 0; i <= 3 - (r > 3 ? 1 : 0); i++) {
      const n = 3 - (r > 3 ? 1 : 0);
      const x = (i - n / 2) * 4.2 * wide + (r % 2 ? 0 : 0.8);
      const y = -25 + r * 4.6;
      context.moveTo(x - 1.5, y);
      context.lineTo(x, y + 1.9);
      context.lineTo(x + 1.5, y);
    }

  context.stroke();
  context.lineWidth = 1.5;
  context.beginPath();

  for (const x of [-5.4, -3, 3, 5.4]) {
    context.moveTo(x, -2.4);
    context.lineTo(x * 1.06, 1.6);
  }

  context.stroke();

  /* The head. It is one with the look: the face goes where the eyes go. */
  context.translate(owl.look.x * 1.6, -37 + owl.look.y * 0.8 - owl.puff * 1.5);

  context.rotate(owl.tilt);

  const head = () => {
    context.moveTo(-15.4, -14.6);
    context.quadraticCurveTo(-8, -11.6, 0, -11.4);
    context.quadraticCurveTo(8, -11.6, 15.4, -14.6);
    context.bezierCurveTo(17, -4, 15.6, 8.6, 0, 9.4);
    context.bezierCurveTo(-15.6, 8.6, -17, -4, -15.4, -14.6);
  };

  erase(head);
  context.lineWidth = 1.5;
  context.beginPath();
  head();
  context.stroke();
  context.translate(owl.look.x * 2, owl.look.y * 1.3);
  context.lineWidth = 0.95;
  context.beginPath();

  for (const a of [-1, 1])
    for (let i = 0; i < 15; i++) {
      const t = (i / 15) * Math.PI * 2 + 0.2;
      const x = Math.cos(t);
      if (x * a < -0.72) continue;
      const y = Math.sin(t);
      context.moveTo(a * 6.2 + x * 6, -1.4 + y * 6);
      context.lineTo(a * 6.2 + x * 7.7, -1.4 + y * 7.6);
    }

  context.stroke();

  for (const a of [-1, 1]) {
    const e = Math.max(0.04, owl.eyes);

    if (night) {
      context.fillStyle = glow;
      context.globalAlpha = e;
      context.beginPath();
      context.arc(a * 6.2, -1.4, 4.4, 0, 7);
      context.fill();
      context.globalAlpha = 1;
    }

    context.lineWidth = 1.4;
    context.beginPath();
    context.ellipse(a * 6.2, -1.4, 4.6, 4.6 * e, 0, 0, 7);
    context.stroke();

    if (e > 0.3) {
      context.fillStyle = night ? '#10131c' : ink;
      context.beginPath();
      context.arc(a * 6.2 + owl.look.x * 1.5, -1.4 + owl.look.y * 1.5, 2.5, 0, 7);
      context.fill();

      if (!night) {
        context.fillStyle = glow;
        context.beginPath();
        context.arc(a * 6.2 + owl.look.x * 1.5 - 0.8, -2.3 + owl.look.y * 1.5, 0.8, 0, 7);
        context.fill();
      }
    }
  }

  context.fillStyle = ink;
  context.beginPath();
  context.moveTo(-1.7, 1.2);
  context.quadraticCurveTo(0, 0.2, 1.7, 1.2);
  context.lineTo(0, 5.4);
  context.closePath();
  context.fill();
  context.lineWidth = 1.3;
  context.beginPath();
  context.moveTo(-13.4, -12.4);
  context.quadraticCurveTo(-5, -9.4, -0.6, -2.6);
  context.moveTo(13.4, -12.4);
  context.quadraticCurveTo(5, -9.4, 0.6, -2.6);
  context.stroke();
  context.restore();
}
