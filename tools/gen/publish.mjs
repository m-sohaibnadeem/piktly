// What npm needs in every package: the licence, where the source is, and public access.
import fs from 'node:fs';
import path from 'node:path';
import { HOME, MCP_NAME, REPO } from './util.mjs';

export const NPM = ['core', 'react', 'vue', 'svelte', 'web', 'mcp'];

export function genPublish(root) {
  for (const p of NPM) {
    const dir = path.join(root, 'packages', p);
    const file = path.join(dir, 'package.json');
    const { repository, homepage, bugs, publishConfig, ...pkg } = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.copyFileSync(path.join(root, 'LICENSE'), path.join(dir, 'LICENSE'));
    fs.writeFileSync(
      file,
      JSON.stringify(
        {
          ...pkg,
          keywords: pkg.keywords ?? ['icons', 'svg', 'svg-icons', 'icon-library', 'piktly', p],
          ...(p === 'mcp' ? { mcpName: MCP_NAME } : {}),
          homepage: HOME,
          repository: { type: 'git', url: `git+${REPO}.git`, directory: `packages/${p}` },
          bugs: `${REPO}/issues`,
          publishConfig: { access: 'public' },
        },
        null,
        2,
      ) + '\n',
    );
  }
}
