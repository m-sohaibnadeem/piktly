// The agent pack: style file, kits, checks, migration and install, run on small throwaway projects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(ROOT, 'packages/mcp/cli.js');
const load = (f) => import(path.join(ROOT, 'packages/mcp', f));
const L = await load('lib.js');
const { checkProject } = await load('check.js');
const { migrateSource, migrateProject } = await load('migrate.js');
const { install, skillNames } = await load('install.js');
const { call } = await load('server.js');

function project(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-'));
  for (const [f, text] of Object.entries({ 'package.json': '{"dependencies":{"react":"19"}}', ...files })) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  return dir;
}
const cli = (cwd, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });

test('kits: every icon exists under its own name, once per use, and common screens are found', () => {
  for (const [id, k] of Object.entries(L.KITS)) {
    for (const i of k.icons) assert.equal(L.resolveIcon(i.icon), i.icon, `${id}: ${i.use} → ${i.icon}`);
    assert.equal(new Set(k.icons.map((i) => i.use)).size, k.icons.length, `${id}: repeated use`);
  }
  for (const [q, id] of Object.entries({
    'settings page': 'settings',
    checkout: 'checkout',
    'login screen': 'auth',
    'admin dashboard': 'dashboard',
    table: 'data-table',
    'tab bar': 'mobile',
  }))
    assert.equal(L.findKit(q), id, q);
  assert.equal(L.findKit('blah'), null);
});

test('style file: sets defaults and the project vocabulary, and reports mistakes without failing', () => {
  const dir = project({
    'piktly.json': '{"style":"bold","sizes":[18],"icons":{"workspace":"building","oops":"gearz"}}',
    'src/a.txt': '',
  });
  const s = L.loadStyle(path.join(dir, 'src'));
  assert.equal(s.style.style, 'bold');
  assert.equal(s.style.active, 'solid');
  assert.equal(s.problems.length, 1);
  assert.match(s.problems[0], /gearz.*settings/);
  const r = L.pick(['workspace'], { style: s.style });
  assert.equal(r.picks[0].icon, 'building');
  assert.match(JSON.stringify(r.code), /variant=.*bold.*size=\{18\}/);
  for (const bad of ['{nope', '[]', '"x"', 'null']) {
    fs.writeFileSync(path.join(dir, 'piktly.json'), bad);
    const b = L.loadStyle(dir);
    assert.ok(b.problems.length, bad);
    assert.ok(L.pick(['bell'], { style: b.style }).code, bad);
  }
});

test('init: writes the file once and keeps it unless forced', () => {
  const dir = project({});
  const file = path.join(dir, 'piktly.json');
  assert.equal(cli(dir, 'init', '--style', 'sharp').status, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), {
    framework: 'react',
    style: 'sharp',
    active: 'sharp-solid',
    accent: 'sharp-solid',
    sizes: [16, 20, 24],
    icons: {},
  });
  cli(dir, 'init', '--style', 'bold');
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).style, 'sharp');
  cli(dir, 'init', '--style', 'bold', '--force');
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).style, 'bold');
  assert.equal(cli(dir, 'init', '--style', 'fancy').status, 1);
});

const found = (dir) => checkProject(dir).findings.map((f) => `${f.check}:${f.line}`);
test('check: finds what is wrong and stays quiet about what is not', () => {
  const dir = project({
    'public/logo.png': 'x',
    'src/bad.jsx': `import { TrashIcon, FooBarIcon } from '@piktly/react';
const nav = [{ icon: '🏠' }];
export const A = () => <main>
<button>🗑️</button>
<button onClick={() => a > b}>×</button>
<button><TrashIcon size={20} /></button>
<img src="/missing.png" />
<img src="https://via.placeholder.com/300" />
<h2>🚀 Launch faster</h2>
</main>;`,
  });
  assert.deepEqual(found(dir).sort(), [
    'broken-image:7',
    'broken-image:8',
    'emoji-icon:2',
    'emoji-icon:4',
    'emoji-icon:5',
    'emoji-icon:9',
    'unknown-icon:1',
    'unlabelled-button:6',
  ]);
  assert.equal(cli(dir, 'check').status, 1);
  const good = project({
    'public/logo.png': 'x',
    'node_modules/x/bad.jsx': "const a = { icon: '🏠' }",
    'dist/bad.js': "const a = { icon: '🏠' }",
    'src/good.tsx': `import { TrashIcon, GearIcon as Cog } from '@piktly/react';
// <button>🗑️</button>
const [s] = useState<string>('5 × 3'); const reactions = ['😀', '🎉'];
export const A = () => <main>
<p>We did it 🎉 thank you, that's 5 × 3!</p>
<button aria-label="Delete"><TrashIcon /></button><button {...p}><TrashIcon /></button>
<button><TrashIcon /> Delete</button><button><Cog /><span>{label}</span></button>
<img src="/logo.png" /><img src={hero} /><img src="https://cdn.example.com/a.png" />
</main>;`,
  });
  assert.deepEqual(found(good), []);
  assert.equal(cli(good, 'check').status, 0);
});

test('check: Flutter and Swift names are checked too', () => {
  const dir = project({
    'a.dart': 'Icon(PiktlyIcons.bell); Icon(PiktlyIconsSolid.notAnIcon);',
    'b.swift': 'Image(piktly: .bell)\nImage(piktly: .notAnIcon)',
  });
  assert.deepEqual(found(dir).sort(), ['unknown-icon:1', 'unknown-icon:2']);
});
test('check: one other library is fine, a mix is not, and the project style is held', () => {
  assert.deepEqual(
    found(project({ 'a.jsx': `import { Trash } from 'lucide-react'; export const A = () => <Trash />;` })),
    [],
  );
  assert.deepEqual(
    found(
      project({
        'a.jsx': `import { Trash } from 'lucide-react';\nimport { BellIcon } from '@piktly/react';`,
      }),
    ),
    ['second-library:1'],
  );
  assert.deepEqual(
    found(
      project({
        'piktly.json': '{"style":"line"}',
        'a.jsx': `import { BellIcon } from '@piktly/react';\nexport const A = () => <><BellIcon />\n<BellIcon variant="bulk" />\n<BellIcon size={19} />\n<BellIcon variant="solid" size={20} /></>;`,
      }),
    ),
    ['style-drift:3', 'style-drift:4'],
  );
});

test('migrate: keeps sizes, weights and behaviour, and leaves what it cannot match', () => {
  const m = (s, f = 'a.tsx') => migrateSource(s, f).code;
  assert.equal(
    m(`import { Trash2 } from 'lucide-react';\nexport const A = () => <Trash2 size={16} strokeWidth={2} />;`),
    `import { TrashIcon } from '@piktly/react';\nexport const A = () => <TrashIcon size={16} weight={2} />;`,
  );
  assert.match(
    m(
      `import { Trash2 } from 'lucide-react';\nexport const A = (p) => <><Trash2 {...p} /><Trash2 className="h-4 w-4" /></>;`,
    ),
    /<TrashIcon size=\{24\} \{\.\.\.p\} \/><TrashIcon className="h-4 w-4" \/>/,
  );
  assert.match(
    m(
      `import { BellIcon } from '@heroicons/react/24/solid';\nexport const A = () => <BellIcon className="w-5" />;`,
    ),
    /<BellIcon variant="solid" className="w-5" \/>/,
  );
  assert.match(
    m(
      `import { Heart } from '@phosphor-icons/react';\nexport const A = ({ on }) => <Heart weight={on ? 'fill' : 'regular'} />;`,
    ),
    /<HeartIcon variant=\{on \? 'solid' : 'line'\} \/>/,
  );
  assert.match(
    m(
      `import { faTrash } from '@fortawesome/free-solid-svg-icons';\nimport { FontAwesomeIcon } from '@fortawesome/react-fontawesome';\nexport const A = () => <FontAwesomeIcon icon={faTrash} size="lg" />;`,
    ),
    /^import \{ TrashIcon \} from '@piktly\/react';\nexport const A = \(\) => <TrashIcon variant="solid" size="1.25em" \/>;$/,
  );
  // Same words, different meaning
  assert.match(
    m(`import { Delete, List } from 'lucide-react';\nexport const A = () => <><Delete /><List /></>;`),
    /<BackspaceIcon .*<ListIcon /,
  );
  // A name the file already uses is not taken over
  const clash = m(
    `import { User } from 'lucide-react';\nexport function UserIcon() { return <User size={16} />; }`,
  );
  assert.match(clash, /import \{ UserIcon as User \}/);
  assert.match(clash, /return <User size/);
  // Filled by hand
  const fills = m(
    `import { Heart } from 'lucide-react';\nexport const A = ({ on }) => <><Heart size={16} fill="currentColor" /><Heart className="size-4 fill-red-500" /><Heart size={16} fill={on ? 'currentColor' : 'none'} /><Heart size={16} fill="none" /></>;`,
  );
  assert.match(
    fills,
    /<HeartIcon variant="solid" size=\{16\} \/><HeartIcon variant="solid" className="size-4 fill-red-500" \/><HeartIcon size=\{16\} variant=\{on \? 'solid' : 'line'\} \/><HeartIcon size=\{16\} fill="none" \/>/,
  );
  // Two old icons become one of ours, and one is used where it cannot be renamed
  const two = m(
    `import { Trash, Trash2 } from 'lucide-react';\nexport const A = () => <Trash size={16} />;\nexport const all = [Trash2];`,
  );
  assert.match(two, /import \{ TrashIcon, TrashIcon as Trash2 \}/);
  assert.match(two, /<TrashIcon size=\{16\} \/>/);
  assert.match(two, /\[Trash2\]/);
  // Vue
  assert.match(
    m(
      `<script setup>\nimport { Trash2 } from 'lucide-vue-next'\n</script>\n<template><trash-2 :size="16" /><Trash2 /></template>`,
      'a.vue',
    ),
    /@piktly\/vue'\n<\/script>\n<template><TrashIcon :size="16" \/><TrashIcon :size="24" \/><\/template>/,
  );
  // Unknown icons and strangers stay
  const left = migrateSource(
    `import { FaGithub, FaTrash } from 'react-icons/fa';\nexport const A = () => <><FaGithub /><FaTrash /></>;`,
  );
  assert.match(left.code, /import \{ FaGithub \} from 'react-icons\/fa'/);
  assert.match(left.code, /<FaGithub \/>/);
  assert.deepEqual(
    left.unresolved.map((u) => u.name),
    ['FaGithub'],
  );
  const other = `import { Trash2 } from './my-icons';\nexport const A = () => <Trash2 />;`;
  assert.equal(m(other), other);
});

test('migrate: a plan changes nothing, --write applies it, and a second run has nothing to do', () => {
  const src = `import { Trash2, Home } from 'lucide-react';\nexport const A = () => <><Trash2 /><Home /></>;`;
  const dir = project({
      'package.json': '{"dependencies":{"react":"19","lucide-react":"1"}}',
      'src/a.tsx': src,
    }),
    file = path.join(dir, 'src/a.tsx');
  const plan = migrateProject(dir);
  assert.equal(plan.icons.length, 2);
  assert.equal(fs.readFileSync(file, 'utf8'), src);
  assert.deepEqual(plan.commands, ['npm i @piktly/react', 'npm rm lucide-react']);
  call('plan_migration', { path: dir });
  assert.equal(fs.readFileSync(file, 'utf8'), src);
  assert.equal(cli(dir, 'migrate', '--write', '--map', 'Home=building').status, 0);
  assert.match(fs.readFileSync(file, 'utf8'), /<BuildingIcon /);
  assert.equal(migrateProject(dir).files.length, 0);
  assert.equal(cli(dir, 'migrate', '--map', 'Home=gearz').status, 1);
});

test('install: merges into what is there, twice is the same as once, and nothing is overwritten', () => {
  const dir = project({
    '.cursor/mcp.json': '{ "mcpServers": { "mine": { "command": "x" } } }',
    '.codex/config.toml': 'model = "a"\n',
    '.vscode/mcp.json': '{ // mine\n}',
    '.agents/skills/icon-check/SKILL.md': 'my own',
  });
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const r = install(dir);
  assert.deepEqual(
    r.agents.map((a) => a.agent),
    ['cursor', 'codex'],
  );
  assert.deepEqual(
    r.failed.map((a) => a.agent),
    ['vscode'],
  );
  assert.deepEqual(Object.keys(JSON.parse(read('.cursor/mcp.json')).mcpServers), ['mine', 'piktly']);
  assert.match(read('.codex/config.toml'), /^model = "a"\n\n\[mcp_servers\.piktly\]/);
  assert.equal(read('.vscode/mcp.json'), '{ // mine\n}');
  assert.equal(read('.agents/skills/icon-check/SKILL.md'), 'my own');
  assert.deepEqual(r.skills, [{ dir: '.agents/skills', kept: ['icon-check'] }]);
  const before = read('.codex/config.toml') + read('.cursor/mcp.json');
  install(dir);
  assert.equal(read('.codex/config.toml') + read('.cursor/mcp.json'), before);
  const all = project({});
  install(all);
  for (const s of skillNames())
    for (const d of ['.claude/skills', '.agents/skills'])
      assert.match(
        fs.readFileSync(path.join(all, d, s, 'SKILL.md'), 'utf8'),
        new RegExp(`^---\nname: ${s}\ndescription: .{40,1024}\n---\n`),
      );
});

test('server: project tools take a path, remember it and say what is wrong', () => {
  const dir = project({
    'piktly.json': '{"style":"bold","icons":{"workspace":"building"}}',
    'a.jsx': "const a = { icon: '🏠' }",
  });
  assert.equal(call('project_style', { path: dir }).structuredContent.style, 'bold');
  assert.equal(call('pick_icons', { needs: ['workspace'] }).structuredContent.picks[0].icon, 'building');
  assert.equal(call('check_project', {}).structuredContent.counts.medium, 1);
  assert.equal(call('get_kit', { screen: 'checkout page' }).structuredContent.id, 'checkout');
  assert.equal(call('get_kit', { screen: 'blah' }).isError, true);
  assert.equal(call('check_project', { path: '/no/such/folder' }).isError, true);
});
