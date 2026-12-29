# Motion components

134 components, 77 sections, 21 backgrounds and 15 page templates for React 19. They are installed with the shadcn command, as source code that belongs to the project they go into.

## The rules

1. **Everything starts from one point.** What opens grows out of the thing that was pressed, and goes back into it. Nothing pops up.
2. **One surface.** A button becomes the dialog, a row becomes the page. The surface changes, it is not replaced.
3. **One pen.** Lines are drawn with the same pen everywhere, and one warm point shows where something happens.
4. **Three springs.** `snap`, `glide` and `settle` in `foundation/springs.ts`. Do not write a stiffness by hand.
5. **Movement is never false.** A progress bar moves when there is progress. Nothing pretends to work.

## Every part

- works with the keyboard and with a screen reader
- stands still for people who ask for less movement
- works in light and dark, and follows the page's `color-scheme`
- takes its colours from variables that start with `--pk-`, and its pace from `--pk-pace` and `--pk-bounce`
- renders on the server
- stops drawing when nobody can see it

## The code

- `foundation` is what the parts share. A part imports from it and from other parts, and from nothing else but React and `motion`.
- No `eval`, no raw HTML from outside, no network requests, no storage. `motion/registry/checks` refuses the build otherwise.
- Class names begin with `pkm-`.

## The registry

`pnpm registry` checks every part and writes it to `apps/site/public/r`, where shadcn finds it. The folders in `motion/src` are flattened on the way: `motion/src/sections/closing` is installed as `components/piktly/closing`.
