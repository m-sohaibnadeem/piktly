// The frame every page shares: what is in the head, the bar at the top, and the last words.
import type { ReactNode } from 'react';
import { BrandMark } from '@/brand';
import { COUNT, GITHUB, PUBLISHED, svgOf, type Meta, type Variant } from '@/data';
import { DOCS, PARTS, iconHref } from '@/links';
import { Island, used } from './island';

/** `css` and `preload` get the islands of a page, and say which files they need. */
export type Assets = {
  origin: string;
  js: string;
  font?: string;
  css: (names: string[]) => string[];
  preload: (names: string[]) => string[];
};
export type Page = {
  path: string;
  title: string;
  description: string;
  data?: object[];
  body: ReactNode;
  index?: boolean;
  /** Which word in the bar it stands under. */
  here?: string;
  /** It ends in a way of its own. */
  foot?: false;
  /** It can also be read as plain text, at the same address with .md. */
  text?: boolean;
  className?: string;
};

const THEME = `(function(d){var s={};try{s=JSON.parse(localStorage.getItem('piktly-site')||'{}')}catch(e){}d.dataset.theme=(s.dark!=null?s.dark:matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';try{s=JSON.parse(localStorage.getItem('piktly-feel')||'{}');for(var k in s)if(/^(round|pace|bounce)$/.test(k)&&isFinite(s[k]))d.style.setProperty('--pk-'+k,s[k])}catch(e){}})(document.documentElement)`;
/** JSON that is safe inside a <script>. */
export const json = (x: unknown) => ({ __html: JSON.stringify(x).replace(/</g, '\\u003c') });
export const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

let uid = 0;
/** A drawing as plain markup: no stylesheet, no script. */
export function Svg({
  name,
  variant = 'line',
  size = 24,
  className,
}: {
  name: string;
  variant?: Variant;
  size?: number;
  className?: string;
}) {
  const html = svgOf(name as Meta['name'], variant, null, size).replaceAll('pk-' + name, 'p' + ++uid);
  return <span className={cx('svg', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
/** Icons as links, with their names. */
export const IconLinks = ({ items, size = 28 }: { items: Meta[]; size?: number }) => (
  <ul className="tiles">
    {items.map((m) => (
      <li key={m.name}>
        <a href={iconHref(m.name)}>
          <Svg name={m.name} size={size} />
          <span>{m.name}</span>
        </a>
      </li>
    ))}
  </ul>
);

export const Crumbs = ({ items }: { items: [string, string?][] }) => (
  <nav aria-label="Breadcrumb" className="crumbs">
    <ol>
      {items.map(([label, href]) => (
        <li key={label}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}</li>
      ))}
    </ol>
  </nav>
);
export const crumbData = (origin: string, items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: origin + path,
  })),
});
/** The words, and the point at the end of them. client.ts lets the point walk from one to the next when you read on. */
export const Stop = ({ children, lit }: { children: string; lit?: boolean }) => {
  const at = Math.max(children.lastIndexOf(' '), children.lastIndexOf('\n')) + 1;
  return (
    <>
      {children.slice(0, at)}
      <span className="stop" data-stop="">
        {children.slice(at)}
        <i aria-hidden="true" data-lit={lit || undefined} />
      </span>
    </>
  );
};
export const Head = ({
  title,
  children,
  over,
  walks,
}: {
  title: ReactNode;
  children?: ReactNode;
  over?: ReactNode;
  /** Its point goes on to the titles below. */
  walks?: boolean;
}) => (
  <div className="head">
    {over}
    <h1>
      {walks && typeof title === 'string' ? (
        <Stop lit>{title}</Stop>
      ) : (
        <>
          {title}
          <i aria-hidden="true" />
        </>
      )}
    </h1>
    {children && <p>{children}</p>}
  </div>
);

export const FOOT = [
  {
    title: 'Motion',
    items: [
      ['Templates', '/templates'],
      ['Components', '/components'],
      ['Sections', '/sections'],
      ['Backgrounds', '/backgrounds'],
    ],
  },
  {
    title: 'Icons',
    items: [
      ['All icons', '/icons'],
      ['By subject', '/categories'],
      ['A to Z', '/icons/a-z'],
    ],
  },
  {
    title: 'Help',
    items: [
      ['How to start', '/start'],
      ...(DOCS ? [['Documentation', DOCS]] : []),
      ['For your agent', '/start#agents'],
      ['As plain text', '/llms.txt'],
      ['Licence', '/licence'],
      ['Source code', GITHUB],
    ],
  },
].map((g) => ({ title: g.title, items: g.items.map(([label, href]) => ({ label, href })) }));
export const NOTE = `Free, with the MIT licence.${PUBLISHED ? '' : ' The icon packages are not on npm yet; SVG and PNG are ready.'}`;
const Foot = () => (
  <footer className="foot">
    <div>
      <a href="/" className="brand">
        <BrandMark />
        Piktly
      </a>
      <p>
        {COUNT.toLocaleString('en')} icons and {PARTS.length} parts, drawn with one pen. {NOTE}
      </p>
    </div>
    {FOOT.map((g) => (
      <nav key={g.title} aria-label={g.title}>
        <b>{g.title}</b>
        <ul>
          {g.items.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    ))}
  </footer>
);

const Share = ({ page, origin }: { page: Page; origin: string }) => (
  <>
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Piktly" />
    <meta property="og:title" content={page.title} />
    <meta property="og:description" content={page.description} />
    <meta property="og:url" content={origin + page.path} />
    <meta property="og:image" content={origin + '/og.png'} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Piktly: icons and motion, drawn with one pen" />
    <meta name="twitter:card" content="summary_large_image" />
  </>
);
const Basics = () => (
  <>
    <meta charSet="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </>
);

/** The body is drawn first, so that the head knows what is in it. */
export function Html({
  page,
  body,
  bar,
  style,
  a,
}: {
  page: Page;
  body: string;
  bar: string;
  style: string;
  a: Assets;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Basics />
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        {page.index === false ? (
          <meta name="robots" content="noindex" />
        ) : (
          <link rel="canonical" href={a.origin + page.path} />
        )}
        {page.text && <link rel="alternate" type="text/markdown" href={`${a.origin}${page.path}.md`} />}
        <Share page={page} origin={a.origin} />
        <meta name="theme-color" content="#f7f8f6" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0c0f0d" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        {a.font && <link rel="preload" as="font" type="font/woff2" href={a.font} crossOrigin="" />}
        {a.css([...used.all]).map((h) => (
          <link key={h} rel="stylesheet" href={h} />
        ))}
        {a.preload([...used.now]).map((h) => (
          <link key={h} rel="modulepreload" href={h} />
        ))}
        {style && <style data-href="piktly" dangerouslySetInnerHTML={{ __html: style }} />}
        <noscript>
          <style>{'.pkm-hero-dot{animation:none!important}'}</style>
        </noscript>
        <script type="module" src={a.js} />
        {page.data?.map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={json(d)} />
        ))}
      </head>
      <body className={page.className}>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <div className="top" dangerouslySetInnerHTML={{ __html: bar }} />
        <main id="main" dangerouslySetInnerHTML={{ __html: body }} />
        {page.foot !== false && <Foot />}
      </body>
    </html>
  );
}
export const Bar = ({ here }: { here?: string }) => (
  <Island name="islands/bar" props={{ here }} now as="header" className="bar" />
);
/** A page with nothing but one part on it. */
export const StageHtml = ({
  id,
  title,
  js,
  css,
  preload,
  font,
}: {
  id: string;
  title: string;
  js: string;
  css: string[];
  preload: string[];
  font?: string;
}) => (
  <html lang="en" suppressHydrationWarning>
    <head>
      <Basics />
      <title>{`${title} | Piktly`}</title>
      <meta name="robots" content="noindex" />
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      {font && <link rel="preload" as="font" type="font/woff2" href={font} crossOrigin="" />}
      {css.map((h) => (
        <link key={h} rel="stylesheet" href={h} />
      ))}
      {preload.map((h) => (
        <link key={h} rel="modulepreload" href={h} />
      ))}
      <script type="module" src={js} />
    </head>
    <body>
      <div id="root" data-part={id} />
    </body>
  </html>
);
