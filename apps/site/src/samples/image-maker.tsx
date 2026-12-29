import { useKnobs } from '@/lib/knobs';
import { useEffect, useState } from 'react';
import { ImageMaker } from '~/components/image-maker/image-maker';
import { wait } from '@/lib/wait';

/* A stand-in for your model: a lighthouse at dusk, drawn right here. */
function dusk(n: number) {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 720;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 520);
  const [a, b, d] = [
    ['#26345f', '#8a6fa0', '#f3b58a'],
    ['#123048', '#3f8d92', '#f6d9a0'],
    ['#3a2a52', '#c0617a', '#ffcf8f'],
  ][n % 3];
  sky.addColorStop(0, a);
  sky.addColorStop(0.65, b);
  sky.addColorStop(1, d);
  g.fillStyle = sky;
  g.fillRect(0, 0, 960, 720);
  g.fillStyle = 'rgb(255 244 214 / .9)';
  g.beginPath();
  g.arc(250 + n * 90, 430, 34, 0, 7);
  g.fill();
  g.fillStyle = a;
  g.fillRect(0, 520, 960, 200);
  g.fillStyle = 'rgb(255 214 160 / .22)';
  for (let i = 0; i < 22; i++)
    g.fillRect(200 + n * 90 + Math.sin(i * 7) * (12 + i * 3), 528 + i * 8, 100 - i * 2, 2.5);
  const beam = g.createLinearGradient(690, 0, 0, 0);
  beam.addColorStop(0, 'rgb(255 236 170 / .75)');
  beam.addColorStop(1, 'rgb(255 236 170 / 0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(690, 232);
  g.lineTo(0, 90);
  g.lineTo(0, 330);
  g.fill();
  g.fillStyle = '#1b2034';
  g.beginPath();
  g.moveTo(520, 720);
  g.quadraticCurveTo(620, 540, 720, 545);
  g.quadraticCurveTo(860, 548, 960, 640);
  g.lineTo(960, 720);
  g.fill();
  g.fillStyle = '#f4ece0';
  g.beginPath();
  g.moveTo(664, 560);
  g.lineTo(676, 258);
  g.lineTo(712, 258);
  g.lineTo(726, 560);
  g.fill();
  g.fillStyle = '#b5453c';
  for (const y of [310, 410, 510]) g.fillRect(669 - (y - 310) / 30, y, 52 + (y - 310) / 15, 38);
  g.fillStyle = '#1b2034';
  g.fillRect(666, 246, 56, 12);
  g.fillRect(676, 206, 36, 5);
  g.beginPath();
  g.moveTo(672, 208);
  g.lineTo(694, 184);
  g.lineTo(716, 208);
  g.fill();
  g.fillStyle = '#ffe9a8';
  g.fillRect(680, 212, 28, 34);
  return c.toDataURL('image/jpeg', 0.9);
}
let n = 0;
export default () => {
  const k = useKnobs();
  const [here, set] = useState(false);
  useEffect(() => set(true), []);
  return (
    <div className="center" style={{ minHeight: 380 }}>
      {here && (
        <ImageMaker
          prompt="A lighthouse at dusk, its lamp just lit"
          auto={false}
          make={async (_p, { onProgress }) => {
            for (let i = 1; i <= 8; i++) {
              await wait(320);
              onProgress?.(i / 8);
            }
            return dusk(n++);
          }}
          {...k}
        />
      )}
    </div>
  );
};
