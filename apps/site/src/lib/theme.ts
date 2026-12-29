// Light or dark, for every page and for the frames in it.
const KEY = 'piktly-site';
export const isDark = () => document.documentElement.dataset.theme === 'dark';
const put = (dark: boolean) => {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  dispatchEvent(new Event('piktly:theme'));
};
const saved = (): { dark?: boolean } => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};

/** The new colours come out of the button that was pressed. */
export function setDark(dark: boolean, from?: { x: number; y: number }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...saved(), dark }));
  } catch {
    /* private mode */
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!from || calm || !document.startViewTransition) {
    put(dark);
    return;
  }
  const root = document.documentElement;
  root.dataset.turning = '';
  const t = document.startViewTransition(() => put(dark));
  const r = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  t.ready.then(
    () =>
      root.animate(
        { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${r}px at ${from.x}px ${from.y}px)`] },
        {
          duration: 620,
          easing: 'cubic-bezier(.3, .1, .2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    () => {},
  );
  t.finished.finally(() => {
    delete root.dataset.turning;
  });
}
/** Other windows, the frames on a page, and the system say when it changes. */
export function followTheme() {
  addEventListener('storage', (e) => {
    if (e.key === KEY) {
      const d = saved().dark;
      if (d !== undefined && d !== isDark()) put(d);
    }
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (saved().dark === undefined) put(e.matches);
  });
}
