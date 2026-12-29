# Contributing

Thank you for helping. Small fixes are welcome as a pull request straight away. For a new icon, component or template, open an issue first, so that nobody works for nothing.

## Set up

You need Node 22 or newer, and pnpm.

```bash
pnpm install
```

```bash
pnpm build
```

The first build takes about a minute. Then start the website, with every icon and component on it:

```bash
pnpm dev
```

## Where things are

| Folder | What is in it |
|---|---|
| `icons` | The drawings, their categories and their other names |
| `motion/src` | Components, sections, backgrounds and templates, one folder each, and the `foundation` they share |
| `motion/demos` | One live example of each part, used by the website and the playground |
| `motion/registry` | What each part is called, and the build that turns it into something shadcn can install |
| `packages` | What goes to npm, pub.dev and Swift. Generated, except `packages/mcp` |
| `apps/site` | The website |
| `apps/docs` | The documentation |
| `tools` | The icon build and the linter |
| `tests` | Tests for all of it |

Do not edit generated files by hand: change the source and build again. `pnpm build` writes the packages, and `pnpm registry` writes `apps/site/public/r`, `apps/site/src/content` and `apps/docs`.

## Add an icon

1. Draw it on the 24px grid in the file of its category in `icons/src`. [docs/DESIGN.md](docs/DESIGN.md) explains the grid and the roles of each line.
2. Give it at least two tags. Other names for it go into `icons/aliases.mjs`.
3. Run `pnpm build` and `pnpm lint`.

Draw from scratch. We cannot accept artwork that is taken or traced from another icon set.

## Add a motion component

1. Make a folder in `motion/src/components`, `sections`, `backgrounds` or `templates`, with a `.tsx` and a `.css` file of the same name.
2. Describe it in `motion/registry/items`, and put it in its group in `motion/registry/levels.mjs`.
3. Add a demo in `motion/demos`, and list it in `apps/site/src/stage-demos.ts`.
4. Run `pnpm registry`.

[docs/MOTION.md](docs/MOTION.md) has the rules every part follows. The code goes into other people's projects, so the build refuses anything unsafe in it, and it should read well.

## Before you open a pull request

```bash
pnpm lint
```

```bash
pnpm types
```

```bash
pnpm test
```

`pnpm format` fixes the formatting. Keep comments to one or two lines that say why, not what.

By contributing you agree that your work is released under the [MIT licence](LICENSE).
