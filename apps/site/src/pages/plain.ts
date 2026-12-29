// The same pages as plain text: /start.md, /parts.md, /rules.md, /licence.md, and one for every part and
// icon.
import RULES from '@/content/rules.json';
import GROUPS from '@/content/groups.json';
import KINDS from '@/content/kinds.json';
import PROPS from '@/content/props.json';
import WORLDS from '@/content/worlds.json';
import { QUESTIONS, steps } from '@/content/guide';
import { COUNT, META, PUBLISHED, VARIANTS, svgOf, type Meta } from '@/data';
import { PAGES, partHref } from '@/links';
import { PARTS, SITES } from './parts';

type Row = { name: string; type: string; needed?: boolean; default?: string; about: string };
const DOCS = PROPS as unknown as Record<
  string,
  { parts: { name: string; about: string; props: Row[] }[]; types: { code: string }[] }
>;
const BY = new Map(PARTS.map((p) => [p.name, p]));
const cell = (t = '') => t.replace(/\s+/g, ' ').replaceAll('|', '\\|');
const first = (t: string) => t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t;
const fence = (lang: string, code: string) => `\`\`\`${lang}\n${code.trim()}\n\`\`\``;
const looks = (name: string) => PAGES.find((x) => x.id === name);
const called = (p: { name: string; title: string }) => looks(p.name)?.name ?? p.title;

export function partText(name: string, origin: string) {
  const p = BY.get(name)!;
  const docs = DOCS[name];
  const look = looks(name);
  const site = SITES.find((s) => s.of === name);
  const uses = p.uses.map((n) => BY.get(n)!).filter(Boolean);
  return (
    [
      `# ${called(p)}`,
      look ? `${look.title}. ${look.about} ${p.about}` : p.about,
      `- See it: ${origin}${partHref(p)}\n- Files: ${p.files}, copied into \`components/piktly\`${p.level === 'component' ? '' : `\n- Alone on a page: ${origin}/stage/${name}`}\n- Needs React 19 and a components.json, see ${origin}/start.md\n- Licence: MIT`,
      `## Add it\n\n${fence('sh', `npx shadcn@latest add ${origin}/r/${name}.json`)}`,
      site &&
        `## The whole website\n\nIn a new Next.js project, this also writes every page at its address, the font, and links that don't reload. It replaces \`app/page.tsx\`.\n\n${fence('sh', `npx shadcn@latest add ${origin}/r/${site.name}.json`)}\n\n${site.routes.map((r) => `- ${r.title}: \`${r.to || '(no address)'}\` in \`${r.file}\``).join('\n')}\n\n### What to change, in components/piktly/${site.of}\n\n${site.yours.map(([f, t]) => `- \`${f}\`: ${t}`).join('\n')}`,
      `## Use it\n\n${fence('tsx', p.example)}`,
      ...(docs?.parts ?? [])
        .filter((c) => c.props.length)
        .map(
          (c) =>
            `## Props of ${c.name}\n\n${c.about ? `${c.about}\n\n` : ''}| Prop | Type | Without it | What it does |\n| --- | --- | --- | --- |\n${c.props.map((r) => `| \`${r.name}\`${r.needed ? ' (needed)' : ''} | \`${cell(r.type)}\` | ${r.default ? `\`${cell(r.default)}\`` : ''} | ${cell(r.about)} |`).join('\n')}`,
        ),
      docs?.types.length ? `## Types\n\n${fence('ts', docs.types.map((t) => t.code).join('\n\n'))}` : '',
      uses.length
        ? `## Made of\n\n${uses.map((u) => `- [${called(u)}](${origin}${partHref(u)}.md)`).join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n') + '\n'
  );
}

export function partsText(origin: string) {
  const list = (names: string[]) =>
    names
      .map((n) => BY.get(n)!)
      .filter(Boolean)
      .map(
        (p) =>
          `- [${called(p)}](${origin}${partHref(p)}.md) \`${p.name}\`: ${first(p.about).replace(/\s+/g, ' ')}`,
      )
      .join('\n');
  return `# All ${PARTS.length} parts of Piktly\n\nThe name in \`code\` is what you add: \`npx shadcn@latest add ${origin}/r/<name>.json\`. Behind every link is the page of the part as plain text, with its example, props and types. How to begin: ${origin}/start.md\n\n## Templates\n\nWhole websites for a new Next.js project, with every page at its address: ${SITES.map((s) => `\`${s.name}\``).join(' and ')}. Or their parts, without the pages:\n\n${list(PAGES.map((p) => p.id))}\n\n${GROUPS.map((g) => `## ${g.title}\n\n${g.about}\n\n${list(g.items)}`).join('\n\n')}\n\n## Sections\n\n${KINDS.map((k) => `### ${k.title}\n\n${k.about}\n\n${list(k.items)}`).join('\n\n')}\n\n## Backgrounds\n\n${list(WORLDS.flatMap((w) => w.items))}\n`;
}

const whole = (t: string, origin: string) =>
  t.replace(
    /\]\((\/[^)]*)\)/g,
    (_, to: string) =>
      `](${origin}${/^\/(templates|components|sections|backgrounds)\/|^\/start$/.test(to) ? `${to}.md` : to})`,
  );
export const startText = (origin: string) =>
  `# How to start with Piktly\n\n${steps(origin)
    .map(
      (s) =>
        `## ${s.title}\n\n${whole(s.text, origin)}\n\n${(s.files ?? []).map((f) => `${(s.files ?? []).length > 1 ? `${f.name}:\n\n` : ''}${fence(f.lang, f.code)}`).join('\n\n')}`,
    )
    .join(
      '\n\n',
    )}\n\n## Questions\n\n${QUESTIONS.map(([q, a]) => `### ${q}\n\n${whole(a, origin)}`).join('\n\n')}\n`;
export const rulesText = (origin: string) =>
  `## Piktly parts\n\n${(RULES as string).replaceAll('ORIGIN', origin).replace(/^## /gm, '### ')}`;

export function iconText(m: Meta, origin: string) {
  return `# ${m.name}\n\n${m.categories.join(', ')}. ${m.tags.join(', ')}.${m.aliases.length ? ` Also called ${m.aliases.join(', ')}.` : ''}\n\n- See it: ${origin}/icons/${m.name}\n- As a file: ${origin}/icons/${m.name}.svg\n- Licence: MIT\n\n${VARIANTS.map(([v, l]) => `## ${l}\n\n${fence('svg', svgOf(m.name, v))}`).join('\n\n')}\n`;
}

/** The first thing an agent reads. */
export const llmsText = (origin: string, icons: string) => `# Piktly

> Whole websites, ${PARTS.length} parts and ${COUNT.toLocaleString('en')} icons for React, drawn with one pen. The parts are components, sections, backgrounds and page templates, copied into your project with the shadcn command. All of it is free, with the MIT licence.

Agents: the pages of parts and icons are also plain text, at the same address with \`.md\`. Read the page of a part before you use it, and never guess a prop or a name.

## Start

- [How to start](${origin}/start.md): the one file a project needs, adding a part or a whole website, colours, links, questions
- [All parts](${origin}/parts.md): every part in one line, with a link to its page
- [Rules for agents](${origin}/rules.md): how to use the parts well. Put them into AGENTS.md, or run \`npx shadcn@latest add ${origin}/r/for-agents.json\`
- [The registry](${origin}/r/registry.json): for the shadcn command and its MCP server, as \`"@piktly": "${origin}/r/{name}.json"\`

## Templates

${SITES.map((s) => `- [${s.title}](${origin}/templates/${s.of}.md): ${s.about} \`npx shadcn@latest add ${origin}/r/${s.name}.json\``).join('\n')}
${PAGES.filter((p) => !p.whole)
  .map((p) => `- [${p.name}](${origin}/templates/${p.id}.md): one landing page. ${p.title}. ${p.about}`)
  .join('\n')}

## Icons

${
  PUBLISHED
    ? ''
    : `The icon packages are not on npm yet, so \`@piktly/react\`, \`@piktly/mcp\` and the others can't be installed today. Until then, take the SVG from \`${origin}/icons/<name>.md\`, which has all ten styles.

`
}- [Every icon with its names](${origin}/llms-full.txt): long. Search it instead of reading it: \`curl -s ${origin}/llms-full.txt | grep -i bell\`
- [Other names for icons](${origin}/aliases.json): alias → icon name

${icons}
## More

- [Licence](${origin}/licence)
`;
export const TEXTS = (origin: string): [string, () => string][] => [
  ['start.md', () => startText(origin)],
  ['parts.md', () => partsText(origin)],
  ['rules.md', () => rulesText(origin)],
  ...PARTS.map((p): [string, () => string] => [`${partHref(p).slice(1)}.md`, () => partText(p.name, origin)]),
  ...META.map((m): [string, () => string] => [`icons/${m.name}.md`, () => iconText(m, origin)]),
];
