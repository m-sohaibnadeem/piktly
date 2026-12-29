/**
 * The two whole websites, with their pages where Next.js looks for them, and what an agent should know
 * about all parts.
 */
import { GROUPS, KINDS, LEVELS, WORLDS } from './levels.mjs';

const from = (id) => `@/components/piktly/${id}`;
const head = ({ title, about }) =>
  `export const metadata = { title: ${JSON.stringify(title)}${about ? `, description: ${JSON.stringify(about)}` : ''} };\n\n`;
const plain =
  (id, name, props = '') =>
  (its) =>
    `import { ${name} } from '${from(id)}';\n\n${head(its)}export default function Page() {\n  return <${name}${props} />;\n}\n`;
/* What is in the address comes later than the page. Suspense lets the rest of the page stand already. */
const asked = (id, name, key, prop) => (its) => `import { Suspense } from 'react';
import { ${name} } from '${from(id)}';

${head(its)}type Props = { params: Promise<{ ${key}: string }> };

async function One({ params }: Props) {
  const { ${key} } = await params;
  return <${name} ${prop}={${key}} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense>
      <One params={params} />
    </Suspense>
  );
}
`;
const broken = (id, name) => () => `'use client';

import { ${name} } from '${from(id)}';

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function Broken({ error, reset }: Props) {
  return <${name} onTry={reset} code={error.digest} />;
}
`;
/* Stands around every page without touching your layout. */
const template = `'use client';

import '@fontsource-variable/hanken-grotesk';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { SoftLinks } from '@/components/piktly/soft-links';

/** Sends every link through the router, so that no page is loaded anew. */
export default function Template({ children }: { children: ReactNode }) {
  const router = useRouter();

  return (
    <>
      <SoftLinks go={router.push} ready={router.prefetch} />
      {children}
    </>
  );
}
`;

const W = 'landing-workflow';
const P = 'landing-paper';
const w = (name, props) => plain(W, `LandingWorkflow${name}`, props);
const p = (name, props) => plain(P, `LandingPaper${name}`, props);
/** `routes`: the address, what it is, and its file. `yours`: what to change, and where. */
export const SITES = [
  {
    name: 'plainrun',
    of: W,
    brand: 'Plainrun',
    line: 'Write it down once. It runs from then on.',
    says: 'Say what should happen. It does the work, and stops where you want to decide.',
    title: 'Plainrun, the whole website',
    about:
      'A website and an app for software that does the work: landing page, signing in and up, runs, workflows, approvals, settings and the legal texts. With every page at its address in Next.js.',
    routes: [
      ['/', 'Landing page', 'page.tsx', w('')],
      ['/sign-in', 'Sign in', 'sign-in/page.tsx', w('Entry', ' page="in"')],
      ['/sign-up', 'Sign up', 'sign-up/page.tsx', w('Entry', ' page="up"')],
      ['/new-password', 'A new password', 'new-password/page.tsx', w('Entry', ' page="forgot"')],
      ['/join/[id]', 'An invitation', 'join/[id]/page.tsx', asked(W, 'LandingWorkflowJoin', 'id', 'id')],
      ['/app/welcome', 'First page after signing up', 'app/welcome/page.tsx', w('Welcome')],
      ['/app/runs', 'Runs', 'app/runs/page.tsx', w('Runs')],
      ['/app/runs/[id]', 'One run', 'app/runs/[id]/page.tsx', asked(W, 'LandingWorkflowRun', 'id', 'id')],
      ['/app/workflows', 'Workflows', 'app/workflows/page.tsx', w('Flows')],
      [
        '/app/workflows/[id]',
        'One workflow',
        'app/workflows/[id]/page.tsx',
        asked(W, 'LandingWorkflowFlow', 'id', 'id'),
      ],
      ['/app/approvals', 'Approvals', 'app/approvals/page.tsx', w('Approvals')],
      ['/app/control', 'What it may do', 'app/control/page.tsx', w('Rules')],
      ...['you', 'team', 'tools', 'plan'].map((part) => [
        `/app/settings/${part}`,
        { you: 'You', team: 'Your team', tools: 'Your tools', plan: 'Plan and bills' }[part],
        `app/settings/${part}/page.tsx`,
        w('Settings', ` part="${part}"`),
      ]),
      ...['security', 'privacy', 'terms'].map((page) => [
        `/${page}`,
        page[0].toUpperCase() + page.slice(1),
        `${page}/page.tsx`,
        w('Text', ` page="${page}"`),
      ]),
      ['', 'Not found', 'not-found.tsx', w('Lost')],
      ['', 'Something broke', 'error.tsx', broken(W, 'LandingWorkflowBroken')],
    ],
    yours: [
      ['words.ts', 'Every word, name and price on the pages.'],
      [
        'legal.ts',
        'Security, privacy and terms. They are examples: let somebody who knows the law read yours.',
      ],
      ['places.ts', 'Every address. Change one, and all links to it follow.'],
      [
        'server.ts',
        'Signing in, inviting, connecting a tool, and what a step does. Nothing is sent yet: put your own code here.',
      ],
      ['start.ts', 'The made-up runs and workflows that you see at first.'],
      ['shell.tsx', 'The logo, the bar and the frame around the app.'],
      ['landing-workflow.css', 'The colours, in the first lines.'],
    ],
  },
  {
    name: 'askerby',
    of: P,
    brand: 'Askerby',
    line: 'Support that asks before it acts',
    says: 'Askerby answers your customers from your own help pages, and asks you first when it isn’t sure.',
    title: 'Askerby, the whole website',
    about:
      'A website for support that answers by itself: landing page, customer story, help centre, signing in and up. With every page at its address in Next.js.',
    routes: [
      ['/', 'Landing page', 'page.tsx', p('')],
      ['/customers/halfmoon', 'A customer story', 'customers/halfmoon/page.tsx', p('Story')],
      ['/help', 'Help centre', 'help/page.tsx', p('Help')],
      [
        '/help/[page]',
        'One page of help',
        'help/[page]/page.tsx',
        asked(P, 'LandingPaperHelp', 'page', 'page'),
      ],
      ['/sign-in', 'Sign in', 'sign-in/page.tsx', p('Door', ' page="in"')],
      ['/sign-up', 'Sign up', 'sign-up/page.tsx', p('Door', ' page="up"')],
      ['/new-password', 'A new password', 'new-password/page.tsx', p('Door', ' page="forgot"')],
    ],
    yours: [
      ['words.ts', 'Every word, name and price on the pages.'],
      ['addresses.ts', 'Every address. Change one, and all links to it follow.'],
      [
        'server.ts',
        'The chat, the demo calendar, the email list and signing in. Nothing is sent yet: put your own code here.',
      ],
      ['shell.tsx', 'The logo, the bar and the end of every page.'],
      ['landing-paper.css', 'The colours, in the first lines.'],
    ],
  },
];
/** The files of a website that are not parts. */
export const siteFiles = (site) => [
  ...site.routes.map(([to, title, file, write]) => ({
    path: `registry/sites/${site.name}/${file}`,
    type: 'registry:page',
    target: `app/${file}`,
    content: write(
      to === '/'
        ? { title: `${site.brand}: ${site.line}`, about: site.says }
        : { title: `${title} | ${site.brand}` },
    ),
  })),
  {
    path: `registry/sites/${site.name}/template.tsx`,
    type: 'registry:page',
    target: 'app/template.tsx',
    content: template,
  },
];
export const SITE_CSS = {
  ':root': { 'color-scheme': 'light dark' },
  body: { margin: '0', 'font-family': "'Hanken Grotesk Variable', ui-sans-serif, system-ui, sans-serif" },
};

/** What an agent should know before it uses the parts. The same words stand in llms.txt. */
export function rules(origin, items) {
  const at = (n) => items.find((i) => i.name === n);
  const list = (names) => names.map((n) => `\`${n}\``).join(', ');
  return `Piktly has ${LEVELS.page.length} page templates, ${LEVELS.section.length} sections, ${items.length - LEVELS.page.length - LEVELS.section.length - LEVELS.background.length} components and ${LEVELS.background.length} backgrounds for React 19. They are copied into the project with the shadcn command, and belong to the project from then on. They are free, with the MIT licence.

## Rules

- Look for a part before you write one. Read ${origin}/parts.md for all of them in one line each. Or run \`npx shadcn@latest registry add "@piktly=${origin}/r/{name}.json"\` once, and then \`npx shadcn@latest search @piktly -q "date"\`.
- Read the page of a part before you use it: \`${origin}/components/<name>.md\` (also \`/sections\`, \`/backgrounds\`, \`/templates\`). It has the example, every prop and every type. Never guess a prop.
- Add a part with \`npx shadcn@latest add ${origin}/r/<name>.json\`. It brings all it is made of, and \`motion\` if that is missing.
- Import from \`@/components/piktly/<name>\`. The files are client components already, so a page that uses them can stay a server component. If you give a function to a prop, the file that does so needs \`'use client'\`.
- Colours, corners and speed come from CSS variables: \`--pk-pen\`, \`--pk-ink\`, \`--pk-soft\`, \`--pk-surface\`, \`--pk-paper\`, \`--pk-good\`, \`--pk-round\`, \`--pk-pace\`, \`--pk-bounce\`. Set them on \`:root\`, or on one element. Do not write over the classes of a part.
- Light and dark follow the CSS \`color-scheme\` of the page, a \`.dark\` class, or \`data-theme\` on \`<html>\`.
- A part says its words through props, mostly \`words\` and \`label\`. Use them to translate it.
- Every part works with the keyboard, has names for screen readers and holds still when somebody asks for less movement. Keep the \`label\` props: they are those names.
- For a whole website in a new Next.js project, add \`plainrun\` (an app for automation, with landing page, app and sign-in) or \`askerby\` (AI support). Then change \`words.ts\`, and put your own code into \`server.ts\`.
- Put \`soft-links\` into the layout once, and every plain link goes through the router.

## What there is

${GROUPS.map((g) => `- ${g.title}: ${list(g.items)}`).join('\n')}
- Sections: ${KINDS.map((k) => `${k.title.toLowerCase()} (${list(k.items)})`).join('; ')}
- Backgrounds: ${list(WORLDS.flatMap((x) => x.items))}
- Pages: ${list(LEVELS.page.filter((n) => at(n)))}
`;
}
export const agentItem = (origin, items) => {
  const text = rules(origin, items);
  const about =
    'Use when building or changing a React page or app: ready-made templates, sections, animated components and backgrounds from Piktly, added with the shadcn command. Covers AI chat and agents, workflows, forms, tables, pricing, sign-in, landing pages.';
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'for-agents',
    type: 'registry:file',
    title: 'Rules for your agent',
    description: 'Tells Claude Code and Cursor which parts there are, how to add them and how to use them.',
    author: 'Piktly (MIT)',
    categories: ['agent'],
    files: [
      {
        path: 'registry/agent/SKILL.md',
        type: 'registry:file',
        target: '~/.claude/skills/piktly-parts/SKILL.md',
        content: `---\nname: piktly-parts\ndescription: ${JSON.stringify(about)}\n---\n\n# Piktly parts\n\n${text}`,
      },
      {
        path: 'registry/agent/piktly.mdc',
        type: 'registry:file',
        target: '~/.cursor/rules/piktly-parts.mdc',
        content: `---\ndescription: ${JSON.stringify(about)}\nalwaysApply: false\n---\n\n# Piktly parts\n\n${text}`,
      },
    ],
  };
};
