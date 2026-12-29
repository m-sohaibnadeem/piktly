// Writes the pages about parts and the menu of docs.json from the same words the site uses.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, here), 'utf8'));
const [parts, props, groups] = ['parts', 'props', 'groups'].map((n) => read(`../site/src/content/${n}.json`));
const SITE = read('../../package.json').homepage;
const DIR = { component: 'components', section: 'sections', background: 'backgrounds', page: 'templates' };
const check = process.argv.includes('--check');
const files = new Map();

/** Safe in MDX, and `code` stays code. */
const say = (t = '') =>
  t
    .split(/(`[^`]+`)/)
    .map((x) =>
      x.startsWith('`')
        ? x
        : x.replace(/[{}<>]/g, (c) => ({ '{': '&#123;', '}': '&#125;', '<': '&lt;', '>': '&gt;' })[c]),
    )
    .join('')
    .replaceAll('|', '\\|')
    .replace(/\s+/g, ' ')
    .trim();
const code = (t) => '`' + t.replace(/\s+/g, ' ').replaceAll('`', "'").replaceAll('|', '\\|') + '`';
const line = (t) => JSON.stringify(t.replaceAll('`', '').replace(/\s+/g, ' '));
const first = (t) => t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t;

const table = (rows) =>
  [
    '| Prop | Type | Default | |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (r) =>
        `| \`${r.name}\`${r.needed ? ' (needed)' : ''} | ${code(r.type)} | ${r.default ? code(r.default) : ''} | ${say(r.about)} |`,
    ),
  ].join('\n');

for (const p of parts) {
  const { parts: all = [], types = [] } = props[p.name] ?? {};
  const add = `shadcn@latest add ${SITE}/r/${p.name}.json`;
  const uses = p.uses.map((u) => parts.find((x) => x.name === u)).filter(Boolean);
  files.set(
    `${DIR[p.level]}/${p.name}.mdx`,
    `---
title: ${line(p.title)}
description: ${line(p.about)}
---

[See it move](${SITE}/${DIR[p.level]}/${p.name})

## Take it

<CodeGroup>
\`\`\`bash title="npm"
npx ${add}
\`\`\`
\`\`\`bash title="pnpm"
pnpm dlx ${add}
\`\`\`
\`\`\`bash title="yarn"
yarn dlx ${add}
\`\`\`
\`\`\`bash title="bun"
bunx --bun ${add}
\`\`\`
</CodeGroup>

## Use it

\`\`\`tsx
${p.example.trim()}
\`\`\`
${uses.length ? `\n## Made of\n\n${uses.map((u) => `- [${u.title}](/${DIR[u.level]}/${u.name})`).join('\n')}\n` : ''}${all
      .filter((c) => c.props?.length)
      .map((c) => `\n## ${c.name}\n\n${c.about ? say(c.about) + '\n\n' : ''}${table(c.props)}\n`)
      .join(
        '',
      )}${types.length ? `\n## Types\n\n\`\`\`ts\n${types.map((t) => (typeof t === 'string' ? t : (t.code ?? t.text))).join('\n\n')}\n\`\`\`\n` : ''}`,
  );
}

const page = (n) => {
  const p = parts.find((x) => x.name === n);
  return `${DIR[p.level]}/${n}`;
};
const of = (level) => parts.filter((p) => p.level === level).map((p) => page(p.name));
const config = read('docs.json');
config.navigation = {
  groups: [
    { group: 'Start', pages: ['index', 'icons', 'agents'] },
    { group: 'Motion', pages: ['motion/foundation', 'motion/colours'] },
    ...groups
      .filter((g) => g.items.every((n) => parts.find((p) => p.name === n)?.level === 'component'))
      .map((g) => ({ group: g.title, pages: g.items.map(page) })),
    { group: 'Sections', pages: of('section') },
    { group: 'Backgrounds', pages: of('background') },
    { group: 'Templates', pages: of('page') },
  ],
};
files.set('docs.json', JSON.stringify(config, null, 2) + '\n');

const missing = parts.filter((p) => !config.navigation.groups.some((g) => g.pages.includes(page(p.name))));
if (missing.length) throw new Error(`Not in the menu: ${missing.map((p) => p.name).join(', ')}`);

if (check) {
  const old = [...files].filter(([f, t]) => {
    try {
      return readFileSync(new URL(f, here), 'utf8') !== t;
    } catch {
      return true;
    }
  });
  if (old.length) {
    console.error(`Out of date: ${old.map(([f]) => f).join(', ')}. Run node build.mjs in apps/docs.`);
    process.exit(1);
  }
  console.log(`${files.size - 1} pages are up to date`);
} else {
  for (const d of Object.values(DIR)) {
    rmSync(new URL(d, here), { recursive: true, force: true });
    mkdirSync(new URL(d, here));
  }
  for (const [f, t] of files) writeFileSync(new URL(f, here), t);
  console.log(`${files.size - 1} pages`);
}
