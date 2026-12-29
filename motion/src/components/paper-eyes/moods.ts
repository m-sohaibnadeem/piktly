export type Mood = 'waits' | 'asks' | 'happy' | 'rests';

/** The mouth is always the same line: how wide, how far up in the middle, how far down. */
const MOUTHS: Record<Mood, [number, number, number]> = {
  waits: [7, 4, 6],
  asks: [5, -6, 8],
  happy: [13, 0, 21],
  rests: [8, 5, 6],
};

/** An eye is one closed line too. Glad, its lower half comes up; at rest, the upper half comes down. */
const EYES: Record<Mood, [upper: number, lower: number]> = {
  waits: [-18.6, 18.6],
  asks: [-20, 20],
  happy: [-19, -5],
  rests: [2, 17],
};

/** One eye, around 0 0. */
export const eye = (mood: Mood) => {
  const [up, down] = EYES[mood];
  return `M-11.5 0C-11.5 ${up} 11.5 ${up} 11.5 0C11.5 ${down} -11.5 ${down} -11.5 0Z`;
};

/** The mouth that belongs to it, with its middle at 0 0. */
export const mouth = (mood: Mood) => {
  const [wide, up, down] = MOUTHS[mood];
  return `M${-wide} 0Q0 ${up} ${wide} 0Q0 ${down} ${-wide} 0Z`;
};
