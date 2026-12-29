// Writes llms.txt, llms-full.txt, AGENTS.md, the skills, the package READMEs and the MCP registry entry.
import fs from 'node:fs';
import path from 'node:path';
import {
  write,
  pascal,
  VERSION,
  HOME,
  MCP_NAME,
  REPO,
  REPO_NAME,
  SOURCE_NOTE,
  STYLE_COUNT,
  STYLE_NAMES,
} from './util.mjs';

const RAW = `https://raw.githubusercontent.com/${REPO_NAME}/main`;
const pkgLink = (p) => `${REPO}/tree/main/packages/${p}`;
const skillLink = (s) => `[${s}](${RAW}/packages/mcp/skills/${s}/SKILL.md)`;
const FLUTTER_ADD = `flutter pub add 'piktly:{"git":{"url":"${REPO}","path":"packages/flutter"}}'`;
const MCP_JSON = `{
  "mcpServers": {
    "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] }
  }
}`;

function facts(icons) {
  const base = icons.filter((ic) => !ic.base).length;
  const cats = [...new Set(icons.flatMap((ic) => ic.categories))].sort();
  return {
    n: icons.length,
    base,
    gen: icons.length - base,
    cats,
    aliases: Object.keys(icons.aliases).length,
  };
}

const RULES = (f) => `- Use Piktly for every icon. Do not add a second icon library to the project.
- Never guess a name. Search first: the \`piktly\` MCP tools (\`search_icons\`, \`pick_icons\`, \`get_icon\`), or \`npx @piktly/mcp search <words>\`, or grep \`node_modules/@piktly/core/llms.txt\`.
- Icon names are kebab-case (\`arrow-right\`). Components are PascalCase + \`Icon\` (\`ArrowRightIcon\`). Flutter is \`PiktlyIcons.arrowRight\`, SwiftUI is \`Image(piktly: .arrowRight)\`.
- ${f.aliases} common names from other icon sets also work, as aliases: \`GearIcon\` and \`CogIcon\` are \`SettingsIcon\`, \`TrashCanIcon\` is \`TrashIcon\`, \`XMarkIcon\` is \`XIcon\`, \`MagnifyingGlassIcon\` is \`SearchIcon\`.
- Badged and slashed variants are separate icons: \`user-plus\`, \`file-circle-alert\`, \`wifi-off\`, \`bell-off\`, \`check-circle\`, \`arrow-right-circle\`.
- Default style is \`line\` at \`1em\` in \`currentColor\`. Use Solid for selected or active states, \`variant="duotone"\` or \`"bulk"\` for empty states and illustrations, and keep one style per surface. A square-cornered UI uses \`"sharp"\` with \`"sharp-solid"\` for the selected state.
- For toggles, tabs, navigation and radios on the web, write one icon with \`activeVariant="solid"\` (\`active-variant\` in Vue templates and on \`<piktly-icon>\`). It fills while the control around it is on. Do not swap \`variant\` in code; put the state on the control (\`aria-pressed\`, \`aria-selected\`, \`aria-checked\`, \`aria-current\`), as UI SDK, Radix, shadcn/ui, Base UI and React Aria do.
- Size with the \`size\` prop (16 in dense UI, 20 in buttons and inputs, 24 in toolbars). Colour through the parent's text colour.
- If the project has a \`piktly.json\`, follow it: it sets the style, the sizes and the project's own icon names.
- Never use emoji as icons. After building or changing a screen, run \`check_project\` (or \`npx @piktly/mcp check\`) and fix what it finds.
- Decorative icons need nothing. An icon-only button needs \`aria-label\` on the button, or \`title\` on the icon.`;

const USAGE = `\`\`\`tsx
// React 19 (also @piktly/vue and @piktly/svelte, same props)
import { SettingsIcon, BellIcon, TrashIcon, HeartIcon } from '@piktly/react';

<SettingsIcon size={20} />
<BellIcon variant="duotone" animate="hover" />
<button aria-label="Delete"><TrashIcon variant="solid" className="text-red-600" /></button>
<button aria-pressed={liked} aria-label="Like"><HeartIcon activeVariant="solid" /></button>   // fills while pressed
\`\`\`

Props (every web framework): \`variant\` ('thin' | 'light' | 'line' | 'bold' | 'sharp' | 'twotone' | 'duotone' | 'solid' | 'sharp-solid' | 'bulk', default 'line'), \`activeVariant\` (style while the control is on), \`size\` (number = px, default '1em'), \`weight\` (stroke, Thin 0.75 · Light 1 · Line 1.5 · Bold 2), \`optical\` (default true), \`animate\` ('hover' | 'loop' | 'mount' | 'click'), \`animation\`, \`primary\`, \`secondary\`, \`secondaryOpacity\`, \`swap\`, \`title\`. Other SVG attributes pass through.

\`\`\`tsx
// By name at runtime (bundles every icon; prefer named imports)
import { DynamicIcon } from '@piktly/react/dynamic';
<DynamicIcon name="gear" />   // aliases resolve: renders settings
\`\`\`

\`\`\`html
<!-- Web: <piktly-icon>, sprite or font -->
<script type="module">import '@piktly/web';</script>
<piktly-icon name="bell" variant="duotone"></piktly-icon>
<button aria-pressed="true" aria-label="Star"><piktly-icon name="star" active-variant="solid"></piktly-icon></button>
<i class="pkf pkf-bell"></i>
\`\`\`

\`\`\`dart
Icon(PiktlyIcons.bell)                       // Flutter: also PiktlyIconsThin, Light, Bold, Sharp, Solid, SharpSolid
PiktlyDuotoneIcon(PiktlyIconsBulk.bell)          // two layers: PiktlyIconsDuotone, PiktlyIconsTwotone, PiktlyIconsBulk
\`\`\`

\`\`\`swift
Image(piktly: .bell, style: .solid)          // SwiftUI: thin, light, line, bold, solid; PiktlyDuotoneImage(.bell)
\`\`\`

\`\`\`js
// Search from code
import { searchIcons, resolveIcon } from '@piktly/core/search';
searchIcons('delete user')   // [{ name: 'user-minus', ... }, ...]
resolveIcon('GearIcon')      // 'settings'
\`\`\``;

export function genAgents(ROOT, icons) {
  const f = facts(icons);
  const intro = `Piktly is an open-source (MIT) icon library: ${f.n} icons in ${f.cats.length} categories, each in ${STYLE_COUNT} styles (${STYLE_NAMES}) from one drawing on a 24px grid, for React, Vue, Svelte, the web, Flutter and SwiftUI (six styles). Names are predictable, ${f.aliases} aliases cover the names other icon sets use, and an MCP server lets agents search and check icons before writing code.`;

  // llms.txt: the map (https://llmstxt.org)
  write(
    path.join(ROOT, 'llms.txt'),
    `# Piktly

> ${intro}

Agents: search before you write an icon name. Add the MCP server, or run \`npx @piktly/mcp search <words>\`.

## Docs

- [Full reference for agents](${HOME}/llms-full.txt): usage for every platform, rules, and every icon with its aliases and tags
- [README](${RAW}/README.md): packages and repository layout
- [Design language](${RAW}/docs/DESIGN.md): grid, keylines, strokes and styles
- [Agent rules](${RAW}/AGENTS.md): conventions to follow when adding icons to a UI

## Packages

- [@piktly/react](${pkgLink('react')}): React 19 components, \`import { BellIcon } from '@piktly/react'\`
- [@piktly/vue](${pkgLink('vue')}): Vue 3.5 components
- [@piktly/svelte](${pkgLink('svelte')}): Svelte 5 components
- [@piktly/web](${pkgLink('web')}): SVG files, sprites, icon fonts, \`<piktly-icon>\`
- [@piktly/core](${pkgLink('core')}): data, \`toSvg\`, \`searchIcons\`, \`resolveIcon\`
- [@piktly/mcp](${pkgLink('mcp')}): MCP server and CLI for agents
- [piktly](${REPO}/tree/main/packages/flutter): Flutter
- [Piktly](${REPO}/tree/main/packages/swift): SwiftUI

## Data

- \`@piktly/core/meta.json\`: every icon with categories, tags and aliases
- [aliases.json](${HOME}/aliases.json): alias → icon name

## Skills for agents

One command installs them for Claude Code, Cursor, Codex and VS Code: \`npx @piktly/mcp install\`

- ${skillLink('piktly')}: find the right icon and write the code
- ${skillLink('icon-style')}: choose one style for a project and save it
- ${skillLink('icon-check')}: find and fix icon and image problems after building a screen
- ${skillLink('icon-migrate')}: move from another icon library
`,
  );

  // llms-full.txt: everything an agent needs in one file, greppable
  const rows = icons.map(
    (ic) =>
      `${ic.name} | ${pascal(ic.name)}Icon | ${ic.categories.join(', ')} | ${ic.tags.join(' ')}${ic.aliases.length ? ` | aka ${ic.aliases.join(' ')}` : ''}`,
  );
  const full = `# Piktly — full reference

> ${intro}

## Install

| Platform | Install |
|---|---|
| React 19 | \`npm i @piktly/react\` |
| Vue 3.5 | \`npm i @piktly/vue\` |
| Svelte 5 | \`npm i @piktly/svelte\` |
| Web (SVG, sprite, font, \`<piktly-icon>\`) | \`npm i @piktly/web\` |
| Data + renderer + search | \`npm i @piktly/core\` |
| Flutter | \`${FLUTTER_ADD}\` |
| SwiftUI | Swift Package: ${REPO} |
| Agents (MCP + CLI) | \`npx -y @piktly/mcp\` |

## Use

${USAGE}

## Rules for agents

${RULES(f)}

## MCP server

\`\`\`json
${MCP_JSON}
\`\`\`

Tools: \`search_icons\` (query → ranked names), \`pick_icons\` (list of UI needs → one icon each and one import line), \`get_kit\` (a screen such as settings or checkout → a ready-made icon list), \`get_icon\` (name or alias → install, import, markup or SVG; suggests names when wrong), \`project_style\` (the project's style file), \`check_project\` (find emoji icons, broken images, wrong names, mixed libraries, unlabelled buttons), \`plan_migration\` (move from another library), \`list_categories\`, \`setup_guide\`.

## Categories

${f.cats.join(', ')}

## Every icon

Format: name | React/Vue/Svelte component | categories | tags | aliases

${rows.join('\n')}
`;
  write(path.join(ROOT, 'llms-full.txt'), full);
  write(path.join(ROOT, 'packages/core/llms.txt'), full);

  // AGENTS.md: read by Codex, Cursor, Copilot, Claude Code and others working in this repository
  write(
    path.join(ROOT, 'AGENTS.md'),
    `# AGENTS.md

${intro}

Guidance for AI coding agents. Two audiences: agents **using** Piktly in an app, and agents **working on** this repository.

## Using Piktly in an app

${RULES(f)}

${USAGE}

Paste the rules above into your own project's \`AGENTS.md\`, \`CLAUDE.md\` or \`.cursorrules\` (or run \`npx @piktly/mcp rules\`). To set up Claude Code, Cursor, Codex and VS Code in one step, tools and skills together, run \`npx @piktly/mcp install\`; or add the MCP server by hand:

\`\`\`json
${MCP_JSON}
\`\`\`

## Working on this repository

- Icons are drawn in \`icons/src/*.mjs\` as SVG elements on a 24px grid with role classes (\`s\` body, \`t\` tint, \`f\` dot, \`x\` cutter, \`a\` accent, \`g\` ghost, \`k\` knockout, \`o\` overlay). See \`docs/DESIGN.md\`.
- Secondary categories live in \`icons/taxonomy.mjs\`; aliases in \`icons/aliases.mjs\` (names only, never artwork from other sets).
- \`packages/*\` (except \`packages/mcp\`), \`llms.txt\`, \`llms-full.txt\` and this file are generated. Most of \`packages\` is not in git: \`pnpm build\` writes it. In \`packages/mcp\`, the README, the manifests and the \`piktly\` skill are generated; the rest is written by hand. Edit the sources and \`tools/\`, then build.
- Motion components are in \`motion/src\`, one folder each, described in \`motion/registry/items\`. \`pnpm registry\` checks them and writes \`apps/site/public/r\`, \`apps/site/src/content\` and \`apps/docs\`. See \`docs/MOTION.md\`.
- Before committing: \`pnpm build\`, \`pnpm registry\`, \`pnpm lint\` (0 errors), \`pnpm types\` and \`pnpm test\`.
- Comments are one or two lines.
- Draw every icon from scratch. Do not copy artwork from Font Awesome, Lucide, Heroicons, Material or any other set.
`,
  );

  // The main skill. The others in packages/mcp/skills are written by hand.
  write(
    path.join(ROOT, 'packages/mcp/skills/piktly/SKILL.md'),
    `---
name: piktly
description: Add icons to a UI with Piktly (${f.n} icons, ${STYLE_COUNT} styles; React, Vue, Svelte, web, Flutter, SwiftUI). Use whenever code needs an icon, an icon button, or an icon library, or when the project depends on @piktly/*.
---

# Piktly

${intro}

## Before the first icon

Call \`project_style\`, or look for \`piktly.json\`. It sets the style, the sizes and the project's own names. If there is none, follow the \`icon-style\` skill to choose one.

## Find the right icon

List every icon the screen needs before you search: navigation, actions, states, empty states. For a common screen (settings, checkout, dashboard, sign-in, data table, chat and more), start from \`get_kit\` or \`npx @piktly/mcp kit <screen>\` and delete what you do not need.

1. If the \`piktly\` MCP server is connected, call \`pick_icons\` with every UI need on the screen ("settings button", "delete row", "search field"), or \`search_icons\` for one idea. Call \`get_icon\` to confirm a name you are unsure of.
2. Otherwise run \`npx @piktly/mcp search "<words>"\` or \`npx @piktly/mcp pick "<need>" "<need>"\`.
3. Offline, grep \`node_modules/@piktly/core/llms.txt\` (one line per icon: name | component | categories | tags | aliases).

## Write the code

${USAGE}

## Rules

${RULES(f)}

## When the screen is done

Run \`check_project\` or \`npx @piktly/mcp check\`, and fix what it finds. The \`icon-check\` skill explains each finding.
`,
  );

  // Package READMEs (npm shows them; agents read them in node_modules)
  const pkgReadme = (name, title, install, example) => `# ${name}

${title} — part of [Piktly](${REPO}): ${f.n} icons in ${STYLE_COUNT} styles from one drawing on a 24px grid.

\`\`\`bash
${install}
\`\`\`

${example}

## Finding icons

Every icon name, alias and tag is in [\`@piktly/core/llms.txt\`](${HOME}/llms-full.txt). For AI agents, add the MCP server so they search instead of guessing:

\`\`\`json
${MCP_JSON}
\`\`\`

## Rules

${RULES(f)}

## Source and licence

MIT licensed, free for personal and commercial work. ${SOURCE_NOTE}
`;
  write(
    path.join(ROOT, 'packages/react/README.md'),
    pkgReadme(
      '@piktly/react',
      'React 19 components, tree-shakable and typed, with previews on hover in your editor',
      'npm i @piktly/react',
      USAGE.split('\n```\n\n')[0] + '\n```',
    ),
  );
  write(
    path.join(ROOT, 'packages/vue/README.md'),
    pkgReadme(
      '@piktly/vue',
      'Vue 3.5 components',
      'npm i @piktly/vue',
      '```vue\n<script setup>\nimport { ref } from \'vue\';\nimport { SettingsIcon, BellIcon } from \'@piktly/vue\';\nconst on = ref(false);\n</script>\n\n<template>\n  <SettingsIcon :size="20" />\n  <BellIcon variant="duotone" animate="hover" />\n  <button :aria-pressed="on" aria-label="Alerts" @click="on = !on"><BellIcon active-variant="solid" /></button>\n</template>\n```',
    ),
  );
  write(
    path.join(ROOT, 'packages/svelte/README.md'),
    pkgReadme(
      '@piktly/svelte',
      'Svelte 5 components',
      'npm i @piktly/svelte',
      '```svelte\n<script>\n  import { SettingsIcon, BellIcon } from \'@piktly/svelte\';\n</script>\n\n<SettingsIcon size={20} />\n<BellIcon variant="duotone" animate="hover" />\n```',
    ),
  );
  write(
    path.join(ROOT, 'packages/core/README.md'),
    pkgReadme(
      '@piktly/core',
      'Icon data, a framework-free renderer and search',
      'npm i @piktly/core',
      "```js\nimport { iconBell, toSvg } from '@piktly/core';\nimport { searchIcons, resolveIcon } from '@piktly/core/search';\n\ntoSvg(iconBell, { variant: 'solid', size: 24 });\nsearchIcons('delete user');   // user-minus first\nresolveIcon('GearIcon');      // 'settings'\n```",
    ),
  );
  write(
    path.join(ROOT, 'packages/web/README.md'),
    pkgReadme(
      '@piktly/web',
      'SVG files, sprites, icon fonts and the <piktly-icon> Web Component',
      'npm i @piktly/web',
      '```html\n<script type="module">import \'@piktly/web\';</script>\n<piktly-icon name="bell" variant="duotone" animate="hover"></piktly-icon>\n\n<link rel="stylesheet" href="node_modules/@piktly/web/dist/piktly-font.css">\n<i class="pkf pkf-bell"></i>  <i class="pkf-solid pkf-heart"></i>\n\n<svg width="24" height="24"><use href="sprite-line.svg#pk-bell"/></svg>\n```\n\n`active-variant="solid"` makes `<piktly-icon>` fill while the control around it is pressed, selected, checked or current.\n\nStandalone files: `svg/<style>/<name>.svg`. For [UI SDK](https://ui-sdk.dev), `@piktly/web/ui-sdk.css` replaces the icons its stylesheet draws.',
    ),
  );

  // Flutter and Swift come from the source repository, so the MCP server must know whether it is open.
  write(
    path.join(ROOT, 'packages/mcp/links.js'),
    `// Generated by tools/build.mjs. Do not edit.
export const FLUTTER = ${JSON.stringify(FLUTTER_ADD)};
export const SWIFT = ${JSON.stringify(`.package(url: "${REPO}", from: "${VERSION}")`)};
`,
  );

  // MCP package README and registry entry
  write(
    path.join(ROOT, 'packages/mcp/README.md'),
    `# @piktly/mcp

An MCP server and CLI that let AI agents use [Piktly](${REPO}) without guessing: search ${f.n} icons by meaning, pick one icon for each need on a screen, confirm names, and get the exact install command, import and markup for React, Vue, Svelte, the web, Flutter, SwiftUI or raw SVG. It works offline and has no dependencies beyond the icon data.

It also keeps a project consistent: one saved icon style, ready-made icon lists for common screens, a check that catches what agents get wrong, and a safe move from other icon libraries. No account, no key, no limits.

## Set up your agents

In your project folder:

\`\`\`bash
npx @piktly/mcp install
\`\`\`

This adds the MCP server and four skills for the agents your project uses (Claude Code, Cursor, Codex, VS Code), or for all of them. It merges into your existing config files. To choose, add \`--agent claude,cursor\`.

### Or by hand

Claude Code, as a plugin with the skills:

\`\`\`bash
claude plugin marketplace add ${REPO_NAME} --sparse .claude-plugin packages/mcp
\`\`\`

\`\`\`bash
claude plugin install piktly@piktly
\`\`\`

Claude Code, the server alone:

\`\`\`bash
claude mcp add piktly -- npx -y @piktly/mcp
\`\`\`

Cursor (\`.cursor/mcp.json\`), Claude Desktop (\`claude_desktop_config.json\`), Windsurf and others:

\`\`\`json
${MCP_JSON}
\`\`\`

VS Code (\`.vscode/mcp.json\`):

\`\`\`json
{ "servers": { "piktly": { "type": "stdio", "command": "npx", "args": ["-y", "@piktly/mcp"] } } }
\`\`\`

## Tools

| Tool | Does |
|---|---|
| \`search_icons\` | Query → ranked icons, with names, components, categories and aliases. Understands phrases ("log out", "dark mode toggle"), plurals, typos and names from other sets (gear, x-mark, trash-2). |
| \`pick_icons\` | List of UI needs → the best icon for each, alternatives, and one import line with markup. |
| \`get_icon\` | Name, alias or component name → install, import and usage for a framework, or SVG. Wrong names get the closest matches. |
| \`get_kit\` | A screen ("settings", "checkout", "dashboard") → a ready-made, consistent icon list. |
| \`project_style\` | The style this project has settled on, or a file to save when there is none. |
| \`check_project\` | Emoji used as icons, broken images, icon names that do not exist, a second icon library, unlabelled icon buttons, icons outside the project style. Reads files only. |
| \`plan_migration\` | Which Lucide, Heroicons, Tabler, Phosphor, Radix, React Icons, MUI or Font Awesome icon becomes which. Changes nothing. |
| \`list_categories\` | ${f.cats.length} categories with counts, or every icon in one. |
| \`setup_guide\` | Install, props and naming rules for one framework. |

Resources: \`piktly://guide\` and \`piktly://icons\` (every icon with aliases and tags).

## Skills

| Skill | Your agent uses it |
|---|---|
| \`piktly\` | whenever code needs an icon |
| \`icon-style\` | before the first icon in a project, to choose one style and save it |
| \`icon-check\` | after building or changing a screen, to find and fix problems |
| \`icon-migrate\` | to move a project from another icon library |

## One style per project

\`npx @piktly/mcp init\` saves \`piktly.json\`. Commit it, and every tool, agent and teammate follows it:

\`\`\`json
{
  "framework": "react",
  "style": "line",
  "active": "solid",
  "accent": "duotone",
  "sizes": [16, 20, 24],
  "icons": { "workspace": "building" }
}
\`\`\`

\`active\` is for the selected state, \`accent\` for empty states and feature grids, and \`icons\` holds the project's own choices, which \`pick_icons\` and \`get_kit\` use first.

## CLI

\`\`\`bash
npx @piktly/mcp kit checkout
\`\`\`

\`\`\`bash
npx @piktly/mcp check
\`\`\`

\`\`\`bash
npx @piktly/mcp migrate
\`\`\`

\`check\` exits with an error when an icon name does not exist or an image cannot load, so you can run it in CI. \`migrate\` shows a plan; add \`--write\` to apply it.

\`\`\`bash
npx @piktly/mcp search "log out"
\`\`\`

\`\`\`bash
npx @piktly/mcp pick "settings button" "delete row" "search field" --framework vue
\`\`\`

\`\`\`bash
npx @piktly/mcp get gear --framework swift --variant solid
\`\`\`

\`\`\`bash
npx @piktly/mcp svg bell --variant duotone > bell.svg
\`\`\`

\`\`\`bash
npx @piktly/mcp rules >> AGENTS.md
\`\`\`

Add \`--json\` for machine-readable output.

## Source and licence

MIT licensed, free for personal and commercial work. ${SOURCE_NOTE}
`,
  );
  write(
    path.join(ROOT, 'packages/mcp/server.json'),
    JSON.stringify(
      {
        $schema: 'https://static.modelcontextprotocol.io/schemas/2025-10-17/server.schema.json',
        name: MCP_NAME,
        title: 'Piktly',
        description: `Search ${f.n} icons and get exact code for React, Vue, Svelte, web, Flutter and SwiftUI.`,
        version: VERSION,
        repository: { url: REPO, source: 'github', subfolder: 'packages/mcp' },
        packages: [
          { registryType: 'npm', identifier: '@piktly/mcp', version: VERSION, transport: { type: 'stdio' } },
        ],
      },
      null,
      2,
    ) + '\n',
  );

  // Claude Code plugin: packages/mcp is the plugin (server + skills); the marketplace points at it.
  const about = `Icons for coding agents: search ${f.n} free icons in ${STYLE_COUNT} styles, keep one style per project, start from ready-made icon lists, check finished screens, and move from other icon libraries. No sign-in.`;
  const plugin = {
    name: 'piktly',
    displayName: 'Piktly',
    version: VERSION,
    description: about,
    author: { name: 'Piktly', url: REPO },
    homepage: HOME,
    repository: REPO,
    license: 'MIT',
    keywords: ['icons', 'svg', 'react', 'vue', 'svelte', 'design', 'mcp'],
  };
  write(path.join(ROOT, 'packages/mcp/.claude-plugin/plugin.json'), JSON.stringify(plugin, null, 2) + '\n');
  write(path.join(ROOT, 'packages/mcp/.mcp.json'), MCP_JSON + '\n');
  write(
    path.join(ROOT, '.claude-plugin/marketplace.json'),
    JSON.stringify(
      {
        name: 'piktly',
        description: 'Piktly for coding agents',
        owner: { name: 'Piktly', url: REPO },
        plugins: [{ name: 'piktly', source: './packages/mcp', description: about }],
      },
      null,
      2,
    ) + '\n',
  );
}
