# Releasing

Six packages go to npm together: `@piktly/core`, `react`, `vue`, `svelte`, `web` and `mcp`. A version number can be used only once, so a mistake needs a new version.

## A new version

1. Change `VERSION` in `tools/gen/util.mjs` and the version in `packages/mcp/package.json`, and write what is new in `CHANGELOG.md`.
2. Run `pnpm build`, `pnpm registry`, `pnpm lint`, `pnpm types` and `pnpm test`, and commit.
3. Tag the commit with the version. The Swift package needs the tag.

```bash
git tag 1.0.1 && git push origin main --tags
```

4. Try the release, then do it. You need to be a member of the `piktly` organization on npm.

```bash
pnpm run release --dry-run
```

```bash
pnpm run release
```

Always use `pnpm`, not `npm publish`: pnpm swaps the workspace links between the packages for real version numbers. If it stops halfway, run it again: packages that are already up are skipped.

After the first release, set `PUBLISHED` to true in `apps/site/src/data.ts` and remove the note in `README.md`.

## The website

Vercel builds `apps/site` on every push to `main`. Set the project's root directory to `apps/site`; the rest is in `vercel.json`. Elsewhere, run `pnpm build` and `pnpm --filter @piktly/site build` with `SITE_URL` set, and serve `apps/site/dist`.
