import type { MouseEvent } from 'react';

/* In the lab the address says which component is shown, so links inside the page scroll by themselves. */
export const inside = (e: MouseEvent) => {
  const id = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1);
  if (id === undefined) return;
  e.preventDefault();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (id === 'top' ? document.documentElement : document.getElementById(id))?.scrollIntoView({
    behavior: calm ? 'auto' : 'smooth',
  });
};
