import { useEffect, useRef } from 'react';

export type SoftLinksProps = {
  /** Opens an address without loading the page anew: `router.push` in Next.js, `navigate` in React Router. */
  go: (href: string) => void;
  /** Called when somebody points at a link, so that its page can come already: `router.prefetch` in Next.js. */
  ready?: (href: string) => void;
};

/** The address of a link to another page of this website, and nothing for every other link. */
function pageOf(event: Event) {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  const href = link?.getAttribute('href');
  if (!link || !href || link.hasAttribute('download')) return null;
  if (link.target && link.target !== '_self') return null;
  const to = new URL(href, location.href);
  /* Files are not pages, and a place on this page needs no router. */
  if (to.origin !== location.origin || /\.\w+$/.test(to.pathname)) return null;
  if (to.pathname === location.pathname && to.search === location.search) return null;
  return to.pathname + to.search + to.hash;
}

/** Sends every link of your website through your router. Put it once into your layout, and write plain links. */
export function SoftLinks({ go, ready }: SoftLinksProps) {
  const latest = useRef({ go, ready });
  useEffect(() => {
    latest.current = { go, ready };
  });

  useEffect(() => {
    let last = '';
    const press = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = pageOf(event);
      if (!href) return;
      event.preventDefault();
      latest.current.go(href);
    };
    const point = (event: Event) => {
      const href = latest.current.ready ? pageOf(event) : null;
      if (href && href !== last) latest.current.ready?.(href);
      last = href ?? last;
    };
    document.addEventListener('click', press);
    document.addEventListener('pointerover', point, { passive: true });
    document.addEventListener('focusin', point);
    return () => {
      document.removeEventListener('click', press);
      document.removeEventListener('pointerover', point);
      document.removeEventListener('focusin', point);
    };
  }, []);

  return null;
}
