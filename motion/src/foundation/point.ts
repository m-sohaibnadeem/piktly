import { animate } from 'motion/react';
import { glide, spring } from './springs';

/** Everything starts from one point and goes back into it. */
export type Spot = { x: number; y: number };

const out = new WeakMap<HTMLElement, boolean>();

export function placeIn(element: HTMLElement, box: HTMLElement): Spot {
  let x = 0;
  let y = 0;
  let target: HTMLElement | null = element;

  while (target && target !== box) {
    x += target.offsetLeft;
    y += target.offsetTop;
    target = target.offsetParent as HTMLElement | null;
  }

  return { x, y };
}

export function travel(
  items: Iterable<HTMLElement>,
  box: HTMLElement,
  point: Spot,
  on: boolean,
  {
    delay = 0,
    still = false,
    gap = 0.028,
  }: {
    delay?: number;
    still?: boolean;
    /** Between one thing and the next. Less when there are many. */
    gap?: number;
  } = {},
) {
  const list = [...items]
    .map((element) => {
      const place = placeIn(element, box);
      const x = point.x - place.x - element.offsetWidth / 2;
      const y = point.y - place.y - element.offsetHeight / 2;
      return { el: element, x, y, far: Math.hypot(x, y) };
    })
    .sort((a, b) => a.far - b.far);

  const calm = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  list.forEach(({ el: element, x, y }, i) => {
    const was = out.get(element);
    if (was === on) return;
    out.set(element, on);

    if (calm) {
      animate(element, { x: 0, y: 0, scale: 1, opacity: on ? 1 : 0 }, { duration: 0 });
      return;
    }

    const wait = delay + (on ? 0.03 + Math.min(i, 8) * gap : 0);
    const start = (value: number) => (was === undefined ? value : null) as number;

    if (on) {
      if (was === undefined) animate(element, { x, y, scale: 0.2, opacity: 0 }, { duration: 0 });

      animate(
        element,
        { x: [start(x), 0], y: [start(y), 0], scale: [start(0.2), 1], opacity: 1 },
        { ...glide, delay: wait, opacity: { duration: 0.18, delay: wait + 0.04 } },
      );
    } else
      animate(
        element,
        { x, y, scale: 0.2, opacity: 0 },
        { ...spring(520, 44), opacity: { duration: 0.17, delay: 0.03 } },
      );
  });
}
