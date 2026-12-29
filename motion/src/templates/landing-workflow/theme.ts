import { useSyncExternalStore } from 'react';

const DARK = '(prefers-color-scheme: dark)';

/** What the page looks like now, whoever decided that: a class, an attribute, your CSS or the system. */
const nightNow = () => {
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  if (!scheme.includes('dark')) return false;
  return !scheme.includes('light') || matchMedia(DARK).matches;
};

const onNight = (told: () => void) => {
  const query = matchMedia(DARK);
  const page = new MutationObserver(told);
  query.addEventListener('change', told);
  page.observe(document.documentElement, { attributeFilter: ['class', 'data-theme', 'data-mode', 'style'] });
  return () => {
    query.removeEventListener('change', told);
    page.disconnect();
  };
};

export const useNight = () => useSyncExternalStore(onNight, nightNow, () => false);

/** Day or night for the whole page. If you use next-themes, call its setTheme here instead. */
export const setNight = (night: boolean) => {
  const root = document.documentElement;
  root.dataset.theme = night ? 'dark' : 'light';
  root.classList.toggle('dark', night);
  root.classList.toggle('light', !night);
};
