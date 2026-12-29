# @piktly/web

SVG files, sprites, icon fonts and the <piktly-icon> Web Component — part of [Piktly](https://github.com/m-sohaibnadeem/piktly): 2601 icons in ten styles from one drawing on a 24px grid.

```bash
npm i @piktly/web
```

```html
<script type="module">import '@piktly/web';</script>
<piktly-icon name="bell" variant="duotone" animate="hover"></piktly-icon>

<link rel="stylesheet" href="node_modules/@piktly/web/dist/piktly-font.css">
<i class="pkf pkf-bell"></i>  <i class="pkf-solid pkf-heart"></i>

<svg width="24" height="24"><use href="sprite-line.svg#pk-bell"/></svg>
```

`active-variant="solid"` makes `<piktly-icon>` fill while the control around it is pressed, selected, checked or current.

Standalone files: `svg/<style>/<name>.svg`. For [UI SDK](https://ui-sdk.dev), `@piktly/web/ui-sdk.css` replaces the icons its stylesheet draws.

## Finding icons

Every icon name, alias and tag is in [`@piktly/core/llms.txt`](https://piktly.site/llms-full.txt). For AI agents, add the MCP server so they search instead of guessing:

```json
{
  "mcpServers": {
    "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] }
  }
}
```

## Rules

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

## Source and licence

MIT licensed, free for personal and commercial work. The source is at https://github.com/m-sohaibnadeem/piktly.
