// One icon's own page.
import { COUNTS, META, PUBLISHED, TABS, VARIANTS, related, snippets, svgOf, type Meta } from '@/data';
import { ICONS } from '@/icons';
import { categoryHref, iconHref } from '@/links';
import { Crumbs, IconLinks, Svg, crumbData, json, type Page } from './layout';
import { CATEGORY_TEXT } from './text';

const words = (n: string) => n.replaceAll('-', ' ');
export const label = (n: string) => {
  const w = words(n);
  return w[0].toUpperCase() + w.slice(1);
};
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
/** Other names that say something new: not numbered copies, nor the same words in another order. */
function otherNames(m: Meta) {
  const own = new Set(m.name.split('-'));
  return m.aliases
    .filter((x) => !/\d/.test(x) && x.split('-').some((w) => !own.has(w) && !own.has(w.replace(/s$/, ''))))
    .map(words);
}
/** What it is for: its tags, without the words already in its name. */
function uses(m: Meta) {
  const own = new Set(m.name.split('-'));
  const t = m.tags.filter((x) => !own.has(x) && x !== 'badge');
  return (t.length ? t : m.tags).map(words);
}
const an = (w: string) => (/^[aeiou]/i.test(w) && !/^(us|uni|ut|eu|one)/i.test(w) ? 'an' : 'a');

export function iconPage(m: Meta, origin: string): Page {
  const { name } = m;
  const L = label(name);
  const w = words(name);
  const also = otherNames(m);
  const path = iconHref(name);
  const heading = /\bicons?$/.test(w) ? L : `${L} icon`;
  const named = also.length ? ` (${also.slice(0, 2).join(', ')})` : '';
  const title =
    [
      `${heading}${named}: free SVG in ten styles | Piktly`,
      `${heading}${named}: free SVG | Piktly`,
      `${heading}: free SVG in ten styles | Piktly`,
    ].find((t) => t.length <= 62) ?? `${heading}: free SVG | Piktly`;
  const description = `Free ${w} icon as SVG and PNG, in ten styles from Thin to Bulk.${also.length ? ` Also known as ${list(also.slice(0, 3))}.` : ` For ${list(uses(m).slice(0, 3))}.`} Code for React, Vue, Svelte, Flutter and SwiftUI. MIT licence.`;
  const near = related(m, 21);
  const peers = META.filter((o) => o.category === m.category);
  const at = peers.indexOf(m);
  const prev = peers[at - 1];
  const next = peers[at + 1];
  const code = snippets(name, 'line');
  const family = META.filter((o) => o.base === (m.base ?? name) && o !== m).length;
  return {
    path,
    title,
    description,
    here: '/icons',
    text: true,
    data: [
      crumbData(origin, [
        ['Icons', '/icons'],
        [m.category, categoryHref(m.category)],
        [L, path],
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ImageObject',
        name: heading,
        description,
        contentUrl: `${origin}${path}.svg`,
        url: origin + path,
        encodingFormat: 'image/svg+xml',
        keywords: [w, ...also, ...m.tags].join(', '),
        license: 'https://opensource.org/license/mit',
        acquireLicensePage: origin + path,
        creditText: 'Piktly',
        creator: { '@type': 'Organization', name: 'Piktly', url: origin + '/' },
        copyrightNotice: 'Piktly, MIT licence',
      },
    ],
    body: (
      <>
        <article data-plain-icon="" data-name={name} className="icon">
          <div className="icon-view" id="preview">
            <span className="keylines" aria-hidden="true" />
            <div>
              <img src={`${path}.svg`} width="512" height="512" alt={heading} />
            </div>
          </div>
          <div className="icon-words">
            <Crumbs
              items={[
                ['Icons', '/icons'],
                [m.category, categoryHref(m.category)],
              ]}
            />
            <h1>{heading}</h1>
            <p>
              {`${an(w) === 'an' ? 'An' : 'A'} ${w}${/\bicons?$/.test(w) ? '' : ' icon'} for ${list(uses(m).slice(0, 5))}`}
              , drawn once on a 24px grid and ready in ten styles.
              {also.length > 0 && (
                <> Other icon sets call it {list(also.slice(0, 6))}; those names work here too.</>
              )}
            </p>
            <div className="styles" role="group" aria-label="Style">
              {VARIANTS.map(([v, l]) => (
                <button key={v} type="button" data-style={v} aria-pressed={v === 'line'}>
                  <Svg name={name} variant={v} size={28} />
                  <span>{l}</span>
                </button>
              ))}
            </div>
            <div className="pkm-base do">
              <button type="button" data-copy="svg" className="pkm-pill" data-strong="">
                <Svg name="copy" size={16} />
                <span>Copy SVG</span>
              </button>
              <a href={`${path}.svg`} download={`${name}.svg`} data-save="svg" className="pkm-pill">
                <Svg name="download" size={16} />
                SVG
              </a>
              <button type="button" data-save="png" className="pkm-pill">
                <Svg name="download" size={16} />
                PNG
              </button>
              <span className="sizes" aria-hidden="true">
                {[16, 20, 24, 32].map((z) => (
                  <Svg key={z} name={name} size={z} />
                ))}
              </span>
            </div>
            <section className="snippets" aria-label="Code">
              <div role="tablist" aria-label="Framework">
                {TABS.map(([k, l], i) => (
                  <button
                    key={k}
                    id={`t-${k}`}
                    type="button"
                    role="tab"
                    aria-controls={`c-${k}`}
                    aria-selected={!i}
                    tabIndex={i ? -1 : 0}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {TABS.map(([k], i) => (
                <div
                  key={k}
                  id={`c-${k}`}
                  role="tabpanel"
                  aria-labelledby={`t-${k}`}
                  hidden={!!i}
                  className="pkm-base"
                >
                  <button type="button" data-copy={k} className="pkm-pill" data-small="">
                    <span>Copy</span>
                  </button>
                  <pre tabIndex={0}>
                    <code>{code[k]}</code>
                  </pre>
                </div>
              ))}
            </section>
            {!PUBLISHED && (
              <p className="soon">The packages are not on npm yet. The SVG works today, in every style.</p>
            )}
          </div>
        </article>
        <section className="group">
          <header>
            <h2>Close to {w}</h2>
            {family > 1 && <p>{family + 1} icons share one base drawing.</p>}
          </header>
          <IconLinks items={near.length ? near : peers.filter((o) => o !== m).slice(0, 21)} />
        </section>
        <section className="family">
          <div>
            <h2>Find it under</h2>
            <ul className="chips">
              {m.categories.map((c) => (
                <li key={c}>
                  <a href={categoryHref(c)}>
                    {CATEGORY_TEXT[c][0]}
                    <small>{COUNTS[c]}</small>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Names and words</h2>
            <p>{[...m.aliases, ...m.tags.filter((t) => !m.aliases.includes(t))].join(', ')}</p>
          </div>
        </section>
        <nav aria-label="Next and previous icon" className="onward">
          {prev ? (
            <a rel="prev" href={iconHref(prev.name)}>
              <small>Before</small>
              {prev.name}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a rel="next" href={iconHref(next.name)}>
              <small>Next</small>
              {next.name}
            </a>
          )}
        </nav>
        <script id="icon-data" type="application/json" dangerouslySetInnerHTML={json(ICONS[name])} />
      </>
    ),
  };
}
/** The file behind the page's image and its download: black, large enough for image search. */
export const iconFile = (m: Meta) =>
  svgOf(m.name, 'line', null, 512).replaceAll('currentColor', '#000').replace(' aria-hidden="true"', '') +
  '\n';
