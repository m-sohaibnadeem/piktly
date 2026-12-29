# Design language: Soft Precision

## Grid

- **Canvas:** 24 × 24, with a 2px safe zone, so artwork stays inside 2–22. The linter fails if anything goes outside 1–23.
- **Keylines:** a square of 3.5–20.5 (17px) with a 2px radius, and a circle of r = 9.5. Tall and wide rectangles balance against these so every shape looks the same size.
- **Key shapes:** every hand-drawn icon must be at least 12px across, and its painted box must sit within 1.5px of the canvas centre. The linter warns otherwise. Use `nudge: [dx, dy]` to centre an icon, or `optical: true` where off-centre is right (a play triangle, a speaker with waves).
- **Sub-grid:** coordinates snap to 0.25. The linter warns about anything off it.

## Strokes and corners

- Four weights from one drawing: Thin 0.75px, Light 1px, Line 1.5px (also Duotone, Two-tone and Sharp), Bold 2px. Round caps and joins, except in the Sharp styles.
- Outer corners have a radius of 2–2.5px; inner corners, 1px.
- **Soft corners:** any sharp corner left in a drawing is rounded at build time, on the path itself, so the inside of the stroke is as soft as the outside (a round join only softens the outside). Short segments get smaller fillets, so little stars keep their points, and a corner that another stroke lands on stays exact. Set `sharp: true` on an icon that needs hard corners (`pixel-heart`).
- Where a stroke crosses another (the slash in `eye-off`, `bell-off`, `mic-off`), it leaves a **1.5px gap** on each side, at every weight.
- **Seams:** where two bodies touch in Solid, a 1.25px seam is carved between them, so a teapot's lid still reads as a lid.

## Styles

| Style | Rule |
|---|---|
| Thin | Line at 0.75px (½ × the chosen weight). |
| Light | Line at 1px (⅔ × the chosen weight). |
| Line | Strokes only, 1.5px. |
| Bold | Line at 2px (4/3 × the chosen weight). |
| Sharp | Line with every small rounded corner squared, mitred joins, flat ends and square dots. Corners rounder than 2.7px (a circle, a pair of shoulders) are part of the shape and stay. Very pointed tips are pulled in so the mitre ends where the round tip did, and a crescent keeps its soft horns. |
| Two-tone | Line in two strengths. The quiet part (40%) is the drawing's accents, else its details, else its largest body. It never takes more than about 60% of the drawing. |
| Duotone | Bodies and tints take the secondary colour at 40%. Accents (flames, sound waves) take the full secondary colour. |
| Solid | Bodies are filled, and inner details are **cut out** (real knockouts, not drawn on top). |
| Sharp Solid | Solid, made from the Sharp drawing. |
| Bulk | Solid in two strengths. The main body sits back at 40%; details, smaller bodies and badges are full strength. A single shape with no details is split down the middle, right half full. |

None of this is drawn twice: `tools/lib/sharp.mjs` derives the Sharp paths, and `quietElements` and `bulkLayers` in `tools/lib/geom.mjs` choose the layers from the same roles.

Solid and the outline fonts are made with Skia PathKit: strokes are expanded and combined with boolean operations, then contour winding is normalised so the shapes fill correctly under the nonzero rule. The work happens at 16 times the size, and runs of small curves that lie on one circle are written as a single arc, so circles are exactly round and the files stay small.

SwiftUI ships the six core styles (Thin, Light, Line, Bold, Solid, Duotone), because an asset catalog is included whole in every app.

## Authoring roles

Each element in a source drawing has a class that says what it is:

| Class | Role | Effect |
|---|---|---|
| `s` | body | Filled in Solid; tinted in Duotone |
| `t` | tint | Tinted in Duotone only |
| `f` | dot | Always filled |
| `w` | wash | Tinted in Duotone, never stroked. `s w` is a body with no outline, also filled in Solid |
| `x` | cutter | Carves a 1.5px gap on each side of its line out of whatever it crosses |
| `a` | accent | Secondary colour in Duotone |
| `g` | ghost | 30% opacity; secondary in Duotone; left out of outlines |
| `k` | knockout | A badge: clears its own area plus a 1.5px gap, then draws itself on top |
| `o` | overlay | Drawn above knockouts (a badge's `+` or `✓`); cut out of a Solid badge |

`data-part="lid"` names a part, and `anim: 'lift@lid'` animates only that part. An icon needs at least two tags.

A body (`s`) has to be a closed shape. The linter fails if a tint would spill more than 0.8px past the drawn edge.

## Modifiers

`icons/src/90-modifiers.mjs` builds icons from others, so families stay consistent:

- **Badges:** `{base}-circle-{plus|minus|check|x|alert|clock|help|pause|arrow-up|arrow-down|arrow-right}`. A 9px badge sits in the bottom-right corner; small details under it are dropped.
- **Corners:** `{base}-{search|lock|cog|heart|star|sparkles|code|bolt|shield|user|edit|dollar|key|pin|link|sync}`. A small symbol in the bottom-right corner (sparkles go top-right), with the base cleared behind it.
- **Slashes:** `{base}-off`. A cutter slash from top-left to bottom-right.
- **Frames:** `{glyph}-circle` and `{glyph}-square` (`arrow-up-circle`, `heart-square`, `lock-circle`). A framed glyph is redrawn at half size with the same pen, not scaled down, so its strokes match the frame.

A modifier is skipped when the icon already has its own drawing under that name. The other common spellings (`circle-heart`, `wifi-slash`) become aliases.

A generated icon records its `base` and inherits the base's categories.

## Categories

Each icon has one primary category (its source file, or a `category` on the icon), which sets its place in the "All" view. `icons/taxonomy.mjs` adds secondary categories, so an icon can be found from several directions. `meta.json` lists them all in `categories`, primary first.

## Motion

Twenty-five CSS presets (wiggle, beat, lift, draw, spin and more). Each icon has a default animation that fits what it shows: bells wiggle, hearts beat, trash lids lift. All motion turns off under `prefers-reduced-motion`.

## The site

The site (`apps/site`) is made of our own motion parts and nothing else: paper, ink, one pen, one warm point, and Hanken Grotesk. It keeps [the five rules](MOTION.md) of the parts themselves. Everything starts from one point and goes back to it, so nothing pops up: an icon you press grows out of its own tile, the card you press becomes the top of the next page, and dark mode comes out of its button.

Every page is plain HTML before any script runs. `pnpm build` in `apps/site` builds the scripts, then `scripts/prerender.mjs` writes the home page, a page for every motion part, every icon and every category, plus a sitemap and `robots.txt`. What moves on a page is an island (`src/islands`, and `src/samples` for one live sample of each component), which `src/client.ts` wakes when it comes near. Sections, backgrounds and whole pages are shown in a frame at `/stage/<name>`, which draws the demos in `motion/demos`.

- `pnpm content` reads the props and the parts from `motion` into `src/content`. Run it when a part changes.
- `pnpm shots <address>` takes the pictures in `public/shots`, light and dark, and the picture for sharing.
- Templates are in `src/pages`, category titles and descriptions in `src/pages/text.ts`. A new category needs an entry there, and a new component needs a sample.
- The address in canonical links and the sitemap follows the production domain on Vercel. Elsewhere, set `SITE_URL`. When the packages are on npm, set `PUBLISHED` in `src/data.ts` to true. When the documentation stands at `/docs`, set `DOCS` in `src/links.ts`.

## Logo

A bird that is also the letter P: head, wing and beak, built from two circles and a wedge. Files are in `docs/logo`.

- `logo-light.svg` and `logo-dark.svg`: the mark with the name, for light and dark backgrounds.
- `mark.svg` and `mark-dark.svg`: the bird alone. `mark-mono.svg` is one colour, for print and stamps.
- `icon.svg`: the app icon. `avatar.png`: the same on a full square, for GitHub and npm, which round the corners themselves.

Colours are green `#16a34a`, wing `#86dfa8` and beak `#ffb224`; on dark, `#4ade80`, `#1f8f4d` and `#ffc34d`. Leave clear space of half the head around it, and use the app icon below 24px.
