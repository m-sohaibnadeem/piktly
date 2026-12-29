// Draws every page, for the build (scripts/prerender.mjs) and while developing (vite.config.ts).
import { renderToStaticMarkup } from 'react-dom/server';
import { CATEGORIES, META } from '@/data';
import { ensureAll } from '@/icons';
import { PAGES, categoryHref, partHref } from '@/links';
import { homePage } from './home';
import { iconFile, iconPage } from './icon';
import { fresh, lift, loadIslands, used } from './island';
import { Bar, Html, StageHtml, type Assets, type Page } from './layout';
import { allPage, browsePage, categoriesPage, categoryPage, notFoundPage } from './lists';
import { PARTS, backgroundsPage, componentsPage, partPage, sectionsPage, templatesPage } from './parts';
import { licencePage } from './licence';
import { TEXTS, llmsText } from './plain';
import { startPage } from './start';
export { TEXTS, llmsText };
export { PUBLISHED } from '@/data';

type Draw = (origin: string) => Page;
const LIST: Record<string, Draw> = {
  '/': homePage,
  '/components': componentsPage,
  '/sections': sectionsPage,
  '/backgrounds': backgroundsPage,
  '/templates': templatesPage,
  '/start': startPage,
  '/licence': licencePage,
  '/icons': browsePage,
  '/icons/a-z': allPage,
  '/categories': categoriesPage,
};
for (const p of PARTS) if (p.level !== 'page') LIST[partHref(p)] = (o) => partPage(p, o);
for (const l of PAGES)
  LIST[`/templates/${l.id}`] = (o) =>
    partPage(
      PARTS.find((p) => p.name === l.id)!,
      o,
      l,
    );
for (const c of CATEGORIES) LIST[categoryHref(c)] = (o) => categoryPage(c, o);
for (const m of META) LIST[`/icons/${m.name}`] ??= (o) => iconPage(m, o);
export const PATHS = Object.keys(LIST);
export const ICON_FILES = META.map((m) => m.name);
export const STAGES = [
  ...PARTS.filter((p) => p.level === 'section' || p.level === 'background').map((p) => [p.name, p.title]),
  ...PAGES.map((p) => [p.id, p.name]),
] as [string, string][];

const bars = new Map<string | undefined, string>(); // one for each word in it, not one for each page
const ready = Promise.all([ensureAll(), loadIslands()]);
export async function draw(path: string, a: Assets): Promise<{ found: boolean; text: string }> {
  await ready;
  const clean = path.length > 1 ? path.replace(/\/$/, '') : path;
  if (clean.startsWith('/stage/')) {
    const s = STAGES.find(([id]) => id === clean.slice(7));
    if (s) return { found: true, text: stage(s[0], s[1], '/src/stage.tsx', []) };
  }
  fresh();
  const page = (LIST[clean] ?? notFoundPage)(a.origin);
  let bar = bars.get(page.here);
  if (!bar) {
    bar = renderToStaticMarkup(<Bar here={page.here} />);
    bars.set(page.here, bar);
  }
  used.n = 1;
  used.all.add('islands/bar');
  used.now.add('islands/bar');
  const body = lift(renderToStaticMarkup(<>{page.body}</>));
  return {
    found: clean in LIST,
    text:
      '<!DOCTYPE html>\n' +
      renderToStaticMarkup(<Html page={page} body={body} bar={bar} style={used.style} a={a} />),
  };
}
export const stage = (
  id: string,
  title: string,
  js: string,
  css: string[],
  preload: string[] = [],
  font?: string,
) =>
  '<!DOCTYPE html>\n' +
  renderToStaticMarkup(<StageHtml id={id} title={title} js={js} css={css} preload={preload} font={font} />);
export const svg = (name: string) => iconFile(META.find((m) => m.name === name)!);
