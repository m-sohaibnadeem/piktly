---
name: icon-check
description: Check a screen for icon and image problems right after building or changing UI, without being asked. Finds icon names that do not exist, broken or placeholder images, emoji and text symbols used as icons, a second icon library, icon-only buttons with no label, and icons outside the project style, then fixes them. Also use when someone says icons look off, inconsistent or missing.
---

# Icon check

Run this when you finish building or changing a screen, before you say it is done. It takes seconds and works in any project, whichever icon library it uses.

## Run it

- With the `piktly` MCP server: call `check_project` with the absolute path of the project, or of the one file you changed.
- Without it: `npx @piktly/mcp check <path>`. It exits with an error when something is broken, so it also works in CI.

## Fix what it finds

| Finding | What to do |
|---|---|
| `unknown-icon` | The build will fail or the icon will be blank. Use one of the suggested names; check it with `get_icon`. |
| `broken-image` | The host has shut down, the file is missing, or a placeholder was left in. Use a real image from the project. If there is none, use an icon in the project's accent style or ask for one. Never invent a URL. |
| `emoji-icon` | Replace it with the suggested icon, in the project style, at the size the layout already uses. If one item in a row changes, change the whole row. |
| `second-library` | Keep one library. If the project already uses Piktly, follow the `icon-migrate` skill for the rest. |
| `unlabelled-button` | Add `aria-label` with the action: "Delete invoice", not "Trash icon". |
| `style-drift` | Use the styles and sizes in `piktly.json`. |

Run the check again after your fixes. A fix that adds a second icon style is worse than what it replaced.

## Use judgement

- Emoji are fine when they are the message: a reaction, something a person typed, a celebration in a sentence. The check already skips most of these; skip the rest yourself and say so.
- Do not change files that are not yours to change: vendored code, generated files, third-party embeds.
- If the project uses another icon library and the person did not ask to switch, fix the names and leave the library alone.

## Look at the screen too

The check reads source, so it cannot see these. If you can take a screenshot, look for them:

- Icons beside text sit on the text's centre line, with the same gap everywhere.
- Icons in one row share a size and a style. Only the selected one is solid.
- Every icon means what its label says. If you have to think about it, search for a plainer one.
- Dense screens (forms, tables, settings) stay quiet: no large decorative icons there.

## Report

One line per fix, with the file. List anything you left alone and why. If nothing was wrong, say the icons and images are clean.
