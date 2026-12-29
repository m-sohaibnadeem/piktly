import { useEffect, type CSSProperties, type RefObject } from 'react';
import { clamp, useCalm } from '../../foundation/base';

/** Where the eyes go: after the pointer, or always in one direction, from -1 to 1. */
export type Look = 'pointer' | [x: number, y: number];

/** Looks where the pointer is, and gives back what is to be changed for it. */
type Watcher = (x: number, y: number) => () => void;

/* One listener for all of them. All of them look first, and then all of them move: so the page is measured only once. */
const all = new Set<Watcher>();
const tell = (event: PointerEvent) =>
  [...all].map((one) => one(event.clientX, event.clientY)).forEach((move) => move());

const watch = (one: Watcher) => {
  if (!all.size) {
    addEventListener('pointermove', tell, { passive: true });
    addEventListener('pointerdown', tell, { passive: true });
  }
  all.add(one);

  return () => {
    all.delete(one);
    if (all.size) return;
    removeEventListener('pointermove', tell);
    removeEventListener('pointerdown', tell);
  };
};

/** Puts the direction on a drawing as --_x and --_y. `at` is where its eyes are, as a part of its width and height. */
export function useLook(
  ref: RefObject<SVGSVGElement | null>,
  look: Look,
  at: [number, number] = [0.5, 0.45],
) {
  const calm = useCalm();
  const follows = look === 'pointer' && !calm;
  const [x, y] = look === 'pointer' ? [0, 0.35] : look;
  const [atX, atY] = at;

  useEffect(() => {
    const element = ref.current;
    if (!element || !follows) return;
    let stop: (() => void) | undefined;

    const see: Watcher = (px, py) => {
      const box = element.getBoundingClientRect();
      const dx = px - box.left - box.width * atX;
      const dy = py - box.top - box.height * atY;
      const far = Math.hypot(dx, dy) || 1;
      const much = clamp(far / 90, 0, 1) / far;
      return () => {
        element.style.setProperty('--_x', (dx * much).toFixed(2));
        element.style.setProperty('--_y', (dy * much).toFixed(2));
      };
    };

    /* Only while somebody can see them. */
    const seen = new IntersectionObserver(([entry]) => {
      stop?.();
      stop = entry.isIntersecting ? watch(see) : undefined;
    });
    seen.observe(element);

    return () => {
      seen.disconnect();
      stop?.();
    };
  }, [ref, follows, atX, atY]);

  return { '--_x': x, '--_y': y } as CSSProperties;
}
