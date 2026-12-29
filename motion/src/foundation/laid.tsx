import { useEffect, useRef, type RefObject } from 'react';
import { useIsoLayoutEffect } from './clock';
import { boxesOf } from './matter';
import type { SurfaceScene } from './surface';

/** Tells a material where your words are, now and whenever they move. */
export function useLaid<O>(
  root: RefObject<HTMLElement | null>,
  work: RefObject<SurfaceScene<O> | null>,
  around?: RefObject<HTMLElement | null>[],
  from?: RefObject<HTMLElement | null>,
) {
  const list = useRef({ around, from });

  useIsoLayoutEffect(() => {
    list.current = { around, from };
  });

  useEffect(() => {
    const currentWork = work.current;
    const element = root.current!;
    if (!currentWork) return;

    const corner = () => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    };

    Object.assign(currentWork, {
      words: () =>
        boxesOf(
          [
            ...(list.current.around ?? []).flatMap((refObject) =>
              refObject.current ? [refObject.current] : [],
            ),
            ...element.querySelectorAll('[data-stone]'),
          ],
          corner(),
        ),

      start: () => {
        const target = list.current.from?.current;
        if (!target) return null;
        const rect = target.getBoundingClientRect();
        const item = corner();
        return { x: rect.left + rect.width / 2 - item.left, y: rect.top + rect.height / 2 - item.top };
      },

      left: () => list.current.from?.current?.setAttribute('data-gone', ''),
    });

    let t = 0;

    const resizeObserver = new ResizeObserver(() => {
      clearTimeout(t);
      t = window.setTimeout(() => currentWork.read(), 60);
    });

    resizeObserver.observe(element);

    for (const refObject of list.current.around ?? [])
      if (refObject.current) resizeObserver.observe(refObject.current);

    document.fonts?.ready.then(() => currentWork.read());

    return () => {
      clearTimeout(t);
      resizeObserver.disconnect();
    };
  }, [root, work]);
}
