import { useEffect, useLayoutEffect, useState } from 'react';

export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * The time, several times a second while `on`. Null on the server and before the page is alive: reading
 * the clock while rendering would make the two disagree.
 */
export function useNow(on: boolean, every = 250, key?: unknown): number | null {
  const [now, set] = useState<number | null>(null);

  useIsoLayoutEffect(() => {
    if (!on) return;
    const read = () => set(Date.now());
    read();
    const timer = setInterval(read, every);
    return () => clearInterval(timer);
  }, [on, every, key]);

  return on ? now : null;
}
