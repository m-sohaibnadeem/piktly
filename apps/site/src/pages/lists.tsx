// The pages that lead to icons: the browser, a category, all categories, A to Z, and "not found".
import { CATEGORIES, COUNT, COUNTS, META, REP, type Meta } from '@/data';
import { categoryHref, iconHref } from '@/links';
import { Island } from './island';
import { Crumbs, Head, IconLinks, Svg, crumbData, type Page } from './layout';
import { CATEGORY_TEXT } from './text';

const of = (c: string) => META.filter((m) => m.categories.includes(c));
const N = COUNT.toLocaleString('en');
const here = '/icons';
export const browsePage = (origin: string): Page => ({
  path: '/icons',
  here,
  title: `${N} free icons in ten styles | Piktly`,
  description: `Search ${N} free icons by what they mean, in ten styles from Thin to Bulk. Copy SVG or JSX, or download PNG. For React, Vue, Svelte, Flutter and SwiftUI.`,
  data: [crumbData(origin, [['Icons', '/icons']])],
  body: (
    <>
      <Head
        title={
          <>
            {N} icons,
            <br />
            one pen
          </>
        }
      >
        Say what you mean, not what it is called. Each icon comes in ten styles, and the same drawing is
        behind all of them.
      </Head>
      <Island name="islands/browser" now className="browser" />
      <noscript>
        <style>{'.browser{display:none}'}</style>
        <ul className="chips">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <a href={categoryHref(c)}>
                {c}
                <small>{COUNTS[c]}</small>
              </a>
            </li>
          ))}
        </ul>
      </noscript>
      <p className="also">
        <a href="/categories">By subject</a>
        <a href="/icons/a-z">A to Z</a>
      </p>
    </>
  ),
});
export function categoryPage(c: string, origin: string): Page {
  const [title, about] = CATEGORY_TEXT[c];
  const items = of(c);
  const path = categoryHref(c);
  const some = items
    .filter((m) => !m.base)
    .slice(0, 5)
    .map((m) => m.name.replaceAll('-', ' '))
    .join(', ');
  return {
    path,
    here,
    title: `${title}: ${items.length} free SVG icons | Piktly`,
    description: `${items.length} free ${title[0].toLowerCase() + title.slice(1)} in ten styles, including ${some}. SVG and PNG, with code for React, Vue, Svelte, Flutter and SwiftUI.`,
    data: [
      crumbData(origin, [
        ['Icons', '/icons'],
        ['Categories', '/categories'],
        [c, path],
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description: about,
        url: origin + path,
        license: 'https://opensource.org/license/mit',
      },
    ],
    body: (
      <>
        <Head
          title={title}
          over={
            <Crumbs
              items={[
                ['Icons', '/icons'],
                ['By subject', '/categories'],
              ]}
            />
          }
        >
          {about} {items.length} icons, each in ten styles.
        </Head>
        <p className="also start">
          <a href={`/icons?c=${encodeURIComponent(c)}`}>Try them in every style</a>
        </p>
        <IconLinks items={items} />
        <section className="family">
          <div>
            <h2>Other subjects</h2>
            <ul className="chips">
              {CATEGORIES.filter((o) => o !== c).map((o) => (
                <li key={o}>
                  <a href={categoryHref(o)}>{o}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </>
    ),
  };
}
export const categoriesPage = (origin: string): Page => ({
  path: '/categories',
  here,
  title: `Icon categories: ${N} free icons by subject | Piktly`,
  description: `Browse ${N} free icons in ${CATEGORIES.length} categories, from animals and arrows to weather and writing. Every icon comes in ten styles.`,
  data: [
    crumbData(origin, [
      ['Icons', '/icons'],
      ['Categories', '/categories'],
    ]),
  ],
  body: (
    <>
      <Head title="Icons by subject" over={<Crumbs items={[['Icons', '/icons']]} />}>
        {CATEGORIES.length} subjects. An icon can be in more than one.
      </Head>
      <ul className="subjects">
        {CATEGORIES.map((c) => {
          const show = [
            META.find((m) => m.name === REP[c])!,
            ...of(c).filter((m) => !m.base && m.name !== REP[c]),
          ].slice(0, 5);
          return (
            <li key={c}>
              <a href={categoryHref(c)}>
                <span aria-hidden="true">
                  {show.map((m) => (
                    <Svg key={m.name} name={m.name} size={26} />
                  ))}
                </span>
                <b>{c}</b>
                <small>{COUNTS[c]}</small>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  ),
});
export function allPage(origin: string): Page {
  const by = new Map<string, Meta[]>();
  for (const m of [...META].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const k = m.name[0];
    by.set(k, [...(by.get(k) ?? []), m]);
  }
  return {
    path: '/icons/a-z',
    here,
    title: `All ${N} icons, A to Z | Piktly`,
    description: `Every Piktly icon by name, from ${[...by.values()][0][0].name} to ${[...by.values()].at(-1)!.at(-1)!.name}. Free SVG icons in ten styles.`,
    data: [
      crumbData(origin, [
        ['Icons', '/icons'],
        ['A to Z', '/icons/a-z'],
      ]),
    ],
    body: (
      <>
        <Head title="A to Z" over={<Crumbs items={[['Icons', '/icons']]} />}>
          All {N} icons by name.
        </Head>
        <nav aria-label="Letters" className="letters">
          {[...by.keys()].map((k) => (
            <a key={k} href={'#' + k}>
              {k}
            </a>
          ))}
        </nav>
        {[...by].map(([k, items]) => (
          <section key={k} id={k} className="letter">
            <h2>{k}</h2>
            <ul>
              {items.map((m) => (
                <li key={m.name}>
                  <a href={iconHref(m.name)}>{m.name}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    ),
  };
}
export const notFoundPage = (): Page => ({
  path: '/404',
  index: false,
  title: 'Page not found | Piktly',
  description: 'This page does not exist.',
  data: [],
  body: (
    <div id="missing" className="lost">
      <Island name="islands/lost" now />
    </div>
  ),
});
