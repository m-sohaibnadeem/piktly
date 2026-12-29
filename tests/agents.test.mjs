// What an AI agent relies on: search, names, aliases, the MCP server and the agent docs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/core/meta.json'), 'utf8'));
const S = await import(path.join(ROOT, 'packages/core/search.js'));

test('search: the first hit is the icon a person means', () => {
  const cases = {
    gear: 'settings',
    cog: 'settings',
    delete: 'trash',
    'trash can': 'trash',
    close: 'x',
    'log out': 'log-out',
    'sign out': 'log-out',
    'dark mode': 'moon',
    'magnifying glass': 'search',
    'delete user': 'user-minus',
    'add user': 'user-plus',
    'notifications off': 'bell-off',
    warning: 'alert-triangle',
    loading: 'loader',
    'shoping cart': 'shopping-cart',
    'settings button': 'settings',
    'user menu': 'user',
    'hamburger menu': 'menu',
    'filter list': 'list-filter',
    sort: 'arrow-up-down',
    'copy to clipboard': 'copy',
    'share link': 'share',
    calendars: 'calendar',
    'arrow right': 'arrow-right',
    email: 'mail',
    photo: 'image',
    heart: 'heart',
    button: 'button',
    pdf: 'file-pdf',
    wishlist: 'heart',
    pajamas: 'pajamas',
    'question mark': 'help-circle',
    back: 'arrow-left',
    'back button': 'arrow-left',
    chart: 'chart-bar',
    website: 'globe',
    'next track': 'skip-forward',
    'org chart': 'hierarchy',
    'go back': 'arrow-left',
  };
  for (const [q, want] of Object.entries(cases))
    assert.equal(S.searchIcons(q, { limit: 1 })[0]?.name, want, `"${q}"`);
});

test('search: plain words that stand for an icon point at a real one', () => {
  const src = fs
    .readFileSync(path.join(ROOT, 'packages/core/src/search.js'), 'utf8')
    .match(/const MEANS = \{([\s\S]*?)\n\};/)[1];
  const pairs = [...src.matchAll(/(\w+): '([\w-]+)'/g)];
  assert.ok(pairs.length > 20);
  for (const [, w, n] of pairs) {
    assert.ok(
      meta.some((m) => m.name === n),
      n,
    );
    assert.equal(S.searchIcons(w, { limit: 1 })[0].name, n, w);
  }
});

test('search: base icons outrank their badged variants unless the badge is asked for', () => {
  const r = S.searchIcons('user', { limit: 5 }).map((x) => x.name);
  assert.equal(r[0], 'user');
  assert.ok(S.searchIcons('user', { includeVariants: false }).every((x) => !x.base));
  assert.ok(S.searchIcons('arrows', { category: 'Arrows' }).every((x) => x.categories.includes('Arrows')));
  assert.deepEqual(S.searchIcons(''), []);
});

test('resolve: names, aliases, component names and prefixes', () => {
  const cases = {
    settings: 'settings',
    SettingsIcon: 'settings',
    GearIcon: 'settings',
    'lucide:cog': 'settings',
    'cog-6-tooth': 'settings',
    'PiktlyIcons.settings': 'settings',
    'fa-trash-can': 'trash',
    trash_2: 'trash',
    XMarkIcon: 'x',
    ArrowRightIcon: 'arrow-right',
    UserPlusIcon: 'user-plus',
    'bell-outline': 'bell',
  };
  for (const [q, want] of Object.entries(cases)) assert.equal(S.resolveIcon(q), want, q);
  assert.equal(S.resolveIcon('definitely-not-an-icon'), null);
  // Every icon answers to its own name and to its component name, digits included (d20, grid-3x3).
  for (const { name } of meta) {
    assert.equal(S.resolveIcon(name), name);
    assert.equal(S.iconInfo(name)?.name, name);
    const component =
      name
        .split('-')
        .map((p) => p[0].toUpperCase() + p.slice(1))
        .join('') + 'Icon';
    assert.equal(S.resolveIcon(component), name, component);
  }
  assert.ok(S.suggestIcons('GearIcn').includes('settings'));
  assert.equal(S.suggestIcons('arrow-rigt')[0], 'arrow-right');
  assert.equal(S.suggestIcons('ChevrnDownIcon')[0], 'chevron-down');
});

test('aliases: never collide, always point at a real icon, and export from every framework', async () => {
  const names = new Set(meta.map((m) => m.name));
  const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/core/aliases.json'), 'utf8'));
  assert.ok(Object.keys(aliases).length > 400);
  for (const [a, t] of Object.entries(aliases)) {
    assert.ok(!names.has(a), a);
    assert.ok(names.has(t), `${a} → ${t}`);
  }
  const react = await import(path.join(ROOT, 'packages/react/index.js'));
  assert.equal(react.GearIcon, react.SettingsIcon);
  assert.equal(react.TrashCanIcon, react.TrashIcon);
  for (const pkg of ['vue', 'svelte']) {
    const idx = fs.readFileSync(path.join(ROOT, `packages/${pkg}/index.js`), 'utf8');
    assert.match(idx, /export \{ default as GearIcon \} from '\.\/icons\/SettingsIcon\./);
  }
  const dts = fs.readFileSync(path.join(ROOT, 'packages/react/index.d.ts'), 'utf8');
  assert.match(dts, /\* settings icon\. .*Also called gear, cog/);
  assert.match(dts, /!\[settings\]\(data:image\/svg\+xml;base64,/);
});

function mcp(messages) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'packages/mcp/cli.js'), '--stdio'], {
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    let out = '';
    const want = messages.filter((m) => m.id !== undefined).length;
    const done = () => {
      p.kill();
      resolve(
        out
          .trim()
          .split('\n')
          .map((l) => JSON.parse(l)),
      );
    };
    p.stdout.on('data', (d) => {
      out += d;
      if (out.trim().split('\n').length >= want) done();
    });
    p.on('error', reject);
    for (const m of messages) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
    setTimeout(() => {
      p.kill();
      reject(new Error('timeout: ' + out));
    }, 8000);
  });
}

test('mcp: initialize, list tools, call them, report errors', async () => {
  const r = await mcp([
    {
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
    },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    {
      id: 3,
      method: 'tools/call',
      params: { name: 'search_icons', arguments: { query: 'delete', limit: 3 } },
    },
    {
      id: 4,
      method: 'tools/call',
      params: { name: 'get_icon', arguments: { name: 'GearIcon', framework: 'svelte', svg: true } },
    },
    {
      id: 5,
      method: 'tools/call',
      params: { name: 'pick_icons', arguments: { needs: ['settings button', 'log out'], framework: 'vue' } },
    },
    { id: 6, method: 'tools/call', params: { name: 'get_icon', arguments: { name: 'gearz' } } },
    { id: 7, method: 'tools/call', params: { name: 'nope', arguments: {} } },
    { id: 8, method: 'resources/read', params: { uri: 'piktly://icons' } },
    { id: 9, method: 'bogus/method' },
  ]);
  const by = Object.fromEntries(r.map((m) => [m.id, m]));
  assert.equal(by[1].result.protocolVersion, '2025-06-18');
  assert.equal(by[1].result.serverInfo.name, 'piktly');
  assert.match(by[1].result.instructions, /Never guess/);
  assert.deepEqual(
    by[2].result.tools.map((t) => t.name),
    [
      'search_icons',
      'pick_icons',
      'get_icon',
      'list_categories',
      'setup_guide',
      'get_kit',
      'project_style',
      'check_project',
      'plan_migration',
    ],
  );
  for (const t of by[2].result.tools) {
    assert.equal(t.inputSchema.type, 'object');
    assert.equal(t.annotations.readOnlyHint, true);
  }
  assert.equal(by[3].result.structuredContent.results[0].name, 'trash');
  assert.equal(by[4].result.structuredContent.name, 'settings');
  assert.match(by[4].result.content[0].text, /import \{ SettingsIcon \} from '@piktly\/svelte';/);
  assert.match(by[4].result.structuredContent.svg, /^<svg /);
  assert.deepEqual(
    by[5].result.structuredContent.picks.map((p) => p.icon),
    ['settings', 'log-out'],
  );
  assert.match(by[5].result.content[0].text, /<SettingsIcon :size="20" \/>/);
  assert.equal(by[6].result.isError, true);
  assert.ok(by[6].result.structuredContent.suggestions.includes('settings'));
  assert.equal(by[7].error.code, -32602);
  assert.equal(by[8].result.contents[0].text.split('\n').length, meta.length);
  assert.equal(by[9].error.code, -32601);
});

test('agent docs list every icon and stay in step with the build', () => {
  const full = fs.readFileSync(path.join(ROOT, 'llms-full.txt'), 'utf8');
  for (const m of meta) assert.ok(full.includes(`\n${m.name} | `), m.name);
  for (const f of [
    'llms.txt',
    'AGENTS.md',
    'packages/mcp/skills/piktly/SKILL.md',
    'packages/mcp/README.md',
    'packages/react/README.md',
  ])
    assert.match(fs.readFileSync(path.join(ROOT, f), 'utf8'), new RegExp(`${meta.length} icons`), f);
  const server = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/mcp/server.json'), 'utf8'));
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/mcp/package.json'), 'utf8'));
  assert.equal(server.name, pkg.mcpName);
  assert.ok(server.description.length <= 100);
});
