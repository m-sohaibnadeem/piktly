import { COUNT } from '@/data';
import { PARTS as ALL, WHOLE, partHref } from '@/links';
import { Island } from './island';
import { FOOT, Head, NOTE, Stop, type Page } from './layout';
import { Whole } from './parts';
import { HOME } from '@/home';

/** What you do with it, and how much room it takes. */
const HANDS: [string, string, string?][] = [
  ['portrait', 'Wake them up.', 'wide'],
  ['signature', 'Sign it.'],
  ['flowing-number', 'Spend it.'],
  ['prompt-box', 'Ask it.', 'wide'],
  ['reorder-list', 'Carry it.'],
  ['hold-to-delete', 'Hold it.'],
  ['switch', 'Flip it.'],
  ['tabs', 'Slide it.', 'wide'],
  ['rating', 'Judge it.'],
];
const title = (n: string) => ALL.find((p) => p.name === n)!;
export const homePage = (origin: string): Page => ({
  path: '/',
  title: `Piktly: React templates you can take apart, and ${COUNT.toLocaleString('en')} icons`,
  foot: false,
  className: 'home',
  description: `Whole websites for React, made of ${ALL.length} parts that you can take one by one with the shadcn command, and ${COUNT.toLocaleString('en')} icons in ten styles. Free, MIT licence.`,
  data: [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Piktly', url: origin + '/' },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Piktly',
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any',
      url: origin + '/',
      license: 'https://opensource.org/license/mit',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  ],
  body: (
    <>
      <section className="first">
        <Head
          walks
          title="Templates you can take apart"
        >{`${WHOLE.length === 2 ? 'Two' : WHOLE.length} whole websites for React, and everything they are made of. Point at a piece and take only that, or take it all. Free.`}</Head>
        <Island name="islands/apart" props={{ ids: WHOLE.map((p) => p.id), origin, apart: true }} now />
      </section>
      <section className="hands">
        <header>
          <h2>
            <Stop>Every page is there</Stop>
          </h2>
          <p>Signing in, the app behind it, settings, a help centre and the page that is not found.</p>
        </header>
        <Whole />
        <p className="also">
          <a href="/templates">All templates</a>
        </p>
      </section>
      <section className="hands">
        <header>
          <h2>
            <Stop>Go on, touch them</Stop>
          </h2>
          <p>
            Each one has a single idea, and the idea is all of it. These are the real components, not films of
            them.
          </p>
        </header>
        <div className="cards">
          {HANDS.map(([n, say, wide]) => (
            <article key={n} data-card="" className={`card${wide ? ' wide' : ''}`}>
              <Island name={`samples/${n}`} className="sample" />
              <h3>
                <b>{say}</b>{' '}
                <a data-goes="" href={partHref(title(n))}>
                  {title(n).title}
                </a>
              </h3>
            </article>
          ))}
        </div>
        <p className="also">
          <a href="/components">{`All ${ALL.filter((p) => p.level === 'component').length} components`}</a>
        </p>
      </section>
      <section className="sea">
        <header>
          <h2>
            <Stop>{`All ${COUNT.toLocaleString('en')} of them`}</Stop>
          </h2>
          <p>Every icon we have is in this picture. Take the lens, and change the style.</p>
        </header>
        <Island name="islands/field" className="field-land" />
        <p className="also">
          <a href="/icons">Look for one by what it means</a>
        </p>
      </section>
      <section className="take last">
        <div>
          <h2>
            <Stop>One command, and it is yours</Stop>
          </h2>
          <p>
            The files are copied into your project. No package to wait for, and nothing hidden: you can change
            every line. <a href="/start">How to begin</a>
          </p>
        </div>
        <Island
          name="islands/code"
          props={{
            label: 'Add Plainrun',
            files: [
              ['npm', 'npx shadcn@latest add'],
              ['pnpm', 'pnpm dlx shadcn@latest add'],
              ['yarn', 'yarn dlx shadcn@latest add'],
              ['bun', 'bunx --bun shadcn@latest add'],
            ].map(([name, c]) => ({
              name,
              lang: 'sh',
              code: `${c} ${origin || HOME}/r/plainrun.json`,
            })),
          }}
        />
      </section>
      <Island name="islands/closing" props={{ links: FOOT, note: NOTE }} className="end" />
    </>
  ),
});
