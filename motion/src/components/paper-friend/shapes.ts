/** The bodies, on 120 × 150. All but the bubble go on below, so that they can stand behind something. */
export type FriendShape = 'hill' | 'cloud' | 'cat' | 'drop' | 'sheet' | 'block' | 'bubble';

type Body = {
  d: string;
  /** Where the paper was folded: from the top edge to the bottom edge. */
  crease: [number, number];
  /** The middle of the eyes. */
  eyes: [number, number];
  /** A second piece of paper, a little lighter. */
  turned?: string;
};

export const BODIES: Record<FriendShape, Body> = {
  hill: {
    d: 'M8 150V62C8 28 30 8 60 8C90 8 112 28 112 62V150Z',
    crease: [70, 96],
    eyes: [58, 62],
  },
  cloud: {
    d: 'M6 150V76C-1 62 5 45 19 41C19 24 36 14 49 20C58 6 80 8 86 22C101 20 112 34 107 48C118 56 119 70 114 78V150Z',
    crease: [52, 84],
    eyes: [59, 70],
  },
  cat: {
    d: 'M10 150V22C10 11 20 8 28 14L43 26C54 22 66 22 77 26L92 14C100 8 110 11 110 22V150Z',
    crease: [60, 60],
    eyes: [60, 66],
  },
  drop: {
    d: 'M61 4C65 4 66 9 69 16C78 38 108 52 108 94V150H14V94C14 52 44 38 53 16C56 9 57 4 61 4Z',
    crease: [61, 80],
    eyes: [60, 84],
  },
  sheet: {
    d: 'M14 150V20C14 14 18 10 24 10H80L108 38V150Z',
    crease: [38, 14],
    eyes: [59, 68],
    turned: 'M80 10V32C80 36 82 38 86 38H108Z',
  },
  block: {
    d: 'M8 150V40C8 28 16 20 28 20H92C104 20 112 28 112 40V150Z',
    crease: [92, 74],
    eyes: [60, 66],
  },
  bubble: {
    d: 'M60 8C92 8 116 32 116 64C116 96 92 120 60 120C50 120 41 118 33 113L13 120C9 121 6 118 7 114L12 93C7 85 4 75 4 64C4 32 28 8 60 8Z',
    crease: [74, 100],
    eyes: [60, 56],
  },
};
