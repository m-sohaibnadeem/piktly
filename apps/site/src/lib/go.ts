// Goes from page to page without loading anew: the bar stays, and only what is under it changes.
import { createElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { ISLANDS } from '../islands';

const roots = new Map<HTMLElement, Root>();
let ends: (() => void)[] = [];
const wake = async (el: HTMLElement) => {
  if (el.dataset.awake) return;
  el.dataset.awake = '';
  const { default: C } = await ISLANDS[`./${el.dataset.island}.tsx`]();
  if (el.isConnected)
    roots.set(
      el,
      hydrateRoot(el, createElement(C, JSON.parse(el.dataset.props ?? '{}')), {
        identifierPrefix: el.dataset.id,
      }),
    );
};
let near: IntersectionObserver | undefined;
const watch = () =>
  (near ??= new IntersectionObserver(
    (list) => {
      for (const e of list)
        if (e.isIntersecting) {
          near!.unobserve(e.target);
          void wake(e.target as HTMLElement);
          away().observe(e.target);
        }
    },
    { rootMargin: '500px 0px' },
  ));
/** What nobody sees holds still: a few parts have something that goes on for ever. */
let seen: IntersectionObserver | undefined;
const away = () =>
  (seen ??= new IntersectionObserver(
    (list) => {
      for (const e of list) (e.target as HTMLElement).toggleAttribute('data-away', !e.isIntersecting);
    },
    { rootMargin: '80px 0px' },
  ));

/** Wakes up what does something on the page, and sees to what a plain page does by itself. */
export function begin() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-island]:not([data-awake])'))
    if (el.dataset.when === 'now') void wake(el);
    else watch().observe(el);
  const stops = document.querySelectorAll<HTMLElement>('main .stop[data-stop]');
  if (stops.length)
    void import('~/foundation/stop').then(({ stand }) =>
      stops.forEach((word) => {
        if (!word.isConnected) return;
        const dot = word.querySelector('i')!;
        dot.removeAttribute('data-lit');
        ends.push(stand(dot, word, word.parentElement!));
      }),
    );
  if (document.querySelector('[data-plain-icon]')) void import('../icon-page').then((m) => m.default());
  if (document.getElementById('missing')) void import('../missing').then((m) => m.default());
}
/** Takes away what was on the page, with everything that was at work in it. */
function end() {
  near?.disconnect();
  ends.forEach((f) => f());
  ends = [];
  const drawn = [...document.querySelectorAll<HTMLCanvasElement>('main canvas')];
  for (const [el, root] of roots)
    if (!el.closest('.top')) {
      root.unmount();
      roots.delete(el);
    }
  /* A browser has room for only a few of these at a time. */
  for (const c of drawn)
    (c.getContext('webgl2') ?? c.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext();
}

/* ---------- Pages, before they are asked for ---------- */

type Got = { doc: Document; url: string };
const got = new Map<string, { at: number; page: Promise<Got | null> }>();
const sheets = (d: Document) => [...d.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')];
const script = (d: Document) => d.querySelector('head script[type=module][src]')?.getAttribute('src');
/** The page, or nothing if it is of another build or no page of ours at all. */
async function read(url: string): Promise<Got | null> {
  try {
    const r = await fetch(url, { headers: { Accept: 'text/html' } });
    if (!r.headers.get('Content-Type')?.includes('text/html')) return null;
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    /* It is read as if there were no scripts, so what is for that case would show. */
    doc.querySelectorAll('noscript').forEach((n) => n.remove());
    if (!doc.getElementById('main') || script(doc) !== script(document)) return null;
    for (const l of doc.querySelectorAll<HTMLLinkElement>('link[rel=modulepreload]'))
      if (!document.querySelector(`link[rel=modulepreload][href="${l.getAttribute('href')}"]`))
        document.head.append(l.cloneNode());
    return { doc, url: r.url || url };
  } catch {
    return null;
  }
}
const bare = (u: URL | Location) => u.origin + u.pathname + u.search;
function ask(url: string) {
  const old = got.get(url);
  if (old && Date.now() - old.at < 60_000) return old.page;
  const page = read(url);
  got.set(url, { at: Date.now(), page });
  void page.then((p) => {
    if (!p) got.delete(url);
  });
  if (got.size > 24) got.delete(got.keys().next().value!);
  return page;
}
/** The styles that are not here yet go where they stand on their own page, and the change waits for them. */
const dress = (doc: Document) => {
  const have = new Set(sheets(document).map((l) => l.getAttribute('href')));
  const all = sheets(doc);
  return Promise.all(
    all.map((l, i) => {
      const href = l.getAttribute('href')!;
      if (have.has(href)) return;
      const after =
        all
          .slice(i + 1)
          .map((x) => document.querySelector(`link[rel=stylesheet][href="${x.getAttribute('href')}"]`))
          .find(Boolean) ?? null;
      return new Promise<void>((done) => {
        const mine = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
        mine.onload = mine.onerror = () => done();
        setTimeout(done, 3000);
        if (after) after.before(mine);
        else document.head.append(mine);
      });
    }),
  );
};

/* ---------- Going there ---------- */

const HEAD =
  'title, meta[name=description], meta[name=robots], meta[property], link[rel=canonical], script[type="application/ld+json"]';
const spots = new Map<number, number>();
let mine = Date.now();
let turn = 0;
let at = typeof location === 'undefined' ? '' : bare(location);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function put({ doc }: Got) {
  end();
  delete document.documentElement.dataset.card;
  document.head.querySelectorAll(HEAD).forEach((n) => n.remove());
  document.head.append(...doc.head.querySelectorAll(HEAD));
  const ink = doc.head.querySelector('style[data-href]');
  if (ink && !document.head.querySelector(`style[data-href="${ink.getAttribute('data-href')}"]`))
    document.head.append(ink);
  document.getElementById('main')!.replaceWith(doc.getElementById('main')!);
  document.querySelector('body > .foot')?.remove();
  const foot = doc.querySelector('body > .foot');
  if (foot) document.body.append(foot);
  document.body.className = doc.body.className;
  const bar = document.querySelector<HTMLElement>('.top [data-island]')!;
  const next = doc.querySelector<HTMLElement>('.top [data-island]')!.dataset.props;
  bar.dataset.props = next;
  void ISLANDS[`./${bar.dataset.island}.tsx`]().then(({ default: C }) =>
    roots.get(bar)?.render(createElement(C, JSON.parse(next ?? '{}'))),
  );
}
/** Where somebody was, where the address points, or the top. */
const scroll = (hash: string, y?: number) => {
  const to =
    hash.length > 1 && y === undefined ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (to) to.scrollIntoView({ behavior: 'instant' });
  else scrollTo({ top: y ?? 0, behavior: 'instant' });
};
function told() {
  const main = document.getElementById('main')!;
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
  let say = document.getElementById('told');
  if (!say) {
    say = Object.assign(document.createElement('p'), { id: 'told', className: 'told' });
    say.setAttribute('aria-live', 'polite');
    document.body.append(say);
  }
  say.textContent = document.title.split(' | ')[0];
}

async function change(url: URL, back?: { n: number }) {
  const me = ++turn;
  const root = document.documentElement;
  root.dataset.going = '';
  const page = await ask(bare(url));
  if (page) await dress(page.doc);
  if (me !== turn) return;
  if (!page) {
    if (back) location.reload();
    else location.assign(url);
    return;
  }
  const next = { ...page, doc: page.doc.cloneNode(true) as Document };
  delete root.dataset.going;
  const swap = () => {
    if (!back) {
      spots.set(mine, scrollY);
      mine = Date.now();
      const to = new URL(page.url);
      history.pushState({ n: mine }, '', to.pathname + to.search + url.hash);
    } else mine = back.n;
    at = bare(location);
    put(next);
    scroll(url.hash, back && spots.get(back.n));
    told();
    begin();
    dispatchEvent(new Event('piktly:page'));
  };
  if (calm() || !document.startViewTransition || document.hidden) swap();
  else {
    const t = document.startViewTransition(swap);
    t.ready.catch(() => {});
    t.finished.catch(() => {});
  }
}

/** Our own pages. Files, and parts alone on a stage, are opened as they are. */
const ours = (u: URL) =>
  u.origin === location.origin &&
  !/\.[a-z0-9]+$/i.test(u.pathname) &&
  !/^\/(stage|docs|r)(\/|$)/.test(u.pathname);
const link = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
  if (
    !a ||
    a.hasAttribute('download') ||
    (a.target && a.target !== '_self') ||
    /* a part that shows how links work */
    a.closest('[data-own]')
  )
    return null;
  const u = new URL(a.href, location.href);
  return ours(u) ? { a, u } : null;
};
/** Opens a page from code. */
export function go(href: string) {
  const u = new URL(href, location.href);
  if (ours(u) && bare(u) !== bare(location)) void change(u);
  else location.assign(u);
}
/** For a page that writes what is chosen on it into its address. */
export const note = (href: string) => {
  try {
    history.replaceState(history.state, '', href);
    at = bare(location);
  } catch {
    /* sandboxed */
  }
};

export function follow() {
  history.scrollRestoration = 'manual';
  mine = history.state?.n ?? mine;
  if (!history.state?.n) history.replaceState({ ...history.state, n: mine }, '');
  /* When the page is loaded anew after all, the browser knows best where you were. */
  addEventListener('pagehide', () => {
    history.scrollRestoration = 'auto';
  });
  addEventListener('pageshow', () => {
    history.scrollRestoration = 'manual';
  });
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const l = link(e);
    if (!l) return;
    /* The card you press goes with you, and becomes the top of the next page. */
    if (l.a.matches('[data-goes]')) {
      document.documentElement.dataset.card = '';
      l.a.closest<HTMLElement>('[data-card]')?.style.setProperty('view-transition-name', 'stage');
    }
    if (bare(l.u) === bare(location)) {
      if (l.u.hash) return;
      e.preventDefault();
      scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
      return;
    }
    e.preventDefault();
    void change(l.u);
  });
  /* It is on its way as soon as you point at it. */
  let soon = 0;
  const light = () => !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  addEventListener(
    'pointerover',
    (e) => {
      clearTimeout(soon);
      const l = e.pointerType === 'mouse' && light() ? link(e) : null;
      if (l && bare(l.u) !== bare(location)) soon = window.setTimeout(() => void ask(bare(l.u)), 70);
    },
    { passive: true },
  );
  for (const k of ['pointerdown', 'focusin'])
    addEventListener(
      k,
      (e) => {
        const l = light() ? link(e) : null;
        if (l && bare(l.u) !== bare(location)) void ask(bare(l.u));
      },
      { passive: true },
    );
  addEventListener('popstate', (e) => {
    const old = mine;
    spots.set(old, scrollY);
    const n = (e.state?.n as number | undefined) ?? Date.now();
    if (!e.state?.n) history.replaceState({ ...e.state, n }, '');
    if (bare(location) === at) {
      mine = n;
      scroll(location.hash, spots.get(n));
      return;
    }
    void change(new URL(location.href), { n });
  });
}
