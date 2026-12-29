import { useCallback, useEffect, useRef, useState } from 'react';
import { feel } from './springs';

/**
 * Keeps the newest line in view while something is written, and lets go the moment you scroll up yourself.
 */
export function useFollow(
  active: boolean,
  /** What scrolls. The page, if you leave it out. */
  box?: { current: HTMLElement | null },
) {
  const [away, setAway] = useState(false);

  /* `own` is where we have scrolled to ourselves: anything else was done by hand. */
  const state = useRef({ stick: true, raf: 0, v: 0, y: 0, own: -1 });

  const begun = useRef(false);

  const resume = useCallback(() => {
    state.current.stick = true;
    setAway(false);
  }, []);

  useEffect(() => {
    const item = state.current;
    const element = box?.current ?? (document.scrollingElement as HTMLElement);
    const from: HTMLElement | Window = box?.current ?? window;
    const end = () => element.scrollHeight - element.clientHeight;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prev = element.scrollTop;
    let last = 0;
    let idle = 0;

    const leave = () => {
      if (item.stick && end() > 8) {
        item.stick = false;
        item.v = 0;
        setAway(true);
      }
    };

    const onScroll = () => {
      const y = element.scrollTop;

      if (item.stick && y < prev - 2 && Math.abs(y - item.own) > 2 && y < end() - 2) leave();
      else if (!item.stick && y > prev && end() - y < 24) resume();

      prev = y;
    };

    const onWheel = (event: Event) => {
      if ((event as WheelEvent).deltaY < 0) leave();
    };

    const onKey = (event: Event) => {
      if (
        ['ArrowUp', 'PageUp', 'Home'].includes((event as KeyboardEvent).key) &&
        !(event.target as HTMLElement).closest?.('input, textarea, [contenteditable]')
      )
        leave();
    };

    from.addEventListener('scroll', onScroll, { passive: true });
    from.addEventListener('wheel', onWheel, { passive: true });
    addEventListener('keydown', onKey);

    const frame = (ms: number) => {
      const dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;

      if (item.stick) {
        const goal = end();
        const at = element.scrollTop;
        if (Math.abs(item.y - at) > 1.5) item.y = at;
        if (goal - item.y > 0.4) {
          if (calm) item.y = goal;
          else
            for (let h = dt; h > 0; h -= 0.004) {
              item.v += ((goal - item.y) * 130 - item.v * 23) * 0.004;
              item.y += item.v * 0.004;
            }

          item.y = Math.min(goal, item.y);
          item.own = item.y;
          element.scrollTop = item.y;
        } else {
          item.v = 0;
          idle += dt;
        }
      }

      if (!active && (!item.stick || idle > 0.8)) return; // it is written: arrive, then leave the page alone
      item.raf = requestAnimationFrame(frame);
    };

    if (active || begun.current) item.raf = requestAnimationFrame(frame);
    if (active) begun.current = true;

    return () => {
      cancelAnimationFrame(item.raf);
      from.removeEventListener('scroll', onScroll);
      from.removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKey);
    };
  }, [active, box, resume]);

  return {
    /** The person has scrolled away from the newest line. */
    away: away && active,
    resume,
  };
}
