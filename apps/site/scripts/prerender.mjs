// Second half of the build: writes every page as plain HTML, and the sitemap.
//   node scripts/prerender.mjs [outDir] [--few]     after vite build. --few draws only three icon pages
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

process.env.NODE_ENV = 'production'; // React's fast build, read when the pages load it

const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(root, process.argv[2] ?? 'dist');
// On Vercel the address follows the project's production domain. Elsewhere it is `homepage` in the root package.json.
const { homepage } = JSON.parse(fs.readFileSync(path.join(root, '../../package.json'), 'utf8'));
const host = process.env.SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? homepage;
const origin = (/^https?:/.test(host) ? host : 'https://' + host).replace(/\/$/, '');

const manifest = JSON.parse(fs.readFileSync(path.join(out, '.vite/manifest.json'), 'utf8'));
/** Everything a script brings along at once, not what it may ask for later. What others stand on comes first. */
const walk = (k, seen = new Map()) => {
  if (!seen.has(k)) {
    seen.set(k, false);
    manifest[k].imports?.forEach((i) => walk(i, seen));
    seen.delete(k);
    seen.set(k, true);
  }
  return seen;
};
const kept = new Map();
const along = (k) => {
  if (!kept.has(k)) {
    const all = [...walk(k).keys()].map((x) => manifest[x]);
    kept.set(k, {
      js: all.map((c) => '/' + c.file),
      css: all.flatMap((c) => c.css ?? []).map((f) => '/' + f),
    });
  }
  return kept.get(k);
};
const CLIENT = 'src/client.ts';
const STAGE = 'src/stage.tsx';
const once = (a) => [...new Set(a)];
const font =
  '/' + Object.entries(manifest).find(([k]) => k.endsWith('hanken-grotesk-latin-wght-normal.woff2'))[1].file;
const assets = {
  origin,
  font,
  js: '/' + manifest[CLIENT].file,
  // The site's own styles come last, so that they can say how a part sits on it.
  css: (names) => {
    const own = along(CLIENT).css;
    return [...once(names.flatMap((n) => along(`src/${n}.tsx`).css)).filter((f) => !own.includes(f)), ...own];
  },
  preload: (names) => {
    const have = new Set(along(CLIENT).js);
    return once(names.flatMap((n) => along(`src/${n}.tsx`).js)).filter((f) => !have.has(f));
  },
};

const vite = await createServer({
  root,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { STAGE_DEMOS } = await vite.ssrLoadModule('/src/stage-demos.ts');
  const { draw, stage, svg, PATHS, ICON_FILES, STAGES, TEXTS, llmsText, PUBLISHED } =
    await vite.ssrLoadModule('/src/pages/render.tsx');
  const write = (file, text) => {
    const to = path.join(out, file);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, text);
  };
  const few = process.argv.includes('--few')
    ? PATHS.filter((p) => !/^\/icons\/(?!a-z|bird$|trash$|user-plus$)/.test(p))
    : PATHS;
  for (const p of few) write(p === '/' ? 'index.html' : p.slice(1) + '.html', (await draw(p, assets)).text);
  write('404.html', (await draw('/404', assets)).text);
  for (const [id, title] of STAGES) {
    const [file, name] = STAGE_DEMOS[id];
    const demo = along(`../../motion/demos/${file}.tsx?only=${name}`);
    const first = along(STAGE);
    write(
      `stage/${id}.html`,
      stage(
        id,
        title,
        '/' + manifest[STAGE].file,
        once([...first.css, ...demo.css]),
        demo.js.filter((f) => !first.js.includes(f)),
        font,
      ),
    );
  }
  for (const n of ICON_FILES) write(`icons/${n}.svg`, svg(n));
  write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PATHS.map((p) => `<url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
  );
  write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /stage/\n\nSitemap: ${origin}/sitemap.xml\n`);
  // The same pages as plain text, with the icon packages from the root llms.txt in the first one.
  const icons = fs
    .readFileSync(path.join(root, '../../llms.txt'), 'utf8')
    .split(/^## /m)
    .filter((x) => (PUBLISHED ? /^(Packages|Data|Skills)/ : /^Packages/).test(x))
    .map((x) => `### ${PUBLISHED ? '' : 'Soon on npm: '}${x.trim()}\n`)
    .join('\n');
  write('llms.txt', llmsText(origin, icons));
  fs.copyFileSync(path.join(root, '../../llms-full.txt'), path.join(out, 'llms-full.txt'));
  for (const [f, text] of TEXTS(origin)) write(f, text());
  fs.copyFileSync(path.join(root, '../../packages/core/aliases.json'), path.join(out, 'aliases.json'));
  fs.rmSync(path.join(out, '.vite'), { recursive: true });
  console.log(`wrote ${PATHS.length} pages for ${origin}`);
} finally {
  await vite.close();
}
