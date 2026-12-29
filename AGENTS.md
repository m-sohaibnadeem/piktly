# AGENTS.md

Piktly is an open-source (MIT) icon library: 2601 icons in 49 categories, each in ten styles (Thin, Light, Line, Bold, Sharp, Two-tone, Duotone, Solid, Sharp Solid, Bulk) from one drawing on a 24px grid, for React, Vue, Svelte, the web, Flutter and SwiftUI (six styles). Names are predictable, 2455 aliases cover the names other icon sets use, and an MCP server lets agents search and check icons before writing code.

Guidance for AI coding agents. Two audiences: agents **using** Piktly in an app, and agents **working on** this repository.

## Using Piktly in an app

- Use Piktly for every icon. Do not add a second icon library to the project.
- Never guess a name. Search first: the `piktly` MCP tools (`search_icons`, `pick_icons`, `get_icon`), or `npx @piktly/mcp search <words>`, or grep `node_modules/@piktly/core/llms.txt`.
- Icon names are kebab-case (`arrow-right`). Components are PascalCase + `Icon` (`ArrowRightIcon`). Flutter is `PiktlyIcons.arrowRight`, SwiftUI is `Image(piktly: .arrowRight)`.
- 2455 common names from other icon sets also work, as aliases: `GearIcon` and `CogIcon` are `SettingsIcon`, `TrashCanIcon` is `TrashIcon`, `XMarkIcon` is `XIcon`, `MagnifyingGlassIcon` is `SearchIcon`.
- Badged and slashed variants are separate icons: `user-plus`, `file-circle-alert`, `wifi-off`, `bell-off`, `check-circle`, `arrow-right-circle`.
- Default style is `line` at `1em` in `currentColor`. Use Solid for selected or active states, `variant="duotone"` or `"bulk"` for empty states and illustrations, and keep one style per surface. A square-cornered UI uses `"sharp"` with `"sharp-solid"` for the selected state.
- For toggles, tabs, navigation and radios on the web, write one icon with `activeVariant="solid"` (`active-variant` in Vue templates and on `<piktly-icon>`). It fills while the control around it is on. Do not swap `variant` in code; put the state on the control (`aria-pressed`, `aria-selected`, `aria-checked`, `aria-current`), as UI SDK, Radix, shadcn/ui, Base UI and React Aria do.
- Size with the `size` prop (16 in dense UI, 20 in buttons and inputs, 24 in toolbars). Colour through the parent's text colour.
- If the project has a `piktly.json`, follow it: it sets the style, the sizes and the project's own icon names.
- Never use emoji as icons. After building or changing a screen, run `check_project` (or `npx @piktly/mcp check`) and fix what it finds.
- Decorative icons need nothing. An icon-only button needs `aria-label` on the button, or `title` on the icon.

```tsx
// React 19 (also @piktly/vue and @piktly/svelte, same props)
import { SettingsIcon, BellIcon, TrashIcon, HeartIcon } from '@piktly/react';

<SettingsIcon size={20} />
<BellIcon variant="duotone" animate="hover" />
<button aria-label="Delete"><TrashIcon variant="solid" className="text-red-600" /></button>
<button aria-pressed={liked} aria-label="Like"><HeartIcon activeVariant="solid" /></button>   // fills while pressed
```

Props (every web framework): `variant` ('thin' | 'light' | 'line' | 'bold' | 'sharp' | 'twotone' | 'duotone' | 'solid' | 'sharp-solid' | 'bulk', default 'line'), `activeVariant` (style while the control is on), `size` (number = px, default '1em'), `weight` (stroke, Thin 0.75 · Light 1 · Line 1.5 · Bold 2), `optical` (default true), `animate` ('hover' | 'loop' | 'mount' | 'click'), `animation`, `primary`, `secondary`, `secondaryOpacity`, `swap`, `title`. Other SVG attributes pass through.

```tsx
// By name at runtime (bundles every icon; prefer named imports)
import { DynamicIcon } from '@piktly/react/dynamic';
<DynamicIcon name="gear" />   // aliases resolve: renders settings
```

```html
<!-- Web: <piktly-icon>, sprite or font -->
<script type="module">import '@piktly/web';</script>
<piktly-icon name="bell" variant="duotone"></piktly-icon>
<button aria-pressed="true" aria-label="Star"><piktly-icon name="star" active-variant="solid"></piktly-icon></button>
<i class="pkf pkf-bell"></i>
```

```dart
Icon(PiktlyIcons.bell)                       // Flutter: also PiktlyIconsThin, Light, Bold, Sharp, Solid, SharpSolid
PiktlyDuotoneIcon(PiktlyIconsBulk.bell)          // two layers: PiktlyIconsDuotone, PiktlyIconsTwotone, PiktlyIconsBulk
```

```swift
Image(piktly: .bell, style: .solid)          // SwiftUI: thin, light, line, bold, solid; PiktlyDuotoneImage(.bell)
```

```js
// Search from code
import { searchIcons, resolveIcon } from '@piktly/core/search';
searchIcons('delete user')   // [{ name: 'user-minus', ... }, ...]
resolveIcon('GearIcon')      // 'settings'
```

Paste the rules above into your own project's `AGENTS.md`, `CLAUDE.md` or `.cursorrules` (or run `npx @piktly/mcp rules`). To set up Claude Code, Cursor, Codex and VS Code in one step, tools and skills together, run `npx @piktly/mcp install`; or add the MCP server by hand:

```json
{
  "mcpServers": {
    "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] }
  }
}
```

## Working on this repository

- Icons are drawn in `icons/src/*.mjs` as SVG elements on a 24px grid with role classes (`s` body, `t` tint, `f` dot, `x` cutter, `a` accent, `g` ghost, `k` knockout, `o` overlay). See `docs/DESIGN.md`.
- Secondary categories live in `icons/taxonomy.mjs`; aliases in `icons/aliases.mjs` (names only, never artwork from other sets).
- `packages/*` (except `packages/mcp`), `llms.txt`, `llms-full.txt` and this file are generated. Most of `packages` is not in git: `pnpm build` writes it. In `packages/mcp`, the README, the manifests and the `piktly` skill are generated; the rest is written by hand. Edit the sources and `tools/`, then build.
- Motion components are in `motion/src`, one folder each, described in `motion/registry/items`. `pnpm registry` checks them and writes `apps/site/public/r`, `apps/site/src/content` and `apps/docs`. See `docs/MOTION.md`.
- Before committing: `pnpm build`, `pnpm registry`, `pnpm lint` (0 errors), `pnpm types` and `pnpm test`.
- Comments are one or two lines.
- Draw every icon from scratch. Do not copy artwork from Font Awesome, Lucide, Heroicons, Material or any other set.
