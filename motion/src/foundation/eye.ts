/** What nobody can see does not have to move. */
export type Eye = {
  /** Like `requestAnimationFrame`. */
  next: (f: FrameRequestCallback) => number;
  /** Not the next one, either. */
  stop: () => void;
  end: () => void;
};

const all = new WeakMap<Element, (seen: boolean) => void>();
let watch: IntersectionObserver | null = null;

/** Tells when something comes into sight, and when it goes. */
export const sight = (element: Element, callback: (seen: boolean) => void) => {
  if (typeof IntersectionObserver === 'undefined') return () => {};

  watch ??= new IntersectionObserver(
    (list) => {
      for (const entry of list) all.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: '80px' },
  );

  all.set(element, callback);
  watch.observe(element);

  return () => {
    watch!.unobserve(element);
    all.delete(element);
  };
};

export function createEye(element: Element): Eye {
  let seen = true;
  let held: FrameRequestCallback | null = null;
  let raf = 0;

  const away = sight(element, (now) => {
    seen = now;

    if (now && held) {
      raf = requestAnimationFrame(held);
      held = null;
    }
  });

  const stop = () => {
    cancelAnimationFrame(raf);
    held = null;
  };

  return {
    next(frameRequestCallback) {
      if (seen) {
        raf = requestAnimationFrame(frameRequestCallback);
        return raf;
      }

      held = frameRequestCallback;
      return -1;
    },
    stop,
    end() {
      stop();
      away();
    },
  };
}
