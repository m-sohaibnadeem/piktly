/**
 * One valley, twice: as a surveyor drew it, and on the morning you get there. Every line is worked out, so
 * both are the same place.
 */
type P = [number, number];

const WIDTH = 960;
const HEIGHT = 600;
const round = (count: number) => count.toFixed(1);

const noise = (seed: number) => {
  const v = (i: number) => {
    const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  return (x: number) => {
    const i = Math.floor(x);
    const share = x - i;
    const smooth = share * share * (3 - 2 * share);
    return v(i) * (1 - smooth) + v(i + 1) * smooth;
  };
};

type Ridge = { base: number; tall: number; wide: number; seed: number; peaks: P[]; colour: string };

const RIDGES: Ridge[] = [
  {
    base: 300,
    tall: 26,
    wide: 120,
    seed: 3,
    peaks: [
      [250, 120],
      [610, 176],
      [800, 96],
    ],
    colour: '#a9b8c9',
  },
  {
    base: 350,
    tall: 34,
    wide: 90,
    seed: 8,
    peaks: [
      [90, 130],
      [420, 72],
      [880, 168],
    ],
    colour: '#8399a8',
  },
  {
    base: 404,
    tall: 30,
    wide: 110,
    seed: 5,
    peaks: [
      [210, 62],
      [700, 88],
    ],
    colour: '#5f7f83',
  },
  {
    base: 592,
    tall: 16,
    wide: 150,
    seed: 12,
    peaks: [
      [30, 168],
      [936, 142],
    ],
    colour: '#2f5550',
  },
];

const ridge = (otherRidge: Ridge) => {
  const run = noise(otherRidge.seed);
  const call = noise(otherRidge.seed + 40);

  return (x: number) => {
    let y =
      otherRidge.base -
      run(x / otherRidge.wide) * otherRidge.tall -
      call(x / 23) * 7 * (otherRidge.base < 500 ? 1 : 0.4);

    for (const [px, tall] of otherRidge.peaks) {
      const d = Math.abs(x - px) / (tall * 1.25);
      y -= tall * Math.max(0, 1 - d) ** 1.25;
    }

    return y;
  };
};

const TOPS = RIDGES.map(ridge);

const path = (i: number) => {
  let d = `M0 ${round(TOPS[i](0))}`;
  for (let x = 6; x <= WIDTH; x += 6) d += `L${x} ${round(TOPS[i](x))}`;
  return d;
};

const SHAPES = RIDGES.map((_, i) => `${path(i)}V${HEIGHT}H0Z`);
const LINES = RIDGES.map((_, i) => path(i));

/** Where the ground falls to the right, it lies in the shade. */
const SHADE = RIDGES.map((otherRidge, i) => {
  const top = TOPS[i];
  let d = '';
  const gap = 5 + i * 0.7;

  for (let x = 4; x < WIDTH; x += gap) {
    const steep = (top(x + 10) - top(x - 6)) / 16;
    if (steep < 0.24) continue;
    const y = top(x);
    const strength = Math.min(1, (steep - 0.2) * 1.7) * (30 + i * 6) + ((x * 7) % 11);
    d += `M${round(x)} ${round(y + 2)}l${round(strength * 0.42)} ${round(strength)}`;
  }

  return d;
});

const DARK = RIDGES.map((otherRidge, i) => {
  const top = TOPS[i];
  let d = '';

  for (const [px, tall] of otherRidge.peaks) {
    if (px < 0) continue;
    const w = tall * 1.18;
    d += `M${px} ${round(top(px))}`;
    for (let x = px; x <= px + w; x += 6) d += `L${round(x)} ${round(top(x))}`;
    d += `L${round(px + w * 0.62)} ${round(top(px + w) + 6)}L${round(px + w * 0.34)} ${round(top(px) + tall * 0.62)}L${round(px + w * 0.2)} ${round(top(px) + tall * 0.7)}Z`;
  }

  return d;
});

const LAKE =
  'M330 520C410 498 560 494 668 506C742 514 792 532 748 548C690 568 450 572 366 556C308 545 286 532 330 520Z';

const TREES: [number, number, number][] = [
  [60, 470, 58],
  [92, 486, 74],
  [128, 494, 50],
  [160, 508, 66],
  [24, 482, 70],
  [820, 520, 60],
  [858, 512, 84],
  [896, 500, 62],
  [932, 498, 78],
  [204, 524, 44],
  [784, 534, 42],
];

const fir = ([x, y, h]: [number, number, number]) => {
  const w = h * 0.24;
  return `M${x} ${round(y - h)}L${round(x + w * 0.55)} ${round(y - h * 0.62)}L${round(x + w * 0.3)} ${round(y - h * 0.62)}L${round(x + w * 0.85)} ${round(y - h * 0.3)}L${round(x + w * 0.45)} ${round(y - h * 0.3)}L${round(x + w * 1.1)} ${y}H${round(x - w * 1.1)}L${round(x - w * 0.45)} ${round(y - h * 0.3)}L${round(x - w * 0.85)} ${round(y - h * 0.3)}L${round(x - w * 0.3)} ${round(y - h * 0.62)}L${round(x - w * 0.55)} ${round(y - h * 0.62)}Z`;
};

const barbs = ([x, y, h]: [number, number, number]) => {
  let d = '';

  for (let i = 1; i < 9; i++) {
    const share = i / 9;
    const w = h * 0.24 * share * 0.9;
    d += `M${round(x + w * 0.1)} ${round(y - h + h * share)}L${round(x + w)} ${round(y - h + h * share + 3)}`;
  }

  return d;
};

const PATH =
  'M618 492C590 472 556 468 562 440C568 414 526 410 538 384C550 356 504 350 522 322C545 292 560 262 572 232C584 200 598 160 608 134';

export function Valley({ drawn }: { drawn?: boolean }) {
  const ink = '#1f2824';
  const paper = '#f7f3e9';

  return drawn ? (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ aspectRatio: '8 / 5' }}
      fill={paper}
      stroke={ink}
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect width={WIDTH} height={HEIGHT} stroke="none" />
      <circle cx="744" cy="122" r="40" />
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        const radius = i % 2 ? 58 : 66;

        return (
          <path
            key={i}
            d={`M${round(744 + Math.cos(a) * 49)} ${round(122 + Math.sin(a) * 49)}L${round(744 + Math.cos(a) * radius)} ${round(122 + Math.sin(a) * radius)}`}
          />
        );
      })}
      {SHAPES.map((d, i) => (
        <g key={i}>
          <path d={d} stroke="none" />
          <path d={LINES[i]} fill="none" strokeWidth={1.3 + i * 0.25} />
          <path d={SHADE[i]} strokeWidth=".95" />
          {i === 2 && (
            <>
              <path d={LAKE} />
              <path
                d="M352 528H470M500 524H640M380 540H560M600 538H716M430 552H520M560 551H640"
                strokeWidth=".95"
              />
            </>
          )}
        </g>
      ))}
      {TREES.map((tree, i) => (
        <g key={i}>
          <path d={fir(tree)} />
          <path d={barbs(tree)} strokeWidth="1" />
        </g>
      ))}
      <g transform="translate(40 -13)">
        <path d="M556 508V482L582 464L608 482V508Z" />
        <path d="M548 487L582 463L616 487" fill="none" strokeWidth="2.2" />
        <path d="M577 508V492H588V508" />
      </g>
      <g
        fill={ink}
        stroke="none"
        style={{ font: '500 17px "Hanken Grotesk", ui-sans-serif, system-ui, sans-serif' }}
      >
        <text x="592" y="112" textAnchor="end">
          2 184
        </text>
        <text
          x="556"
          y="535"
          textAnchor="middle"
          fontStyle="italic"
          style={{ paintOrder: 'stroke' }}
          stroke={paper}
          strokeWidth="8"
        >
          Long Water
        </text>
      </g>
    </svg>
  ) : (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ aspectRatio: '8 / 5' }}
    >
      <defs>
        <linearGradient id="vly-sky" x2="0" y2="1">
          <stop stopColor="#8fb4cf" />
          <stop offset=".34" stopColor="#f3d6b8" />
          <stop offset=".56" stopColor="#f9e4c4" />
        </linearGradient>
        <linearGradient id="vly-lake" x2="0" y2="1">
          <stop stopColor="#f3d6b8" />
          <stop offset="1" stopColor="#7fa7b4" />
        </linearGradient>
        <linearGradient id="vly-mist" x2="0" y2="1">
          <stop stopColor="#fff3dc" stopOpacity="0" />
          <stop offset="1" stopColor="#fff3dc" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#vly-sky)" />
      <circle cx="744" cy="122" r="66" fill="#fff" opacity=".22" />
      <circle cx="744" cy="122" r="40" fill="#fff6e2" />
      {SHAPES.map((d, i) => (
        <g key={i}>
          <path d={d} fill={RIDGES[i].colour} />
          <path d={DARK[i]} fill="#0f2a36" opacity={0.13 + i * 0.03} />
          {i < 3 && (
            <rect
              y={RIDGES[i].base - 60}
              width={WIDTH}
              height="130"
              fill="url(#vly-mist)"
              style={{ clipPath: `path("${d}")` }}
            />
          )}
          {i === 2 && (
            <>
              <path d={LAKE} fill="url(#vly-lake)" />
              <path
                d="M600 522H700M640 531H728M660 540H706"
                stroke="#fff6e2"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity=".8"
              />
            </>
          )}
        </g>
      ))}
      <path
        d={PATH}
        fill="none"
        stroke="#ee5a36"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray=".1 10"
      />
      <circle cx="609" cy="122" r="6" fill="#ee5a36" />
      {TREES.map((tree, i) => (
        <path key={i} d={fir(tree)} fill={i % 3 ? '#1d3d38' : '#254a42'} />
      ))}
      <g transform="translate(40 -13)">
        <path d="M556 508V482L582 464L608 482V508Z" fill="#f1e7d3" />
        <path d="M582 464L608 482V508H582Z" fill="#0f2a36" opacity=".13" />
        <path
          d="M548 487L582 463L616 487"
          fill="none"
          stroke="#7c3a2a"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M577 508V492H588V508" fill="#ffcf73" />
      </g>
    </svg>
  );
}
