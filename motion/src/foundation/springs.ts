/** The three weights everything in Piktly moves with, and how all of it feels. */
import { useSyncExternalStore } from 'react';
import './theme.css';

export type Feel = { pace: number; bounce: number; round: number };
let now: Feel = { pace: 1, bounce: 0, round: 1 };
let read = -Infinity;

/**
 * What the page asks for. It is looked up again when something begins to move, at most four times a second.
 */
export function feel(): Feel {
  if (typeof document === 'undefined' || performance.now() - read < 250) return now;
  read = performance.now();
  const css = getComputedStyle(document.documentElement);

  const get = (name: string, fallback: number, min: number, max: number) => {
    const n = parseFloat(css.getPropertyValue(name));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  return (now = {
    pace: get('--pk-pace', 1, 0.25, 4),
    bounce: get('--pk-bounce', 0, 0, 1),
    round: get('--pk-round', 1, 0, 2),
  });
}

/** A spring that listens to the pace and the bounce of the page. */
export const spring = (stiffness: number, damping: number, mass = 1) => ({
  type: 'spring' as const,
  mass,
  get stiffness() {
    return stiffness * feel().pace ** 2;
  },

  get damping() {
    return damping * feel().pace * (1 - 0.62 * feel().bounce);
  },
});

export const snap = spring(700, 38, 0.8); // small controls
export const glide = spring(420, 36); // surfaces changing shape
export const settle = spring(260, 30); // things coming to rest

/** A corner, for what is given its size in code. In CSS it is calc(var(--pk-round, 1) * 22px). */
export const corner = (px: number) => px * feel().round;

const listen = (tell: () => void) => {
  const mutationObserver = new MutationObserver(() => {
    read = -Infinity;
    tell();
  });

  mutationObserver.observe(document.documentElement, { attributes: true });
  return () => mutationObserver.disconnect();
};

/** The same for what is drawn by React: it follows when the page changes. */
export function useCorner() {
  const round = useSyncExternalStore(
    listen,
    () => feel().round,
    () => 1,
  );

  return (px: number) => px * round;
}
