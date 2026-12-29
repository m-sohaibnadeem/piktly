import { useEffect, useState, type RefObject } from 'react';
import type { MotionValue } from 'motion/react';

export type Room = { w: number; h: number; gap: number; up: number; rtl: boolean };

/** How large the open mouth may be: never larger than the window, and never under the keyboard of a phone. */
export function useRoom(
  ref: RefObject<HTMLElement | null>,
  place: 'corner' | 'here',
  width: number,
  height: number,
  above: number,
) {
  const [room, setRoom] = useState<Room | null>(null);

  useEffect(() => {
    const element = ref.current!;
    const parent = element.offsetParent ?? element.parentElement;
    const view = window.visualViewport;

    const read = () => {
      const here = place === 'here' && parent;
      const wide = here ? parent.clientWidth : document.documentElement.clientWidth;
      const tall = here ? parent.clientHeight : (view?.height ?? innerHeight);
      const gap = wide < 560 ? 12 : 24;
      const next = {
        w: Math.round(Math.min(width, wide - gap * 2)),
        h: Math.round(Math.min(height, tall - gap * 2 - above)),
        gap,
        /* What the keyboard of a phone covers. */
        up: here || !view ? 0 : Math.max(0, Math.round(innerHeight - view.offsetTop - view.height)),
        rtl: getComputedStyle(element).direction === 'rtl',
      };
      setRoom((old) =>
        old && Object.entries(next).every(([key, value]) => old[key as 'w'] === value) ? old : next,
      );
    };

    read();
    const size = new ResizeObserver(read);
    size.observe(place === 'here' && parent ? parent : document.documentElement);
    view?.addEventListener('resize', read);
    view?.addEventListener('scroll', read);

    return () => {
      size.disconnect();
      view?.removeEventListener('resize', read);
      view?.removeEventListener('scroll', read);
    };
  }, [ref, place, width, height, above]);

  return room;
}

/** Something at the end of the page that must stay free: from there on, the face goes up together with the page. */
export function useLift(selector: string | undefined, gap: number, lift: MotionValue<number>) {
  useEffect(() => {
    const target = selector ? document.querySelector<HTMLElement>(selector) : null;
    if (!target) return;
    /* Where it stands in the page, also while it is still on its way there. */
    const top = () => {
      let y = -scrollY;
      for (let one: Element | null = target; one instanceof HTMLElement; one = one.offsetParent)
        y += one.offsetTop;
      return y;
    };
    const read = () => lift.set(Math.max(0, innerHeight - top() + 8 - gap));

    /* It listens to the scrolling only while that is in view. */
    const seen = new IntersectionObserver(([entry]) => {
      removeEventListener('scroll', read);
      if (entry.isIntersecting) addEventListener('scroll', read, { passive: true });
      read();
    });
    seen.observe(target.parentElement ?? target);

    return () => {
      seen.disconnect();
      removeEventListener('scroll', read);
      lift.set(0);
    };
  }, [selector, gap, lift]);
}
