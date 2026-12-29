// Writes one file for each part to apps/site/public/r, for `npx shadcn add <site>/r/<name>.json`.
//   node registry/build.mjs [--check]     --check only says if they are up to date
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { format } from 'prettier';
import { foundation } from './checks/foundation.mjs';
import { safety } from './checks/safety.mjs';
import { SRC, flat, folderOf, relink, resolve } from './files.mjs';
import items from './items/index.mjs';
import { LEVELS, levelOf } from './levels.mjs';
import { SITES, SITE_CSS, agentItem, siteFiles } from './sites.mjs';

const { transform } = createRequire(createRequire(import.meta.url).resolve('vite'))('lightningcss');

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.resolve(ROOT, '../apps/site/public/r');
const { homepage: HOMEPAGE } = JSON.parse(
  fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
);
const SCHEMA = 'https://ui.shadcn.com/schema';
const STYLE = { printWidth: 110, singleQuote: true, trailingComma: 'all' };
const MOTION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).dependencies.motion;
const NAMES = ['foundation', ...items.map((i) => i.name)];

const stop = (title, lines) => {
  console.error([title, ...lines].join('\n'));
  process.exit(1);
};
const json = (value) => JSON.stringify(value, null, 2) + '\n';
const dirOf = (name) => path.join(SRC, folderOf(name));

/* ---- Checks ---- */

foundation(NAMES);
safety(NAMES);

const unreadable = NAMES.flatMap((name) =>
  fs
    .readdirSync(dirOf(name))
    .filter((f) => f.endsWith('.css'))
    .flatMap((f) => {
      try {
        transform({ filename: f, code: fs.readFileSync(path.join(dirOf(name), f)) });
        return [];
      } catch (e) {
        return [`${name}/${f}:${e.loc?.line}: ${e.message}`];
      }
    }),
);
if (unreadable.length) stop('This CSS can’t be read.', unreadable);

const textOf = (name, end) =>
  fs
    .readdirSync(dirOf(name))
    .filter((f) => f.endsWith(end))
    .map((f) => fs.readFileSync(path.join(dirOf(name), f), 'utf8'))
    .join('\n');

/** A class that two parts use for different things breaks both of them on one page. */
function clashes() {
  const found = [];
  const shared = textOf('foundation', '.css');
  const parts = items.map(({ name }) => ({
    name,
    css: textOf(name, '.css').replace(/\/\*[^]*?\*\//g, ''),
    code: textOf(name, '.tsx'),
  }));
  const knows = (a, b) => a.code.includes(`/${b.name}/`);
  for (const a of parts) {
    const names = new Set([...a.css.matchAll(/\.(pkm-[a-z0-9-]+)/g)].map((m) => m[1]));
    names.delete('pkm-sr');
    for (const b of parts) {
      if (a === b || knows(a, b) || knows(b, a)) continue;
      for (const c of names) {
        if (new RegExp(`["'\`\\s]${c}["'\`\\s]`).test(b.code) && !shared.includes('.' + c)) {
          found.push(`${c}: styled in ${a.name}, also used in ${b.name}`);
        }
      }
    }
  }
  return found;
}
const clash = clashes();
if (clash.length) stop('Two parts use the same class.', clash);

const unknown = Object.values(LEVELS)
  .flat()
  .filter((n) => !NAMES.includes(n));
if (unknown.length) stop('levels.mjs names parts that can’t be installed.', unknown);

/* ---- Parts ---- */

const done = new Map();
async function pretty(file) {
  if (!done.has(file)) {
    const code = fs.readFileSync(file, 'utf8');
    const full = file.endsWith('.css')
      ? code
      : (file.endsWith('.tsx') ? `'use client';\n\n` : '') + relink(file, code);
    done.set(file, await format(full, { ...STYLE, filepath: file }));
  }
  return done.get(file);
}

/** The file and everything it imports. Anything from outside must be motion or React. */
function reach(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  if (file.endsWith('.css')) return seen;
  const imports = /^(?:import|export)\s+(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  for (const [, to] of fs.readFileSync(file, 'utf8').matchAll(imports)) {
    if (to.startsWith('.')) reach(resolve(file, to), seen);
    else if (!['react', 'react-dom', 'motion/react'].includes(to)) {
      throw new Error(`${file} needs ${to}, which is not installed with it`);
    }
  }
  return seen;
}

const partOf = (file) => flat(file).split('/')[0];
const modulesOf = (name) => items.find((i) => i.name === name)?.modules ?? [name];
const entry = (name, module) => resolve(path.join(dirOf(name), 'x'), './' + module);
const needs = (list) =>
  list.some((f) => f.content.includes("'motion/react'")) ? { dependencies: [`motion@${MOTION}`] } : {};
const isBlock = (name) => ['section', 'page'].includes(levelOf(name));
const typeOf = (name) => (isBlock(name) ? 'registry:block' : 'registry:component');

/** A folder always comes whole, so that its index.ts is the same with every part that brings it. */
function filesOf(name) {
  const all = new Set();
  for (const m of modulesOf(name)) reach(entry(name, m), all);
  for (let size = 0; size !== all.size;) {
    size = all.size;
    for (const part of new Set([...all].map(partOf))) {
      if (part !== 'foundation') for (const m of modulesOf(part)) reach(entry(part, m), all);
    }
  }
  return [...all].sort((a, b) => (flat(a) < flat(b) ? -1 : 1));
}

const files = new Map();
for (const { name, title, about, example } of items) {
  const list = await Promise.all(
    filesOf(name).map(async (f) => ({ path: flat(f), content: await pretty(f) })),
  );
  for (const part of new Set(list.map((f) => f.path.split('/')[0]))) {
    if (part === 'foundation') continue;
    const mine = modulesOf(part).filter((m) =>
      list.some((f) => [`${part}/${m}.tsx`, `${part}/${m}.ts`].includes(f.path)),
    );
    list.push({ path: `${part}/index.ts`, content: mine.map((m) => `export * from './${m}';\n`).join('') });
  }
  files.set(
    `${name}.json`,
    json({
      $schema: `${SCHEMA}/registry-item.json`,
      name,
      type: typeOf(name),
      title,
      description: about,
      author: 'Piktly (MIT)',
      categories: [levelOf(name)],
      ...needs(list),
      files: list.map((f) => ({
        path: `registry/piktly/${f.path}`,
        type: f.path.endsWith('.css') ? 'registry:file' : 'registry:component',
        target: `components/piktly/${f.path}`,
        content: f.content,
      })),
      docs: `${title} is in components/piktly/${name}. For example:\n\n${example}\n\nLight and dark follow a .dark class or data-theme on <html>, or your own color-scheme.`,
    }),
  );
}

const same = new Map();
for (const [f, text] of files) {
  for (const x of JSON.parse(text).files) {
    const was = same.get(x.path);
    if (was && was.text !== x.content) stop(`${x.path} is different in ${was.f} and ${f}`, []);
    same.set(x.path, { f, text: x.content });
  }
}

/* ---- Whole websites: a template, the links, and every page at its address ---- */

const extra = [];
for (const site of SITES) {
  const parts = [site.of, 'soft-links'].map((n) => JSON.parse(files.get(`${n}.json`)));
  const all = new Map(parts.flatMap((x) => x.files).map((f) => [f.path, f]));
  const pages = await Promise.all(
    siteFiles(site).map(async (f) => ({
      ...f,
      content: await format(f.content, { ...STYLE, filepath: f.target }),
    })),
  );
  extra.push({
    $schema: parts[0].$schema,
    name: site.name,
    type: 'registry:block',
    title: site.title,
    description: site.about,
    author: 'Piktly (MIT)',
    categories: ['website'],
    dependencies: [...parts[0].dependencies, '@fontsource-variable/hanken-grotesk'],
    css: SITE_CSS,
    files: [...all.values(), ...pages],
    docs: `${site.title}, is in your project. Its first page is app/page.tsx.\n\nWhat to change, in components/piktly/${site.of}:\n\n${site.yours.map(([f, t]) => `- ${f}: ${t}`).join('\n')}`,
  });
}
extra.push(agentItem(HOMEPAGE, items));
for (const x of extra) files.set(`${x.name}.json`, json(x));

/* ---- The list ---- */

const bare = (list) => list.map(({ content, ...f }) => f);
files.set(
  'registry.json',
  json({
    $schema: `${SCHEMA}/registry.json`,
    name: 'piktly',
    homepage: HOMEPAGE,
    items: [
      ...extra.map(({ $schema, author, docs, files: list, ...x }) => ({ ...x, files: bare(list) })),
      ...items.map(({ name, title, about }) => {
        const list = JSON.parse(files.get(`${name}.json`)).files;
        return {
          name,
          type: typeOf(name),
          title,
          description: about,
          categories: [levelOf(name)],
          ...needs(list),
          files: bare(list),
        };
      }),
    ],
  }),
);

const count = (level) => items.filter((i) => levelOf(i.name) === level).length;
const summary = `${items.length} parts: ${count('component')} components, ${count('section')} sections, ${count('background')} backgrounds, ${count('page')} templates`;
const read = (f) => fs.existsSync(path.join(OUT, f)) && fs.readFileSync(path.join(OUT, f), 'utf8');

if (process.argv.includes('--check')) {
  const old = [...files].filter(([f, text]) => read(f) !== text).map(([f]) => f);
  if (old.length) stop('Not up to date. Run `pnpm registry`.', old);
  console.log(`Up to date, ${summary}`);
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [f, text] of files) fs.writeFileSync(path.join(OUT, f), text);
  console.log(summary);
}
