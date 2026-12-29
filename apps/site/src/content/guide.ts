// How to use all of this. The page /start and its plain text /start.md are written from here.
import { COUNT, PUBLISHED } from '@/data';
import { PARTS } from '@/links';

export type File = { name: string; lang: string; code: string };
export type Step = {
  id: string;
  title: string;
  /** In the row at the top, if it stands there. */
  short?: string;
  /** `code` stays code, and [words](address) are a link. */
  text: string;
  files?: File[];
  label?: string;
  island?: 'feel';
};
const run = (label: string, args: string): Pick<Step, 'label' | 'files'> => ({
  label,
  files: [
    ['npm', 'npx'],
    ['pnpm', 'pnpm dlx'],
    ['yarn', 'yarn dlx'],
    ['bun', 'bunx --bun'],
  ].map(([name, c]) => ({ name, lang: 'sh', code: `${c} shadcn@latest ${args}` })),
});
const setup = (origin: string, rsc: boolean, css: string) =>
  JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema.json',
      style: 'new-york',
      rsc,
      tsx: true,
      tailwind: { config: '', css, baseColor: 'neutral', cssVariables: true },
      aliases: { components: '@/components', utils: '@/lib/utils' },
      registries: { '@piktly': `${origin}/r/{name}.json` },
    },
    null,
    2,
  );
const icon = (pkg: string, use: string) => `// npm i ${pkg}\nimport { BellIcon } from '${pkg}';\n\n${use}`;

export const steps = (origin: string): Step[] => [
  {
    id: 'once',
    short: 'Set up',
    title: 'Once for a project',
    text: 'You need React 19 and a project of your own, in Next.js, Vite or anything else that shadcn knows. Save this as `components.json`, next to your `package.json`: it says where parts go, and where `@piktly` is. Tailwind is not needed. If you use shadcn already, one command does it.',
    label: 'Set up',
    files: [
      { name: 'Next.js', lang: 'json', code: setup(origin, true, 'app/globals.css') },
      { name: 'Vite', lang: 'json', code: setup(origin, false, 'src/index.css') },
      {
        name: 'I have shadcn',
        lang: 'sh',
        code: `npx shadcn@latest registry add "@piktly=${origin}/r/{name}.json"`,
      },
    ],
  },
  {
    id: 'vite',
    title: 'With Vite, say what @ is',
    text: 'Next.js knows it from the start. In Vite, these two files need a line each, or your imports begin with `./components` instead of `@/components`.',
    label: 'What @ is',
    files: [
      {
        name: 'vite.config.ts',
        lang: 'ts',
        code: "import react from '@vitejs/plugin-react';\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({\n  plugins: [react()],\n  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },\n});",
      },
      {
        name: 'tsconfig.app.json',
        lang: 'json',
        code: '{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}',
      },
    ],
  },
  {
    id: 'website',
    short: 'A website',
    title: 'A whole website',
    text: 'In a new Next.js project, [Plainrun](/templates/landing-workflow) and [Askerby](/templates/landing-paper) come with every page at its address, the font, and links that don’t load the page anew. It takes the place of your first page, so it asks you before.',
    ...run('Add a website', 'add @piktly/plainrun'),
  },
  {
    id: 'part',
    short: 'One part',
    title: 'One part',
    text: `Or take one of ${PARTS.length} parts: a [component](/components), a [section](/sections), a [background](/backgrounds). The files are copied into \`components/piktly\`, and you can change every line. What it is made of comes along.`,
    ...run('Add a part', 'add @piktly/ask-stack'),
  },
  {
    id: 'use',
    title: 'Use it',
    text: 'Every part has a page with an example, every prop, and its code to read. The example is ready to paste.',
    label: 'Use a part',
    files: [
      {
        name: 'app/page.tsx',
        lang: 'tsx',
        code: "import { AskStack } from '@/components/piktly/ask-stack';\n\nconst asks = [\n  { id: 'a', title: 'Send invoice 1042', about: 'Halden Print', value: '$7,400', mark: null },\n  { id: 'b', title: 'Refund for ticket 318', about: 'Ines Duarte', value: '$120', mark: null },\n];\n\nexport default function Page() {\n  return <AskStack items={asks} />;\n}",
      },
    ],
  },
  {
    id: 'colours',
    short: 'Colours',
    title: 'Your colours',
    text: 'Set these once, and all parts follow. Without them you get ours. Light and dark come with `light-dark()`, and follow `color-scheme`, a `.dark` class, or `data-theme` on `<html>`.',
    label: 'Colours',
    files: [
      {
        name: 'globals.css',
        lang: 'css',
        code: ':root {\n  color-scheme: light dark;\n  --pk-pen: light-dark(#2b50c8, #8ca8ff);     /* what is being drawn */\n  --pk-ink: light-dark(#141815, #f1f4f1);     /* words */\n  --pk-soft: light-dark(#5d655f, #a3aca6);    /* quiet words */\n  --pk-surface: light-dark(#fff, #1b201d);    /* what things are made of */\n  --pk-paper: light-dark(#f7f8f6, #0c0f0d);   /* the page behind */\n}',
      },
    ],
  },
  {
    id: 'feel',
    short: 'Feel',
    title: 'Your feel',
    text: 'Corners, pace and bounce, for all of them at once. Write one line, and take the three numbers with you.',
    island: 'feel',
    label: 'Feel',
    files: [
      {
        name: 'globals.css',
        lang: 'css',
        code: ':root {\n  --pk-round: 1;    /* corners: 0 is square */\n  --pk-pace: 1;     /* 2 is twice as fast */\n  --pk-bounce: 0;   /* 1 swings the most */\n}',
      },
    ],
  },
  {
    id: 'font',
    title: 'The font',
    text: 'Parts take the font of your page. Ours is Hanken Grotesk, which is free. The two websites bring it with them.',
    label: 'Font',
    files: [
      {
        name: 'layout.tsx',
        lang: 'tsx',
        code: "// npm i @fontsource-variable/hanken-grotesk\nimport '@fontsource-variable/hanken-grotesk';",
      },
      {
        name: 'globals.css',
        lang: 'css',
        code: "body {\n  font-family: 'Hanken Grotesk Variable', ui-sans-serif, system-ui, sans-serif;\n}",
      },
    ],
  },
  {
    id: 'links',
    short: 'Links',
    title: 'Links that don’t reload',
    text: 'Parts write plain links, so that they work everywhere. Add `@piktly/soft-links` and put it into your layout once: every link then goes through your router.',
    label: 'Links',
    files: [
      {
        name: 'Next.js',
        lang: 'tsx',
        code: "'use client';\n\nimport { useRouter } from 'next/navigation';\nimport { SoftLinks } from '@/components/piktly/soft-links';\n\n/** Put <Links /> into your layout, next to the children. */\nexport function Links() {\n  const router = useRouter();\n  return <SoftLinks go={router.push} ready={router.prefetch} />;\n}",
      },
      {
        name: 'React Router',
        lang: 'tsx',
        code: "import { useNavigate } from 'react-router';\nimport { SoftLinks } from '@/components/piktly/soft-links';\n\n/** Put <Links /> into your root route. */\nexport function Links() {\n  return <SoftLinks go={useNavigate()} />;\n}",
      },
    ],
  },
  {
    id: 'icons',
    short: 'Icons',
    title: 'The icons',
    text: `${COUNT.toLocaleString('en')} of them in ten styles. ${PUBLISHED ? 'Every one can move, and an import brings only that icon.' : 'The packages are not on npm yet. Until then, copy the SVG of any [icon](/icons), in any style.'}`,
    label: 'Icons',
    files: PUBLISHED
      ? [
          {
            name: 'React',
            lang: 'tsx',
            code: icon('@piktly/react', '<BellIcon size={20} variant="duotone" animate="hover" />'),
          },
          {
            name: 'Vue',
            lang: 'tsx',
            code: icon('@piktly/vue', '<BellIcon :size="20" variant="duotone" animate="hover" />'),
          },
          {
            name: 'Svelte',
            lang: 'tsx',
            code: icon('@piktly/svelte', '<BellIcon size={20} variant="duotone" animate="hover" />'),
          },
        ]
      : [{ name: 'As a file', lang: 'sh', code: `curl -o bell.svg ${origin}/icons/bell.svg` }],
  },
  {
    id: 'agents',
    short: 'Your agent',
    title: 'Your agent',
    text: 'Two commands, and your agent knows every part. The first lets it search and add parts through shadcn’s own server. The second tells Claude Code and Cursor how to use them. For any other agent, paste the rules into its `AGENTS.md`, or just say the sentence.',
    label: 'Your agent',
    files: [
      {
        name: 'Claude Code',
        lang: 'sh',
        code: 'npx shadcn@latest mcp init --client claude\nnpx shadcn@latest add @piktly/for-agents',
      },
      {
        name: 'Cursor',
        lang: 'sh',
        code: 'npx shadcn@latest mcp init --client cursor\nnpx shadcn@latest add @piktly/for-agents',
      },
      {
        name: 'Codex',
        lang: 'sh',
        code: `npx shadcn@latest mcp init --client codex\ncurl -s ${origin}/rules.md >> AGENTS.md`,
      },
      {
        name: 'Just say it',
        lang: 'txt',
        code: `Read ${origin}/llms.txt, then build the page with Piktly’s parts.`,
      },
    ],
  },
];

export const QUESTIONS: [string, string][] = [
  [
    'Is it really free?',
    'Yes, all of it, for your own work and for paid work, under the [MIT licence](/licence). You don’t have to name us.',
  ],
  [
    'Do I need Tailwind or shadcn/ui?',
    'No. The shadcn command only copies the files. The styles are plain CSS next to each part, and they get along with Tailwind if you use it.',
  ],
  [
    'What comes into my project?',
    'React components in TypeScript, their CSS, and one package: `motion`. Nothing calls home. You can read every file on the page of a part before you take it, or run the command with `--dry-run`.',
  ],
  [
    'Does it work with server components?',
    'Yes. The files say `use client` themselves, so your pages can stay on the server. They are drawn there first, and wake up in the browser.',
  ],
  [
    'How do I get a newer version?',
    'Run the same command again with `--diff` to see what changed, and without it to take the new files. It asks before it writes over yours.',
  ],
  [
    'How do I remove a part?',
    'Delete its folder in `components/piktly`. The folder `foundation` belongs to all of them, so it stays as long as you use one.',
  ],
  [
    'Can people use it with a keyboard and a screen reader?',
    'Yes. Everything that can be pressed can be reached with the keys and has a name, and it holds still when somebody has asked their computer for less movement.',
  ],
  [
    'Which browsers?',
    'Those that know `light-dark()` in CSS: Chrome and Edge from 123, Safari from 17.5, Firefox from 120.',
  ],
  [
    'Are the companies real?',
    'No. Every name, customer and number in the templates is made up. Change them in `words.ts`. Nothing is sent anywhere until you put your own code into `server.ts`.',
  ],
];
