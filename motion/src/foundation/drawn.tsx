import type { ReactNode } from 'react';

/** Content that is given as a function. It draws in a place of its own, with what it needs from outside. */
export function Drawn<T>({ draw, with: given }: { draw: (given: T) => ReactNode; with: T }) {
  return draw(given);
}
