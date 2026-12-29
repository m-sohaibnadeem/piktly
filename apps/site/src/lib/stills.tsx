/* Three small views in pen lines, for pictures that need no file. */
const W = 480;
const H = 320;
const line = (n: number, f: (i: number, x: number) => number) =>
  Array.from(
    { length: n },
    (_, i) => 'M' + Array.from({ length: 41 }, (_, k) => `${k * 12} ${f(i, k * 12).toFixed(1)}`).join('L'),
  );
const Still = ({ d, sun, tone }: { d: string[]; sun?: [number, number, number]; tone: string }) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    style={{ background: tone }}
  >
    {sun && <circle cx={sun[0]} cy={sun[1]} r={sun[2]} fill="light-dark(#ee5a36, #ffe2b0)" />}
    <path
      d={d.join('')}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity=".75"
    />
  </svg>
);
export const HorizonStill = () => (
  <Still
    tone="light-dark(#fbeed3, #38321f)"
    sun={[330, 128, 34]}
    d={line(17, (i, x) => 176 + i * 9 + Math.sin(x / 58 + i * 0.5) * (22 - i))}
  />
);
export const SeaStill = () => (
  <Still
    tone="light-dark(#dfe8f6, #1c2636)"
    sun={[120, 96, 15]}
    d={line(20, (i, x) => 150 + i * 9 + Math.sin(x / (22 + i * 3) + i * 1.7) * (2 + i * 0.55))}
  />
);
export const MapStill = () => (
  <Still
    tone="light-dark(#e2efe0, #1d2d22)"
    d={Array.from(
      { length: 13 },
      (_, i) =>
        'M' +
        Array.from({ length: 61 }, (_, k) => {
          const a = (k / 60) * Math.PI * 2;
          const r = 14 + i * 21;
          return `${(215 + Math.cos(a) * r * (1.25 + 0.16 * Math.sin(a * 3 + i * 0.18))).toFixed(1)} ${(150 + Math.sin(a) * r * (0.86 + 0.14 * Math.cos(a * 2 + 1))).toFixed(1)}`;
        }).join('L') +
        'Z',
    )}
  />
);
