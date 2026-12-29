// Build every package from icons/src.
//   node tools/build.mjs            all targets
//   node tools/build.mjs --only=web,react  some targets
import fs from 'node:fs';
import path from 'node:path';
import { loadIcons, ROOT } from './lib/load.mjs';
import { compileAll } from './lib/compile.mjs';
import { genCore } from './gen/core.mjs';
import { genReact, genVue, genSvelte } from './gen/frameworks.mjs';
import { genWeb } from './gen/web.mjs';
import { genFlutter, genSwift } from './gen/native.mjs';
import { STYLES } from './gen/util.mjs';
import { genAgents } from './gen/agents.mjs';
import { genPublish } from './gen/publish.mjs';

const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',');
const t0 = Date.now();
const icons = await loadIcons();
const compiled = await compileAll(icons);

// Stable codepoints: existing icons keep theirs, new icons are appended.
const cpFile = path.join(ROOT, 'icons/codepoints.json');
const codepoints = fs.existsSync(cpFile) ? JSON.parse(fs.readFileSync(cpFile, 'utf8')) : {};
let next = Math.max(0xe000 - 1, ...Object.values(codepoints)) + 1;
for (const ic of icons) if (!codepoints[ic.name]) codepoints[ic.name] = next++;
fs.writeFileSync(cpFile, JSON.stringify(codepoints, null, 1) + '\n');

const steps = [
  ['core', () => genCore(ROOT, icons, compiled)],
  ['react', () => genReact(ROOT, icons, compiled)],
  ['vue', () => genVue(ROOT, icons, compiled)],
  ['svelte', () => genSvelte(ROOT, icons, compiled)],
  ['web', () => genWeb(ROOT, icons, compiled, codepoints)],
  ['flutter', () => genFlutter(ROOT, icons, codepoints)],
  ['swift', () => genSwift(ROOT, icons, compiled)],
  ['agents', () => genAgents(ROOT, icons)],
];
for (const [name, fn] of steps) {
  if (only && !only.includes(name)) continue;
  const t = Date.now();
  await fn();
  console.log(`  ✓ ${name.padEnd(8)} ${Date.now() - t}ms`);
}
genPublish(ROOT);
console.log(`built ${icons.length} icons × ${STYLES.length} styles in ${Date.now() - t0}ms`);
