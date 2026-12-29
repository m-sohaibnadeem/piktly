// The four galleries, and a page for every motion part.
import GROUPS from '@/content/groups.json';
import KINDS from '@/content/kinds.json';
import WORLDS from '@/content/worlds.json';
import HEIGHTS from '@/content/heights.json';
import { KNOBS } from '@/content/knobs';
import PARTS_ from '@/content/parts.json';
import PROPS from '@/content/props.json';
import SITE_LIST from '@/content/sites.json';
import { LEVEL, PAGES, SINGLE, WHOLE, partHref, type Level } from '@/links';
import { Island } from './island';
import { Crumbs, Head, Stop, crumbData, cx, type Page } from './layout';
import { HOME } from '@/home';

type Part = {
  name: string;
  title: string;
  about: string;
  level: Level;
  group?: string;
  uses: string[];
  files: number;
  motion?: true;
  example: string;
};
type Prop = { name: string; type: string; needed?: boolean; default?: string; about: string };
export const PARTS = PARTS_ as Part[];
const BY = new Map(PARTS.map((p) => [p.name, p]));
const of = (level: Level) => PARTS.filter((p) => p.level === level);
/** These need room to show what they do. */
const WIDE = new Set([
  'workflow-writer',
  'workflow-canvas',
  'job-text',
  'run-timeline',
  'run-map',
  'permission-table',
  'spend-limit',
  'schedule-picker',
  'connection-list',
  'bill-list',
  'prompt-box',
  'agent-steps',
  'streaming-answer',
  'sources',
  'suggested-edit',
  'line-chart',
  'carousel',
  'opening',
  'maze',
  'one-line',
  'paper-plane',
  'empty-state',
  'try-again',
  'audio-player',
  'file-upload',
  'tabs',
  'portrait',
  'marker',
  'draft-letter',
  'answer-source',
  'week-report',
  'time-slips',
  'open-book',
  'page-shelf',
  'paper-friend',
  'paper-letters',
  'paper-sky',
  'cut-strip',
  'bike-road',
  'work-day',
  'language-bubbles',
]);
const FULL = new Set([
  'workflow-writer',
  'run-map',
  'member-list',
  'run-timeline',
  'run-list',
  'day-bars',
  'record-log',
  'approval-queue',
  'tool-ring',
  'ring-picker',
  'week-piece',
  'book',
  'bookshelf',
  'picture-line',
  'usage-meter',
  'email-sign-up',
  'table',
  'source-book',
  'week-stacks',
]);
/** The tallest these get while you change them, so that the sentence below stays where your finger is. */
const ROOM: Record<string, number> = {
  'approve-action': 600,
  carousel: 662,
  'line-chart': 748,
  'tree-rings': 616,
};
const first = (s: string) => /^.*?[.!?](?=\s|$)/.exec(s)?.[0] ?? s;
const height = (id: string) => (HEIGHTS as Record<string, number>)[id] ?? 760;

export const Card = ({ p, wide }: { p: Part; wide?: boolean }) => (
  <article
    data-card=""
    id={p.name}
    className={cx('card', wide && 'wide', wide && FULL.has(p.name) && 'full')}
  >
    <Island name={`samples/${p.name}`} className="sample" />
    <h3>
      <a data-goes="" href={partHref(p)}>
        {p.title}
      </a>
    </h3>
  </article>
);
const Shot = ({ id, alt }: { id: string; alt: string }) => (
  <span className="shot">
    <img
      src={`/shots/${id}-light.webp`}
      alt={alt}
      width="1200"
      height="780"
      loading="lazy"
      decoding="async"
      data-light=""
    />
    <img
      src={`/shots/${id}-dark.webp`}
      alt=""
      aria-hidden="true"
      width="1200"
      height="780"
      loading="lazy"
      decoding="async"
      data-dark=""
    />
  </span>
);

export const componentsPage = (origin: string): Page => ({
  path: '/components',
  here: '/components',
  title: `${of('component').length} motion components for React and shadcn | Piktly`,
  data: [crumbData(origin, [['Components', '/components']])],
  description:
    'Motion components for React with one idea each: nothing pops up, and everything grows out of what you pressed. Copy them into your project with the shadcn command.',
  body: (
    <>
      <Head walks title={`${of('component').length} things\nto press`}>
        All of these are real. Pull them, type in them, press them. Then take the ones you like with one
        command.
      </Head>
      <section className="yours">
        <header>
          <h2>
            <Stop>Write how it feels</Stop>
          </h2>
          <p>Write one line in your own hand, and everything on this page answers in it.</p>
        </header>
        <Island name="islands/hand" now />
      </section>
      <nav className="jump" aria-label="Kinds of components">
        {GROUPS.map((g) => (
          <a key={g.id} href={'#' + g.id}>
            {g.title}
            <small>{g.items.length}</small>
          </a>
        ))}
      </nav>
      {GROUPS.map((g) => (
        <section key={g.id} id={g.id} className="group">
          <header>
            <h2>
              <Stop>{g.title}</Stop>
            </h2>
            <p>{g.about}</p>
          </header>
          <div className="cards">
            {g.items.map((n) => (
              <Card key={n} p={BY.get(n)!} wide={WIDE.has(n) || FULL.has(n)} />
            ))}
          </div>
        </section>
      ))}
    </>
  ),
});
export const sectionsPage = (origin: string): Page => ({
  path: '/sections',
  here: '/sections',
  title: `${of('section').length} landing page sections for React | Piktly`,
  data: [crumbData(origin, [['Sections', '/sections']])],
  description:
    'Whole sections for React pages: first screens, pricing, checkout, calls to action, footers, a dashboard and more. Each one is a single file that you copy with the shadcn command.',
  body: (
    <>
      <Head
        title={
          <>
            A page, one part
            <br />
            at a time
          </>
        }
      >
        Each section does one thing from beginning to end. A checkout that takes the order, a sign-in that
        checks the code.
      </Head>
      <nav className="jump" aria-label="Kinds of sections">
        {KINDS.map((k) => (
          <a key={k.id} href={'#' + k.id}>
            {k.title}
            <small>{k.items.length}</small>
          </a>
        ))}
      </nav>
      {KINDS.map((k) => (
        <section key={k.id} id={k.id} className="group">
          <header>
            <h2>
              <Stop>{k.title}</Stop>
            </h2>
            <p>{k.about}</p>
          </header>
          <div className="views">
            {k.items
              .map((n) => BY.get(n)!)
              .map((p) => (
                <article key={p.name} data-card="" className={cx('view', BIG.has(p.name) && 'big')}>
                  <a data-goes="" href={partHref(p)}>
                    <Shot id={p.name} alt={`${p.title}, as it looks on a page`} />
                    <h3>{p.title}</h3>
                    <p>{said(first(p.about))}</p>
                  </a>
                </article>
              ))}
          </div>
        </section>
      ))}
    </>
  ),
});
/** The whole websites, large, each with what is in it. */
export const Whole = ({ level = 3 }: { level?: 2 | 3 }) => {
  const H = `h${level}` as 'h2';
  return (
    <div className="wholes">
      {WHOLE.map((p) => {
        const part = BY.get(p.id)!;
        return (
          <article key={p.id} data-card="" className="view whole">
            <a data-goes="" href={`/templates/${p.id}`}>
              <Shot id={p.id} alt={`The landing page of ${p.name}`} />
              <H>{p.name}</H>
              <p>
                {p.title}. {p.about}
              </p>
            </a>
            <p className="facts">
              <span>{p.whole!.length} kinds of pages</span>
              <span>{part.uses.length} parts</span>
              <span>Free</span>
            </p>
          </article>
        );
      })}
    </div>
  );
};
export const templatesPage = (origin: string): Page => ({
  path: '/templates',
  here: '/templates',
  title: 'Templates for React and shadcn, whole websites and landing pages | Piktly',
  data: [crumbData(origin, [['Templates', '/templates']])],
  description: `${WHOLE.map((p) => p.name).join(' and ')} are whole websites for React, with the app, the settings and the sign-in. ${SINGLE.length} more are landing pages. Each comes with one shadcn command, and so does every part in it.`,
  body: (
    <>
      <Head
        title={
          <>
            Begin with
            <br />a whole website
          </>
        }
      >
        Take one, and write your own words into it. Each brings only what it shows. The companies are made up,
        and all of it is free.
      </Head>
      <Whole level={2} />
      <section className="group">
        <header>
          <h2>
            <Stop>One page each</Stop>
          </h2>
          <p>{SINGLE.length} landing pages, each with a first screen of its own.</p>
        </header>
        <div className="views two">
          {SINGLE.map((p) => (
            <article key={p.id} data-card="" className="view">
              <a data-goes="" href={`/templates/${p.id}`}>
                <Shot id={p.id} alt={`A landing page: ${p.title.toLowerCase()}`} />
                <h3>{p.name}</h3>
                <p>
                  {p.title}. {p.about}
                </p>
              </a>
            </article>
          ))}
        </div>
      </section>
    </>
  ),
});
const BIG = new Set([
  'hero',
  'opening-marble',
  'opening-knit',
  'journal',
  'call-cover',
  'how-it-works',
  'compare-plans',
  'onboarding',
  'not-found',
  'opening-whale',
  'opening-mist',
  'bento-grid',
  'feature-grid',
  'pricing',
  'footer-dots',
  'dashboard',
  'opening-product',
  'agent-start',
  'story-steps',
  'help-shelf',
  'demo-booking',
  'closing-start',
  'footer-paper',
  'agent-inbox',
  'opening-window',
  'closing-glass',
  'feature-tiles',
  'app-frame',
  'sheet-sign-in',
]);
const HAND: Record<string, string> = {
  horizon: 'Press the water.',
  'dot-ground': 'Press it, and a wave goes out from there.',
  marble: 'Press it, and ink falls in.',
  knit: 'Press it, and it gets a hole.',
  meadow: 'Go through the grass with your hand.',
  flock: 'Press, and they all fly up.',
  contours: 'The hills rise under your hand.',
  rooftops: 'Press a house, and somebody comes home.',
  'open-sea': 'Press the water, and the boat goes there.',
  'night-sky': 'Join the stars with your hand.',
  rain: 'Your hand gets an umbrella.',
  forest: 'Hold still, and the fireflies come.',
  sand: 'Rake it, or drop a stone.',
  folds: 'Lay it flat with your hand.',
  pins: 'Put your hand under them.',
  clouds: 'Your hand is the wind.',
  moon: 'Take the light around it.',
  whale: 'It goes after your hand.',
  glass: 'Carry the light between the leaves.',
  mist: 'Your hand has the light.',
  pool: 'Draw through the water.',
};
export const backgroundsPage = (origin: string): Page => ({
  path: '/backgrounds',
  here: '/backgrounds',
  title: 'Living backgrounds for React | Piktly',
  data: [crumbData(origin, [['Backgrounds', '/backgrounds']])],
  description: `${of('background').length} animated backgrounds for React in four kinds: places outdoors, drawn in pen lines, materials that you can touch, pictures that are made of dots, and things that one light goes through.`,
  body: (
    <>
      <Head
        title={
          <>
            {of('background').length} places
            <br />
            for your words
          </>
        }
      >
        No pictures and no video. All of it is computed while you look at it, and all of it answers your hand.
      </Head>
      <nav className="jump" aria-label="Kinds of backgrounds">
        {WORLDS.map((w) => (
          <a key={w.id} href={'#' + w.id}>
            {w.title}
            <small>{w.items.length}</small>
          </a>
        ))}
      </nav>
      {WORLDS.map((w) => (
        <section key={w.id} id={w.id} className="group">
          <header>
            <h2>
              <Stop>{w.title}</Stop>
            </h2>
            <p>{w.about}</p>
          </header>
          <div className="places">
            {w.items
              .map((n) => BY.get(n)!)
              .map((p) => (
                <article key={p.name} data-card="" className="place">
                  <Island name="islands/scene" props={{ name: p.name }} className="place-scene" />
                  <div>
                    <div id={p.name + '-words'}>
                      <h2>
                        <a data-goes="" href={partHref(p)}>
                          {p.title}
                        </a>
                      </h2>
                      <p>{HAND[p.name]}</p>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </section>
      ))}
    </>
  ),
});

/** Words with `code` in them. */
const said = (t: string) =>
  t.split(/`([^`]+)`/).map((x, i) =>
    i % 2 ? (
      <code key={i} className="word">
        {x}
      </code>
    ) : (
      x
    ),
  );
const Table = ({ rows }: { rows: Prop[] }) => (
  <div className="props">
    <table>
      <thead>
        <tr>
          <th scope="col">Prop</th>
          <th scope="col">What it does</th>
          <th scope="col">Without it</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <th scope="row">
              <code>{r.name}</code>
              {r.needed && <small>needed</small>}
            </th>
            <td>
              {said(r.about)}
              <code>{r.type}</code>
            </td>
            <td>{r.default ? <code>{r.default}</code> : <span className="quiet">–</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
const install = (origin: string, name: string) => {
  const url = `${origin || HOME}/r/${name}.json`;
  return (
    [
      ['npm', 'npx shadcn@latest add'],
      ['pnpm', 'pnpm dlx shadcn@latest add'],
      ['yarn', 'yarn dlx shadcn@latest add'],
      ['bun', 'bunx --bun shadcn@latest add'],
    ] as const
  ).map(([n, c]) => ({ name: n, lang: 'sh', code: `${c} ${url}` }));
};
/** For somebody who lets an agent do it. */
const asking = (origin: string, title: string, path: string) => ({
  name: 'Your agent',
  lang: 'txt',
  code: `Read ${origin || HOME}${path}.md and add ${title} from Piktly to this project.`,
});
const tsx = (p: Part) => [{ name: 'example.tsx', lang: 'tsx', code: p.example }];

type Site = {
  name: string;
  of: string;
  title: string;
  about: string;
  routes: { to: string; title: string; file: string }[];
  yours: [string, string][];
};
export const SITES = SITE_LIST as unknown as Site[];
/** Where its pages are, and what to change first. */
const SiteWords = ({ site }: { site: Site }) => (
  <>
    <section className="take">
      <div>
        <h2>Make it yours</h2>
        <p>
          All of it is in <code className="word">components/piktly/{site.of}</code>. Begin with the words.
        </p>
      </div>
      <dl className="places-of">
        {site.yours.map(([f, t]) => (
          <div key={f}>
            <dt>
              <code>{f}</code>
            </dt>
            <dd>{t}</dd>
          </div>
        ))}
      </dl>
    </section>
    <section className="take">
      <div>
        <h2>Its pages</h2>
        <p>
          {site.routes.length} files in <code className="word">app</code>, each of a few lines.
        </p>
      </div>
      <dl className="places-of">
        {site.routes.map((r) => (
          <div key={r.file}>
            <dt>{r.title}</dt>
            <dd>
              <code>{r.to || r.file.replace('app/', '')}</code>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  </>
);

/** One part. `look` says how a template begins. */
export function partPage(p: Part, origin: string, look?: (typeof PAGES)[number]): Page {
  const level = p.level;
  const docs = (
    PROPS as unknown as Record<
      string,
      { parts: { name: string; about: string; props: Prop[] }[]; types: { name: string; code: string }[] }
    >
  )[p.name];
  const list =
    level === 'page'
      ? PAGES.map((x) => ({ href: `/templates/${x.id}`, title: x.name, id: x.id }))
      : of(level).map((x) => ({ href: partHref(x), title: x.title, id: x.name }));
  const id = look?.id ?? p.name;
  const at = list.findIndex((x) => x.id === id);
  const prev = list[at - 1] ?? list.at(-1)!;
  const next = list[(at + 1) % list.length];
  const title = look ? look.name : p.title;
  const path = look ? `/templates/${look.id}` : partHref(p);
  const inside = p.uses.map((n) => BY.get(n)!).filter(Boolean);
  const within = PARTS.filter((x) => x.uses.includes(p.name));
  const Links = ({ of: a }: { of: Part[] }) => (
    <ul className="chips">
      {a.map((x) => (
        <li key={x.name}>
          <a href={partHref(x)}>{x.title}</a>
        </li>
      ))}
    </ul>
  );
  const tall =
    level === 'page' ||
    level === 'background' ||
    /^(opening-|hero|navigation-bar|sign-in|ai-chat|closing|story-opening|help-shelf|door-)/.test(p.name);
  const site = SITES.find((x) => x.of === p.name);
  return {
    path,
    here: LEVEL[level][2],
    text: true,
    title: look
      ? `${title}: a React ${look.whole ? 'template' : 'landing page'}, ${look.title.toLowerCase()} | Piktly`
      : `${title}: a React ${level === 'background' ? 'background' : level} for shadcn | Piktly`,
    description:
      `${look ? `A ${look.whole ? 'whole website' : 'landing page'} for React. ${look.title}. ${look.about}` : p.about.replaceAll('`', '')} Copy it with one shadcn command. MIT licence.`.slice(
        0,
        250,
      ),
    data: [
      crumbData(origin, [
        [LEVEL[level][1], LEVEL[level][2]],
        [title, path],
      ]),
    ],
    body: (
      <>
        <Head title={title} over={<Crumbs items={[[LEVEL[level][1], LEVEL[level][2]]]} />}>
          {look ? `${look.title}. ${look.about}` : said(p.about)}
        </Head>
        <div
          className={cx('stage', level === 'component' ? 'inline' : 'framed')}
          style={ROOM[p.name] ? ({ '--room': `${ROOM[p.name]}px` } as object) : undefined}
        >
          {level === 'component' ? (
            <Island name={`samples/${p.name}`} now className="sample" />
          ) : level === 'page' ? (
            <Island name="islands/apart" props={{ ids: [id], origin }} now />
          ) : (
            <Island
              name="islands/frame"
              props={{ id, title, h: tall ? 760 : height(id), tall: tall || undefined }}
              now
              className="frame"
            />
          )}
        </div>
        <section className="take">
          <div>
            <h2>Take it</h2>
            <p>
              {site ? (
                `Into a new Next.js project: every page at its address, the font, and links that don’t reload. It asks before it takes the place of your first page.`
              ) : (
                <>
                  {p.files} files go into your project, and they are yours to change.{' '}
                  {level === 'component'
                    ? p.motion
                      ? 'Motion comes along if you don’t have it.'
                      : 'It needs no package.'
                    : 'Everything it is made of comes along.'}
                </>
              )}{' '}
              <a href="/start#once">First time? Begin here.</a>
            </p>
          </div>
          <Island
            name="islands/code"
            props={{
              label: 'Install',
              files: [...install(origin, site?.name ?? p.name), asking(origin, title, path)],
            }}
            now
          />
        </section>
        {site && <SiteWords site={site} />}
        {level === 'component' && (
          <section className="tuning">
            <header>
              <h2>{KNOBS[p.name] ? 'Say how you want it' : 'Use it'}</h2>
              {KNOBS[p.name] && <p>Press a word, or pull it. The code says the same.</p>}
            </header>
            <Island name="islands/tune" props={{ name: p.name, code: p.example }} now />
          </section>
        )}
        {level === 'component' && (
          <section className="tuning yours">
            <header>
              <h2>Write how it feels</h2>
              <p>
                How you turn becomes the corners, how fast you go the pace, how far you swing the bounce. Of
                this, and of every other part.
              </p>
            </header>
            <Island name="islands/hand" />
            <Island name="islands/feel-css" className="yours-css" />
          </section>
        )}
        {level !== 'component' && !site && (
          <section className="take">
            <div>
              <h2>Use it</h2>
              <p>
                <a href={`/stage/${id}`}>See it alone on a page</a>
              </p>
            </div>
            <Island name="islands/code" props={{ label: 'Example', files: tsx(p) }} />
          </section>
        )}
        {docs?.parts.some((x) => x.props.length) && (
          <section className="docs">
            <h2>Props</h2>
            {docs.parts
              .filter((x) => x.props.length)
              .map((x) => (
                <div key={x.name}>
                  {docs.parts.length > 1 && <h3>{x.name}</h3>}
                  <Table rows={x.props} />
                </div>
              ))}
            {docs.types.length > 0 && (
              <details>
                <summary>
                  {docs.types.length === 1 ? 'The type it uses' : `The ${docs.types.length} types it uses`}
                </summary>
                {docs.types.map((t) => (
                  <pre key={t.name}>
                    <code>{t.code}</code>
                  </pre>
                ))}
              </details>
            )}
          </section>
        )}
        <section className="reading">
          <Island name="islands/files" props={{ name: p.name, count: p.files }} />
        </section>
        {(inside.length > 0 || within.length > 0) && (
          <section className="family">
            {inside.length > 0 && (
              <div>
                <h2>Made of</h2>
                <Links of={inside} />
              </div>
            )}
            {within.length > 0 && (
              <div>
                <h2>Also in</h2>
                <Links of={within} />
              </div>
            )}
          </section>
        )}
        <nav className="onward" aria-label="More of these">
          <a rel="prev" href={prev.href}>
            <small>Before</small>
            {prev.title}
          </a>
          <a rel="next" href={next.href}>
            <small>Next</small>
            {next.title}
          </a>
        </nav>
      </>
    ),
  };
}
