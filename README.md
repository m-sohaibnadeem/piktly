<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo/logo-dark.svg">
    <img src="docs/logo/logo-light.svg" alt="Piktly" height="60">
  </picture>
</h1>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/showcase-dark.svg">
  <img src="docs/showcase-light.svg" alt="Fifty Piktly icons in Duotone, Line, Solid, Two-tone and Bulk" width="960">
</picture>

2,601 icons in 49 categories, in ten styles (**Thin, Light, Line, Bold, Sharp, Two-tone, Duotone, Solid, Sharp Solid, Bulk**), all from one source drawing on a 24px grid. 1,811 have their own drawing; the other 790 are generated from those with badges (`bell-circle-plus`), corners (`folder-lock`), slashes (`wifi-off`) and frames (`heart-square`). Icons can belong to several categories, as in Font Awesome (`bell` is in Interface and in Alerts & Notifications). They ship for React, Vue, Svelte, the web (SVG, sprite, icon font, `<piktly-icon>`), Flutter and SwiftUI (six styles). Stroke weight can change live, sizing is optical, and 25 micro-animations are built in.

> The packages build from this repository. They are **not published** to npm, pub.dev or Swift Package Index yet.

## Packages

| Package | Ships | Usage |
|---|---|---|
| `@piktly/react` | React 19 components (`ref` as a prop, no `forwardRef`) | `<BellIcon variant="duotone" animate="hover" />` |
| `@piktly/vue` | Vue 3.5 components | `<BellIcon variant="duotone" :size="24" />` |
| `@piktly/svelte` | Svelte 5 components (runes) | `<BellIcon variant="duotone" size={24} />` |
| `@piktly/web` | SVG files, sprites, TTF/WOFF2 fonts, `<piktly-icon>` | `<piktly-icon name="bell" variant="duotone">` or `<i class="pkf pkf-bell">` |
| `@piktly/core` | Icon data, a framework-free renderer (`toSvg`, `iconTree`) and search (`searchIcons`, `resolveIcon`) | `toSvg(bell, { variant: 'solid' })` |
| `@piktly/mcp` | MCP server, CLI and skills for AI agents | `npx @piktly/mcp install` |
| `piktly` (Flutter) | Icon fonts plus `PiktlyIcons*`, `PiktlyDuotoneIcon`, `PiktlyAnimated` | `Icon(PiktlyIcons.bell)` |
| `Piktly` (Swift) | Asset catalog plus `Image(piktly:)`, `PiktlyDuotoneImage`, `.piktlyMotion` | `Image(piktly: .bell, style: .solid)` |

Every web framework takes the same props: `variant`, `activeVariant`, `size`, `weight`, `optical`, `animate` (`hover` · `loop` · `mount` · `click`), `animation`, `primary`, `secondary`, `secondaryOpacity`, `swap` and `title`.

## Icons that react

Write an icon once and it follows its control:

<img src="docs/react.gif" alt="Icons filling in as buttons, options and tabs are pressed" width="440">

```tsx
<Toggle aria-label="Like"><HeartIcon activeVariant="solid" /></Toggle>
<TabsTrigger value="home"><HomeIcon activeVariant="solid" /> Home</TabsTrigger>
<label><input type="radio" name="ship" /> <TrainIcon activeVariant="duotone" /></label>
```

The heart fills while the toggle is pressed, the house while its tab is selected, the train while its radio is checked. It works because all ten styles come from one drawing, so they line up exactly.

- **No script.** It is CSS. In React Server Components the icon is plain markup.
- **Any component library.** It reads `aria-pressed`, `aria-selected`, `aria-checked`, `aria-current` and `data-state`, so [UI SDK](docs/UI-SDK.md), Radix, shadcn/ui, Base UI, React Aria, Headless UI and plain HTML all work with nothing to set up.
- **The nearest control wins**, so an unselected row inside a selected one stays outlined.
- **Any other moment** is one variable: `.card:hover { --pk-on: 1 }`, or `hover:[--pk-on:1]` in Tailwind.

`active-variant` in Vue templates and on `<piktly-icon>`. Not in the Flutter and SwiftUI packages yet.

## For AI agents

Agents pick an icon library by what they can use without mistakes. This one is built for that:

- **No guessing.** The MCP server (`@piktly/mcp`) gives agents `search_icons`, `pick_icons` (one icon for each need on a screen, plus one import line), `get_icon` (names, aliases or component names in; install, import, markup or SVG out) and `list_categories`. The same search runs from the CLI (`npx @piktly/mcp search "log out"`) and from code (`@piktly/core/search`).
- **One style per project.** `piktly.json` holds the style, the sizes and the project's own icon names. Every tool follows it, so the next screen, and the next agent, matches the last one.
- **A start for common screens.** `get_kit` returns a ready-made icon list for settings, checkout, dashboard, sign-in, chat, data tables and a dozen more.
- **A check before "done".** `check_project` finds emoji used as icons, broken images, icon names that do not exist, a second icon library and unlabelled icon buttons, with file, line and fix.
- **A way in.** `npx @piktly/mcp migrate` moves a project from Lucide, Heroicons, Tabler, Phosphor, Radix, React Icons, MUI Icons or Font Awesome. It shows a plan first and leaves what it cannot match.
- **Names agents already know.** 2,400+ aliases cover the names other icon sets use: `GearIcon` and `CogIcon` are `SettingsIcon`, `XMarkIcon` is `XIcon`, `TrashCanIcon` is `TrashIcon`. They work as imports, in `DynamicIcon` and in search.
- **Docs agents read.** [`llms.txt`](llms.txt) and [`llms-full.txt`](llms-full.txt) (every icon with aliases and tags, one line each), [`AGENTS.md`](AGENTS.md), [four skills](packages/mcp/skills), and READMEs in every package.
- **Checks in the editor.** Every component's JSDoc carries its tags, aliases and a preview image, so hovering an import shows the icon.

Once the packages are published, one command sets up Claude Code, Cursor, Codex and VS Code:

```bash
npx @piktly/mcp install
```

Or add the server by hand:

```json
{ "mcpServers": { "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] } } }
```

`npx @piktly/mcp rules` prints a block to paste into a project's `AGENTS.md`, `CLAUDE.md` or `.cursorrules`.

## Motion components

134 components, 77 sections, 21 backgrounds and 15 page templates for React 19, all built on one idea: everything starts from one point and goes back to it. Look at them on [the website](https://piktly.site/components), and add one with the shadcn command. The code is copied into your project and is yours.

```bash
npx shadcn@latest add https://piktly.site/r/string-slider.json
```

## Repository

```
icons/       the drawings, their categories and their other names
motion/      the motion components: src, demos, a playground, and the registry build
packages/    what goes to npm, pub.dev and Swift. Generated, except packages/mcp
apps/site    the website
apps/docs    the documentation
tools/       the icon build and the linter
tests/       tests for all of it
docs/        design language, motion rules, releasing
```

```bash
pnpm install
```

```bash
pnpm build
```

```bash
pnpm dev
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to add an icon or a component. [docs/DESIGN.md](docs/DESIGN.md) is the design language of the icons, and [docs/MOTION.md](docs/MOTION.md) the rules for everything that moves.

## License

[MIT](LICENSE)
