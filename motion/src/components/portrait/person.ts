/** People, drawn with one pen on a grid of 100 by 112. The line they stand behind is at 112. */
export type Hair =
  'short' | 'side' | 'bob' | 'long' | 'bun' | 'curls' | 'round' | 'tail' | 'none' | 'cap' | 'scarf';

export type Wear = 'round' | 'collar' | 'roll' | 'hood' | 'open';

/** How it is filled: with ink, with lines, or not at all. */
export type Tone = 'ink' | 'lines' | 'paper';

export type Person = {
  tone?: Tone;
  cloth?: Tone;
  hair?: Hair;
  glasses?: boolean;
  beard?: boolean;
  moustache?: boolean;
  wear?: Wear;
};

/**
 * What is behind the face, the outline of the face, what lies over it, and the clothes. A path with an f is
 * filled with paper, so that what is behind it does not show through.
 */
type Part = {
  back?: string;
  front?: string;
  ears?: boolean;
  tone: Tone;
  /** Strands. */
  lines?: string;
};

const HEAD =
  'M32 40C32 57 40.5 67.5 50 67.5C59.5 67.5 68 57 68 40C68 26 60 19.5 50 19.5C40 19.5 32 26 32 40Z';

export const HAIR: Record<Hair, Part> = {
  short: {
    tone: 'ink',
    ears: true,
    lines: 'M41 24C44 20.5 48 18.5 53 18.5',
    front:
      'M31.5 41C27.5 24 36 13 49 13.5C63 12.5 73 23 68.5 41C67.5 34 65 30.5 61.5 28C54 31.5 44 31.5 37.5 28.5C34 31.5 32.5 35 31.5 41Z',
  },
  side: {
    tone: 'ink',
    ears: true,
    lines: 'M41.5 19.5C46 16.5 54 15.5 60 19',
    front:
      'M31.5 42C27 27 34 12.5 50 12.5C65 11 73.5 25 68.5 42C67.5 35 65.5 31 61 27.5C53 27 45 24 41.5 19.5C41.5 27 36 32 31.5 42Z',
  },
  bob: {
    tone: 'ink',
    lines: 'M38 21C43 16.5 50 15.5 57 17M29.5 45C29.6 51 29 56 30.8 61M70.5 45C70.4 51 71 56 69.2 61',
    back: 'M50 11.5C31 11 25.5 26 26 42C26.3 53 24.5 60 28.5 66C34 69 40 67 41 63L59 63C60 67 66 69 71.5 66C75.5 60 73.7 53 74 42C74.5 26 69 11 50 11.5Z',
    front:
      'M32 43C31 35 32.5 28.5 36 25C45 30 56 29.5 64.5 25.5C67.5 29 69 35 68 43C74 42 74.5 26 66 17.5C57 9.5 42 9.5 34 17.5C25.5 26 26 42 32 43Z',
  },
  long: {
    tone: 'ink',
    lines: 'M50 19.5V13.5M29.5 48C29.5 62 26.5 74 26.8 82M70.5 48C70.5 62 73.5 74 73.2 82',
    back: 'M50 11.5C31 11 26.5 25 26.5 42C26.5 60 21 74 23.5 90L76.5 90C79 74 73.5 60 73.5 42C73.5 25 69 11 50 11.5Z',
    front:
      'M32 45C31.5 35 37 29 50 19.5C60 29 68.5 35 68 45C74 40 73.5 25 65.5 17.5C57 9.5 43 9.5 34.5 17.5C26.5 25 26 40 32 45Z',
  },
  bun: {
    tone: 'ink',
    ears: true,
    lines: 'M43 17.5C46 14.8 47 13 47.5 11M57 17.5C54 14.8 53 13 52.5 11M45 5C47.5 3.4 52 3.4 54.5 5',
    back: 'M50 14.5C42 14.5 39.5 8.5 41.5 4.5C44-.5 56-.5 58.5 4.5C60.5 8.5 58 14.5 50 14.5Z',
    front:
      'M31.8 40C28.5 24 37 14 50 14C63 14 71.5 24 68.2 40C66 29.5 59 23.5 50 23.5C41 23.5 34 29.5 31.8 40Z',
  },
  curls: {
    tone: 'paper',
    ears: false,
    front:
      'M31.5 45C26 44.5 24.5 39 27.5 36C22.5 33 24.5 26 29.5 25.5C27 19.5 32.5 14.5 38 16.5C39.5 10.5 47.5 9.5 50.5 13.5C54.5 8.5 62 11 63 16.5C69 14.5 74 20 71 25.5C76 27 77 33.5 72.5 36C75.5 39.5 73.5 44.5 68.5 45C69 39 67 35 64 34.5C60.5 36.5 57 34 56.5 31C53 34 47.5 33.5 46 30C43.5 34 38 35 35.5 32.5C32 35 31 39.5 31.5 45Z',
  },
  round: {
    tone: 'ink',
    lines: 'M33 13C37 9.5 42 8 47 7.8M26 24C25 29 25 34 26.5 39',
    ears: false,
    back: 'M50 3C29 2.5 18.5 18 21 36C22.5 48 30 54 36 54L64 54C70 54 77.5 48 79 36C81.5 18 71 2.5 50 3Z',
    front:
      'M31.5 44C29.5 30 37 17 50 17C63 17 70.5 30 68.5 44C67.5 33 61.5 28.5 50 28.5C38.5 28.5 32.5 33 31.5 44Z',
  },
  tail: {
    tone: 'ink',
    ears: true,
    lines: 'M52.5 21.5C56 18 60 17 64 20M73 24C77 27 77.5 34 76.5 40',
    back: 'M66 17C76 15 83 23 81.5 36C80.5 46 84 51 88 54C79 57 71.5 50 72 39C72.3 31 70 26 65 23Z',
    front:
      'M31.8 41C28 24 37 13.5 50 13.5C63 13.5 72 24 68.2 41C66.5 32 61 26 52.5 21.5C46 26 34.5 30 31.8 41Z',
  },
  none: { tone: 'paper', ears: true },
  cap: {
    tone: 'lines',
    ears: true,
    front:
      'M30.5 34C30 20 38 11.5 50 11.5C62 11.5 70 20 69.5 34C57 30 43 30 30.5 34ZM30.5 34C43 30 57 30 69.5 34L70 39C57 35 43 35 30 39Z',
  },
  scarf: {
    tone: 'lines',
    back: 'M50 9.5C32 9.5 25 23 25.5 41C26 58 28 70 21 84L79 84C72 70 74 58 74.5 41C75 23 68 9.5 50 9.5Z',
    front:
      'M31.5 40C31.5 25 39.5 16 50 16C60.5 16 68.5 25 68.5 40C68.5 57 60 69 50 69C40 69 31.5 57 31.5 40ZM35.2 40C35.2 55 42 64.5 50 64.5C58 64.5 64.8 55 64.8 40C64.8 28.5 58.5 21.5 50 21.5C41.5 21.5 35.2 28.5 35.2 40Z',
  },
};

export const WEAR: Record<Wear, string> = {
  round: 'M41.8 73.4L38.6 76C42 86 58 86 61.4 76L58.2 73.4C55.5 81 44.5 81 41.8 73.4Z',
  collar: 'M41.8 72L36.5 79.5L45.5 89.5L50 81L54.5 89.5L63.5 79.5L58.2 72L50 81Z',
  roll: 'M42 69.5C46 73 54 73 58 69.5L60.5 79C54 83 46 83 39.5 79Z',
  hood: 'M42 70.5C33 73 32 82 40 87C46 90.5 54 90.5 60 87C68 82 67 73 58 70.5C57 80 43 80 42 70.5ZM46 89.5V100M54 89.5V97.5',
  open: 'M42 72.5L38.5 77L50 95L61.5 77L58 72.5L50 89Z',
};

const BODY =
  'M42.5 62.5V73C41 78 24 79.5 17.5 88C13 94 12 103 11.5 114L88.5 114C88 103 87 94 82.5 88C76 79.5 59 78 57.5 73V62.5';

const EARS =
  'M32.2 39.5C28.5 37.5 26.8 41.5 28.5 45.5C29.8 48.5 32.5 49 33.5 47.5M67.8 39.5C71.5 37.5 73.2 41.5 71.5 45.5C70.2 48.5 67.5 49 66.5 47.5';

export const parts = ({ hair = 'short', wear = 'round', beard }: Person) => ({
  hair,
  back: HAIR[hair].back ?? '',
  body: BODY,
  wear: WEAR[wear],
  ears: HAIR[hair].ears ? EARS : '',
  head: HEAD,
  beard: beard
    ? 'M32.5 46C34 50 37.5 52.5 41 53C44 50.5 47 51.5 50 52C53 51.5 56 50.5 59 53C62.5 52.5 66 50 67.5 46C67 60.5 61 71.5 50 71.5C39 71.5 33 60.5 32.5 46Z'
    : '',
  front: HAIR[hair].front ?? '',
  lines: HAIR[hair].lines ?? '',
  tone: HAIR[hair].tone,
});

const round = (x: number) => +x.toFixed(2);

/** A mouth, from a smile at 0 to wide open at 1. */
export const mouth = (o: number) => {
  const w = 6.4 - 1.9 * o;
  const top = 57.4 - 1.1 * o;
  const low = 60.2 + 5.2 * o;
  return `M${round(50 - w)} ${round(top)}Q50 ${round(top + 2.8 * (1 - o) - 1.4 * o)} ${round(50 + w)} ${round(top)}Q50 ${round(top + (low - top) * (o > 0.02 ? 1.65 : 1))} ${round(50 - w)} ${round(top)}`;
};

export const GLASSES =
  'M34.6 43.5a6.4 6.2 0 1 0 12.8 0a6.4 6.2 0 1 0-12.8 0M52.6 43.5a6.4 6.2 0 1 0 12.8 0a6.4 6.2 0 1 0-12.8 0M47.3 42.4Q50 40.8 52.7 42.4';

export const NOSE = 'M50.4 44.5C50 48 48 50.6 48.6 51.6C49 52.3 50.6 52.3 51.4 51.8';
export const BROWS = 'M38.2 36.4Q41.3 34.4 44.6 35.8M55.4 35.8Q58.7 34.4 61.8 36.4';

export const MOUSTACHE =
  'M42.5 55.8C45 52.8 48 52.6 50 54C52 52.6 55 52.8 57.5 55.8C54.5 56.4 52 56.2 50 55.4C48 56.2 45.5 56.4 42.5 55.8Z';

/** Nobody told us what they look like, so it is only their hair and their clothes that differ. */
export const guess = (name: string): Person => {
  let h = 7;
  for (const letter of name) h = (h * 31 + letter.charCodeAt(0)) >>> 0;
  const hair: Hair[] = ['short', 'curls', 'bob', 'side', 'bun', 'round'];
  const wear: Wear[] = ['round', 'collar', 'roll', 'open', 'hood'];

  return {
    hair: hair[h % hair.length],
    wear: wear[(h >> 5) % wear.length],
    glasses: (h >> 9) % 4 === 0,
    cloth: (['paper', 'lines', 'ink', 'paper'] as const)[(h >> 12) % 4],
  };
};
