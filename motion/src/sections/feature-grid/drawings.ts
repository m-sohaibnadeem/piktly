/**
 * Pictures, each drawn with one stroke that is never lifted. `icon` is the small one on a 24 px grid,
 * `line` the large one on 320 by 200.
 */
export type Picture = { icon: string; line: string };

type P = [number, number];
const round = (value: number) => +value.toFixed(1);

/** A soft curve through all of these places. */
const soft = (points: P[]) => {
  let d = '';

  for (let i = 0; i < points.length - 1; i++) {
    const item = points[i - 1] ?? points[i];
    const entry = points[i];
    const nextPoint = points[i + 1];
    const record = points[i + 2] ?? nextPoint;
    d += `C${round(entry[0] + (nextPoint[0] - item[0]) / 6)} ${round(entry[1] + (nextPoint[1] - item[1]) / 6)} ${round(nextPoint[0] - (record[0] - entry[0]) / 6)} ${round(nextPoint[1] - (record[1] - entry[1]) / 6)} ${round(nextPoint[0])} ${round(nextPoint[1])}`;
  }

  return d;
};

/** Straight lines with round corners. */
const bent = (points: P[], r = 7) => {
  let d = '';

  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const next = points[i + 1];

    if (!next) {
      d += `L${x} ${y}`;
      break;
    }

    const [a, b] = points[i - 1];
    const distance = Math.hypot(x - a, y - b) || 1;
    const l2 = Math.hypot(next[0] - x, next[1] - y) || 1;
    const q = Math.min(r, distance / 2, l2 / 2);
    d += `L${round(x - ((x - a) / distance) * q)} ${round(y - ((y - b) / distance) * q)}Q${x} ${y} ${round(x + ((next[0] - x) / l2) * q)} ${round(y + ((next[1] - y) / l2) * q)}`;
  }

  return d;
};

const range = <T>(k: number, callback: (i: number) => T) => Array.from({ length: k }, (_, i) => callback(i));

const shop = () =>
  `M6 178H88V88L104 50H216L232 88${range(6, () => `a12 13 0 0 1 -24 0`).join('')}H232V178H88H146V116Q146 110 152 110H180Q186 110 186 116V178V146H178`;

const camera = () =>
  `M6 178${bent([
    [6, 178],
    [240, 178],
    [240, 76],
    [196, 76],
    [184, 52],
    [136, 52],
    [124, 76],
    [80, 76],
    [80, 178],
  ])}H160V164a36 36 0 0 1 0 -72a36 36 0 0 1 0 72C182 164 182 108 160 108a20 20 0 0 0 0 40a20 20 0 0 0 14 -34`;

const postcard = () =>
  `M6 178${bent([
    [6, 178],
    [66, 178],
    [66, 60],
    [254, 60],
    [254, 178],
    [66, 178],
  ])}V158${bent(
    [
      [66, 158],
      [102, 102],
      [122, 134],
      [136, 116],
      [158, 146],
      [158, 82],
    ],
    5,
  )}V156${soft([
    [158, 156],
    [176, 152],
    [184, 140],
    [190, 152],
    [200, 140],
    [207, 152],
    [217, 140],
    [226, 152],
    [238, 134],
    [238, 104],
  ])}V76H212V104H238C232 104 225 98 225 90`;

const fridge = () =>
  `M6 178H212V42Q212 32 202 32H118Q108 32 108 42V178V86H212H122V66V86H180L192 106L198 150L156 156L150 112L192 106C184 107 176 108 172 116`;

const calendar = () => {
  const ring = (x: number) => `H${x + 7}C${x - 9} 44 ${x - 8} 24 ${x} 24S${x + 9} 44 ${x - 7} 44`;

  const row = (from: number, to: number, y: number, k: number) => {
    const s = (to - from) / k;

    return range(k, (i) => {
      const x = from + s * i;
      return `C${round(x + s * 0.28)} ${y} ${round(x + s * 0.2)} ${y - 13} ${round(x + s * 0.5)} ${y - 13}S${round(x + s * 0.72)} ${y} ${round(x + s)} ${y}`;
    }).join('');
  };

  return `M6 178H224Q234 178 234 168V54Q234 44 224 44${[210, 178, 142, 110].map(ring).join('')}H96Q86 44 86 54V160Q86 170 96 170C104 170 100 156 108 156${row(108, 212, 156, 5)}C226 156 226 124 212 124${row(212, 108, 124, 5)}C94 124 94 92 108 92${row(108, 170.4, 92, 3)}`;
};

const people = () => {
  const head = (x: number, y: number, r: number): P[] =>
    range(11, (i) => {
      const a = 2.02 + (i / 10) * (2 * Math.PI - 0.9);
      return [x + r * Math.cos(a), y + r * Math.sin(a)] as P;
    });

  const one = (x: number, y: number, r: number, w: number, foot: number): P[] => [
    [x - w * 0.98, foot],
    [x - w * 0.86, y + r * 2.75],
    [x - w * 0.5, y + r * 1.95],
    [x - r * 0.52, y + r * 1.5],
    ...head(x, y, r),
    [x + r * 0.52, y + r * 1.5],
  ];

  const down = (x: number, y: number, r: number, w: number, foot: number): P[] => [
    [x + w * 0.5, y + r * 1.95],
    [x + w * 0.86, y + r * 2.75],
    [x + w * 0.98, foot],
  ];

  const item = [72, 106, 18, 42] as const;
  const entry = [160, 70, 22, 45] as const;
  const record = [240, 112, 16, 33] as const;

  return (
    `M6 178H22` +
    soft([
      [22, 178],
      [28, 172],
      ...one(...item, 162).slice(1),
      ...down(...item, 164),
      [115, 177],
      ...one(...entry, 162),
      ...down(...entry, 162),
      [206, 177],
      ...one(...record, 164),
      [264, 141],
      [281, 128],
      [290, 100],
      [293, 66],
    ])
  );
};

const plane = () =>
  `M6 178` +
  soft([
    [6, 178],
    [48, 176],
    [92, 158],
    [118, 122],
    [106, 92],
    [82, 98],
    [82, 128],
    [112, 146],
    [154, 134],
    [186, 110],
    [206, 96],
  ]) +
  bent(
    [
      [206, 96],
      [176, 78],
      [296, 34],
      [232, 134],
      [206, 96],
      [212, 126],
      [222, 119],
      [206, 96],
      [296, 34],
    ],
    3,
  );

const parcel = () =>
  `M6 178` +
  bent(
    [
      [6, 178],
      [232, 178],
      [232, 108],
      [242, 108],
      [242, 82],
      [78, 82],
      [78, 108],
      [232, 108],
      [88, 108],
      [88, 178],
      [160, 178],
      [160, 84],
    ],
    5,
  ) +
  soft([
    [160, 84],
    [150, 66],
    [126, 44],
    [104, 44],
    [100, 62],
    [118, 76],
    [142, 80],
    [160, 82],
    [180, 80],
    [204, 74],
    [220, 58],
    [214, 42],
    [192, 44],
    [172, 64],
    [160, 84],
  ]) +
  'C152 93 148 100 141 101C126 103 141 124 119 133';

const umbrella = () =>
  'M6 178H118C126 178 126 164 134 164C142 164 142 176 150 176C158 176 160 170 160 162V34C124 34 94 56 92 96Q112 82 132 96Q146 82 160 96Q174 82 188 96Q208 82 228 96C226 56 196 34 160 34C142 46 132 70 132 96C132 70 142 46 160 34C178 46 188 70 188 96C188 70 178 46 160 34V22';

const cup = () => {
  const rim = (from: number, to: number): P[] =>
    range(9, (i) => {
      const a = from + ((to - from) * i) / 8;
      return [round(152 + 56 * Math.cos(a)), round(98 + 11 * Math.sin(a))] as P;
    });

  return (
    `M6 178H168C188 178 199 163 204 144C222 150 244 144 244 126C244 108 224 103 207 109Q208 104 208 98` +
    soft(rim(0, -Math.PI)) +
    `C96 140 106 178 136 178C106 178 96 140 96 98` +
    soft(rim(Math.PI, Math.PI / 2 - 0.05)) +
    'C172 108 187 102 186 92C184 78 148 80 148 62C148 47 174 47 174 31C174 25 171 21 167 17'
  );
};

const telescope = () =>
  'M6 178' +
  bent(
    [
      [6, 178],
      [110, 178],
      [150, 117],
      [150, 178],
      [150, 117],
      [190, 178],
      [150, 117],
      [98, 142],
      [90, 127],
      [205, 60],
      [222, 91],
      [150, 117],
      [222, 91],
      [205, 60],
      [214, 75],
      [268, 44],
    ],
    3,
  ) +
  'Q286 41 288 22Q290 41 308 44Q290 47 288 66Q286 47 268 44';

export const PICTURES = {
  shop: { icon: 'M3 9l2-5h14l2 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0v11h18V9', line: shop() },
  camera: {
    icon: 'M12 19H20V7.5H16L14.5 5H9.5L8 7.5H4V19H12V16.5a3.5 3.5 0 0 1 0-7a3.5 3.5 0 0 1 0 7',
    line: camera(),
  },
  postcard: { icon: 'M3 18V6H21V18H3L8 11.5L11.5 15.5L13.5 13V9', line: postcard() },
  fridge: { icon: 'M6 10H18V4H6V21H18V10H9V7', line: fridge() },
  calendar: { icon: 'M20 10H4V5H8V3V7V5H16V3V7V5H20V20H4V10', line: calendar() },
  people: { icon: 'M4 20c0-4 2.4-5.8 5.4-6.4a5 5 0 1 1 5.2 0c3 .6 5.4 2.4 5.4 6.4', line: people() },
  telescope: {
    icon: 'M12 13.5L8 21M12 13.5L16 21M12 13.5L5.500 16.500L3.500 13L16.500 5L20 10.500L12 13.5',
    line: telescope(),
  },
  umbrella: {
    icon: 'M12 12V18.5A2.25 2.25 0 0 1 7.5 18.5V18M12 12H3A9 9 0 0 1 21 12H12M12 3V1.750',
    line: umbrella(),
  },
  plane: { icon: 'M10 14L21 3L14 21L10 14L3 10L21 3', line: plane() },
  parcel: {
    icon: 'M12 20H4V8H20V20H12V8C10 3 5.5 2.500 6 5.500C6.300 8 10 8 12 8C14 8 17.700 8 18 5.500C18.500 2.500 14 3 12 8',
    line: parcel(),
  },
  cup: { icon: 'M17 15h1a3 3 0 0 0 0-6H5v6a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V9', line: cup() },
} satisfies Record<string, Picture>;

export type PictureName = keyof typeof PICTURES;
