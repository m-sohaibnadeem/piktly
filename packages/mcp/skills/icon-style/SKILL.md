---
name: icon-style
description: Choose one icon style for a project and save it in piktly.json so every screen and every agent matches. Use before adding the first icon to a project, when starting a new app or redesign, when icons look mixed or inconsistent, or when someone asks which icon style suits their product.
---

# Icon style

Mixed icons are the quickest way for a product to look unfinished. Decide once, write it down, follow it.

## 1. See what is there

Call `project_style` (or run `npx @piktly/mcp init`, which also saves a default). If the project already has a `piktly.json`, follow it and stop here. Do not change it unless the person asks for a different look.

## 2. Choose from what the product looks like

Look at the project's corners, type weight and density, then pick one resting style:

| The interface | Resting | Selected | Large accents |
|---|---|---|---|
| Most products: rounded corners, regular text | `line` | `solid` | `duotone` |
| Light, airy, large type, editorial or premium | `light` | `solid` | `duotone` |
| Very large display icons only (48px and up) | `thin` | `solid` | `duotone` |
| Heavy type, strong contrast, playful or for children | `bold` | `solid` | `bulk` |
| Square corners, technical, dense | `sharp` | `sharp-solid` | `sharp-solid` |
| Colourful, friendly, few icons per screen | `duotone` | `bulk` | `duotone` |
| Small icons on busy backgrounds, native mobile tab bars | `solid` | `solid` | `bulk` |

If two fit, take `line`. Do not use `thin` below 32px: it fades. Tell the person your choice in one sentence and why; they can overrule it.

## 3. Choose two or three sizes

16 for dense tables and small buttons, 20 for buttons, inputs and menus, 24 for toolbars and tab bars. Use the sizes the layout already has. Large accents (empty states, feature grids) can be 32 to 64 and do not need listing.

## 4. Save it

Write `piktly.json` at the project root:

```json
{
  "framework": "react",
  "style": "line",
  "active": "solid",
  "accent": "duotone",
  "sizes": [16, 20, 24],
  "icons": {
    "delete": "trash",
    "workspace": "building"
  }
}
```

`icons` is the project's own vocabulary: one icon per idea. Add to it whenever a choice was not obvious, or when the person picks a favourite. `pick_icons` and `get_kit` use these names first, so the same idea always gets the same icon.

Commit the file.

## Rules that keep it consistent

- One resting style per product. Selected state is the same icon in the `active` style, never a different icon. On the web, write it once: `<HeartIcon activeVariant="solid" />` changes by itself while its control is pressed, selected, checked or current.
- One icon per idea across the whole product. Do not use `trash` on one screen and `x` on another for delete.
- Colour comes from the text colour around the icon. Do not colour icons one by one unless colour carries meaning, as in success or error.
