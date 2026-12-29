# @piktly/mcp

An MCP server and CLI that let AI agents use [Piktly](https://github.com/m-sohaibnadeem/piktly) without guessing: search 2601 icons by meaning, pick one icon for each need on a screen, confirm names, and get the exact install command, import and markup for React, Vue, Svelte, the web, Flutter, SwiftUI or raw SVG. It works offline and has no dependencies beyond the icon data.

It also keeps a project consistent: one saved icon style, ready-made icon lists for common screens, a check that catches what agents get wrong, and a safe move from other icon libraries. No account, no key, no limits.

## Set up your agents

In your project folder:

```bash
npx @piktly/mcp install
```

This adds the MCP server and four skills for the agents your project uses (Claude Code, Cursor, Codex, VS Code), or for all of them. It merges into your existing config files. To choose, add `--agent claude,cursor`.

### Or by hand

Claude Code, as a plugin with the skills:

```bash
claude plugin marketplace add m-sohaibnadeem/piktly --sparse .claude-plugin packages/mcp
```

```bash
claude plugin install piktly@piktly
```

Claude Code, the server alone:

```bash
claude mcp add piktly -- npx -y @piktly/mcp
```

Cursor (`.cursor/mcp.json`), Claude Desktop (`claude_desktop_config.json`), Windsurf and others:

```json
{
  "mcpServers": {
    "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] }
  }
}
```

VS Code (`.vscode/mcp.json`):

```json
{ "servers": { "piktly": { "type": "stdio", "command": "npx", "args": ["-y", "@piktly/mcp"] } } }
```

## Tools

| Tool | Does |
|---|---|
| `search_icons` | Query → ranked icons, with names, components, categories and aliases. Understands phrases ("log out", "dark mode toggle"), plurals, typos and names from other sets (gear, x-mark, trash-2). |
| `pick_icons` | List of UI needs → the best icon for each, alternatives, and one import line with markup. |
| `get_icon` | Name, alias or component name → install, import and usage for a framework, or SVG. Wrong names get the closest matches. |
| `get_kit` | A screen ("settings", "checkout", "dashboard") → a ready-made, consistent icon list. |
| `project_style` | The style this project has settled on, or a file to save when there is none. |
| `check_project` | Emoji used as icons, broken images, icon names that do not exist, a second icon library, unlabelled icon buttons, icons outside the project style. Reads files only. |
| `plan_migration` | Which Lucide, Heroicons, Tabler, Phosphor, Radix, React Icons, MUI or Font Awesome icon becomes which. Changes nothing. |
| `list_categories` | 49 categories with counts, or every icon in one. |
| `setup_guide` | Install, props and naming rules for one framework. |

Resources: `piktly://guide` and `piktly://icons` (every icon with aliases and tags).

## Skills

| Skill | Your agent uses it |
|---|---|
| `piktly` | whenever code needs an icon |
| `icon-style` | before the first icon in a project, to choose one style and save it |
| `icon-check` | after building or changing a screen, to find and fix problems |
| `icon-migrate` | to move a project from another icon library |

## One style per project

`npx @piktly/mcp init` saves `piktly.json`. Commit it, and every tool, agent and teammate follows it:

```json
{
  "framework": "react",
  "style": "line",
  "active": "solid",
  "accent": "duotone",
  "sizes": [16, 20, 24],
  "icons": { "workspace": "building" }
}
```

`active` is for the selected state, `accent` for empty states and feature grids, and `icons` holds the project's own choices, which `pick_icons` and `get_kit` use first.

## CLI

```bash
npx @piktly/mcp kit checkout
```

```bash
npx @piktly/mcp check
```

```bash
npx @piktly/mcp migrate
```

`check` exits with an error when an icon name does not exist or an image cannot load, so you can run it in CI. `migrate` shows a plan; add `--write` to apply it.

```bash
npx @piktly/mcp search "log out"
```

```bash
npx @piktly/mcp pick "settings button" "delete row" "search field" --framework vue
```

```bash
npx @piktly/mcp get gear --framework swift --variant solid
```

```bash
npx @piktly/mcp svg bell --variant duotone > bell.svg
```

```bash
npx @piktly/mcp rules >> AGENTS.md
```

Add `--json` for machine-readable output.

## Source and licence

MIT licensed, free for personal and commercial work. The source is at https://github.com/m-sohaibnadeem/piktly.
