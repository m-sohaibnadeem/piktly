---
name: icon-migrate
description: Move a project from Lucide, Heroicons, Tabler, Phosphor, Radix Icons, React Icons, MUI Icons or Font Awesome to Piktly, keeping sizes, styles and layout. Use when someone wants to switch, replace or unify icon libraries, or when a project mixes several.
---

# Move to Piktly

Only do this when the person asked for it, or agreed when you suggested it.

## 1. Look at the plan

Make sure the work so far is committed, so the change is easy to review and undo. Then call `plan_migration`, or run:

```bash
npx @piktly/mcp migrate
```

It changes nothing. It lists which icon becomes which, what it could not match, and what to look at by hand.

## 2. Settle the ones it left

The tool only replaces an icon when the name maps with certainty. For each one it left:

- Search for the idea with `search_icons`, and look at where the icon is used: what does it mean there?
- If one of ours fits, pass it with `--map OldName=our-name`. You can repeat `--map`.
- Brand logos (GitHub, Google, X) are not in Piktly. Keep those imports, or use the brand's own SVG file.
- If nothing fits, leave it and tell the person which one and why. Do not settle for something vaguely similar.

## 3. Apply it

```bash
npx @piktly/mcp migrate --write --map OldName=our-name
```

Then install the new package with the command it prints. Remove the old library only once nothing imports it.

## 4. Check the result

1. Run the project's type check, tests and build.
2. Go through "Worth a look" in the output. Icons passed around as values need their size or style set where they are rendered.
3. Compare the main screens before and after. Our Line style is 1.5px; Lucide and Tabler draw at 2px. If the product now looks too light, use `variant="bold"` everywhere rather than on single icons.
4. Follow the `icon-style` skill to save the style, then `icon-check`.

## Report

How many icons moved in how many files, which were left and why, and whether the type check, tests and build passed.
