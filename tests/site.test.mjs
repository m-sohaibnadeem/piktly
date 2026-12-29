import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SITE = path.join(ROOT, 'apps/site');
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/core/meta.json'), 'utf8'));
const PARTS = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/names.json'), 'utf8'));
const ORIGIN = 'https://icons.example';
let out;
const read = (f) => fs.readFileSync(path.join(out, f), 'utf8');

before(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'piktly-site-'));
  const run = (...a) =>
    execFileSync(process.execPath, a, {
      cwd: SITE,
      stdio: 'pipe',
      env: { ...process.env, SITE_URL: ORIGIN },
    });
  run('node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir');
  run('scripts/prerender.mjs', out);
});
after(() => fs.rmSync(out, { recursive: true, force: true }));

/** Finds the file a clean address is served from, as Vercel does. */
const served = (p) =>
  [p, p + '.html', path.join(p, 'index.html')].some((f) => {
    const s = fs.statSync(path.join(out, f), { throwIfNoEntry: false });
    return s?.isFile();
  });

test('site: every page is complete without JavaScript, and every link leads somewhere', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.equal(
    urls.length,
    META.length + new Set(META.flatMap((m) => m.categories)).size + PARTS.length + 10,
    'icons, categories, parts, and ten more',
  );
  const titles = new Set();
  const links = new Set();
  for (const u of urls) {
    const p = u.slice(ORIGIN.length);
    assert.ok(served(p), p);
    const html = read(
      [p + '.html', path.join(p, 'index.html')].find((f) => fs.existsSync(path.join(out, f))),
    );
    const title = /<title>([^<]+)<\/title>/.exec(html)[1];
    const about = /<meta name="description" content="([^"]+)"/.exec(html)[1];
    assert.ok(!titles.has(title), `two pages are called "${title}"`);
    titles.add(title);
    assert.ok(about.length <= 260, `${p}: ${about.length}`);
    assert.ok(html.includes(`<link rel="canonical" href="${u}"`), p);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, `${p}: one h1`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1]);
    assert.doesNotMatch(
      html.replace(/<script[\s\S]*?<\/script>|<code[\s\S]*?<\/code>|data-props="[^"]*"/g, ''),
      /undefined|\[object Object\]|NaN/,
      p,
    );
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${p}: ids are unique`);
    for (const m of html.matchAll(/ (?:href|src)="(\/[^"#?]*)/g)) links.add(m[1]);
  }
  for (const l of links) assert.ok(served(l), `broken link: ${l}`);
});

test('site: an icon page has its drawing, its other names and its code', () => {
  const html = read('icons/trash.html');
  for (const s of [
    '<h1>Trash icon',
    'trash can',
    'TrashIcon',
    'PiktlyIcons.trash',
    '/icons/trash.svg',
    'piktly:.trash'.replace(':', ': '),
  ])
    assert.ok(html.includes(s), s);
  assert.equal(html.match(/data-style="/g).length, 10);
  assert.match(read('icons/trash.svg'), /^<svg [^>]*width="512"/);
  assert.match(read('404.html'), /noindex/);
  assert.equal(JSON.parse(read('aliases.json'))['trash-can'], 'trash');
  assert.match(read('robots.txt'), new RegExp(`Sitemap: ${ORIGIN}/sitemap.xml`));
});

test('site: every motion part has a page with its command, its props and something to touch', () => {
  for (const p of PARTS) {
    if (p.level === 'page') continue;
    const html = read(`${p.level}s/${p.name}.html`);
    assert.ok(html.includes(`${ORIGIN}/r/${p.name}.json`), `${p.name}: command`);
    assert.ok(
      html.includes(
        p.level === 'component' ? `data-island="samples/${p.name}"` : `data-island="islands/frame"`,
      ),
      `${p.name}: sample`,
    );
    if (p.level !== 'component')
      assert.match(read(`stage/${p.name}.html`), new RegExp(`data-part="${p.name}"`));
  }
  assert.equal(
    read('components.html').match(/data-island="samples\//g).length,
    PARTS.filter((p) => p.level === 'component').length,
  );
  for (const p of PARTS)
    if (p.level === 'section')
      for (const t of ['light', 'dark']) assert.ok(served(`/shots/${p.name}-${t}.webp`), p.name);
});

test('site: agents can read all of it as plain text', () => {
  const links = new Set();
  const text = (f) => {
    const t = read(f);
    assert.doesNotMatch(
      t.replace(/```[\s\S]*?```|`[^`]*`/g, ''),
      /undefined|\[object Object\]|NaN|ORIGIN/,
      f,
    );
    for (const m of t.matchAll(/\]\((https:\/\/icons\.example[^)#]*)/g)) links.add(m[1].slice(ORIGIN.length));
    return t;
  };
  const all = text('parts.md');
  const first = text('llms.txt');
  for (const f of ['start.md', 'rules.md', 'parts.md']) assert.ok(first.includes(`${ORIGIN}/${f}`), f);
  assert.ok(text('rules.md').startsWith('## Piktly parts'));
  assert.ok(text('start.md').includes('"@piktly"'));
  const parts = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/parts.json'), 'utf8'));
  const props = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/props.json'), 'utf8'));
  for (const p of parts) {
    const at = `${p.level === 'page' ? 'template' : p.level}s/${p.name}`;
    const t = text(`${at}.md`);
    assert.ok(all.includes(`\`${p.name}\``), `${p.name} is in the list`);
    assert.ok(
      t.includes(`npx shadcn@latest add ${ORIGIN}/r/${p.name}.json`) && t.includes(p.example.trim()),
      p.name,
    );
    for (const c of props[p.name]?.parts ?? [])
      for (const r of c.props) assert.ok(t.includes(`\`${r.name}\``), `${p.name}: ${r.name}`);
    assert.ok(read(`${at}.html`).includes(`type="text/markdown" href="${ORIGIN}/${at}.md"`), p.name);
  }
  for (const m of META) assert.equal(text(`icons/${m.name}.md`).match(/<svg /g).length, 10, m.name);
  for (const l of links) assert.ok(served(l || '/'), `broken link: ${l}`);
});

test('site: the registry has the whole websites, and every file they need', () => {
  const list = JSON.parse(read('r/registry.json')).items.map((x) => x.name);
  const sites = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/sites.json'), 'utf8'));
  for (const s of sites) {
    assert.ok(list.includes(s.name), s.name);
    const { files } = JSON.parse(read(`r/${s.name}.json`));
    const has = new Set(files.map((f) => f.target));
    for (const r of s.routes) assert.ok(has.has(r.file), `${s.name}: ${r.file}`);
    for (const [f] of s.yours) assert.ok(has.has(`components/piktly/${s.of}/${f}`), `${s.name}: ${f}`);
    const html = read(`templates/${s.of}.html`);
    assert.ok(html.includes(`${ORIGIN}/r/${s.name}.json`));
    for (const r of s.routes) assert.ok(html.includes(r.title.replaceAll('&', '&amp;')), r.title);
  }
  const { files } = JSON.parse(read('r/for-agents.json'));
  assert.equal(files.length, 2);
  for (const f of files) assert.ok(f.content.includes('/parts.md'), 'the rules say where the list is');
});

test('site: a page asks for its styles in the head, and only for its own scripts', () => {
  const html = read('icons/trash.html');
  assert.ok(html.indexOf('rel="stylesheet"') < html.indexOf('</head>'));
  assert.doesNotMatch(html, /samples\/|data-[\w-]+\.js/, 'an icon page does not bring all icons');
  assert.match(read('index.html'), /data-island="islands\/apart"/);
});

test('site: a page that comes without a full load leaves out what is for browsers without scripts', () => {
  assert.match(
    read('icons.html'),
    /<noscript><style>\.browser\{display:none\}/,
    'the search is hidden where it cannot work',
  );
  assert.match(
    fs.readFileSync(path.join(SITE, 'src/lib/go.ts'), 'utf8'),
    /querySelectorAll\('noscript'\)\.forEach\(\(n\) => n\.remove\(\)\)/,
    'a parser reads that style as a real one',
  );
});

test('the documentation says what the site says', () => {
  execFileSync('node', ['scripts/props.mjs', '--check'], { cwd: SITE });
  execFileSync('node', ['build.mjs', '--check'], { cwd: path.join(ROOT, 'apps/docs') });
});

test('site: everything that can be changed on a component page exists, and gives code that can be read', async () => {
  const { KNOBS } = await import(path.join(SITE, 'src/content/knobs.ts'));
  const { rewrite } = await import(path.join(SITE, 'src/lib/rewrite.ts'));
  const ts = createRequire(path.join(SITE, 'package.json'))('typescript');
  const props = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/props.json'), 'utf8'));
  const parts = JSON.parse(fs.readFileSync(path.join(SITE, 'src/content/parts.json'), 'utf8'));
  const broken = (code) =>
    ts.transpileModule(code, {
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext },
    }).diagnostics.length;
  for (const [name, [tag, sentence, list]] of Object.entries(KNOBS)) {
    assert.deepEqual(
      [...sentence.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(),
      list.map((k) => k.prop).sort(),
      `${name}: the sentence has every word, once`,
    );
    for (const k of list)
      assert.ok(
        k.kind === 'amount' ? k.from >= k.min && k.from <= k.max : k.options.some(([o]) => o === k.from),
        `${name}: ${k.prop} begins with something it can be`,
      );
    const known = props[name].parts.find((p) => p.name === tag)?.props;
    assert.ok(known, `${name}: ${tag}`);
    const { example } = parts.find((p) => p.name === name);
    const all = {};
    assert.match(
      fs.readFileSync(path.join(SITE, `src/samples/${name}.tsx`), 'utf8'),
      new RegExp(`<${tag}\\b[^]*\\{\\.\\.\\.k\\}`),
      `${name}: the sample takes what is changed`,
    );
    for (const k of list) {
      assert.ok(known.some((p) => p.name === k.prop) || k.prop === 'disabled', `${name} has no ${k.prop}`); // a switch takes everything an input takes
      for (const v of k.kind === 'pick' ? k.options.map(([o]) => o) : [k.min, k.max]) {
        const code = rewrite(example, tag, { [k.prop]: v });
        assert.equal(broken(code), 0, `${name} ${k.prop}=${v}\n${code}`);
        if (v !== false)
          assert.ok(
            code.includes(
              v === true ? ` ${k.prop}` : typeof v === 'string' ? `${k.prop}="${v}"` : `${k.prop}={${v}}`,
            ) || code.includes(`\n      ${k.prop}`),
            code,
          );
        all[k.prop] = v;
      }
    }
    assert.equal(broken(rewrite(example, tag, all)), 0, name);
  }
});

test('site: a line that somebody draws is read as it was drawn', async () => {
  const { read, write, HANDS, keep, place } = await import(path.join(SITE, 'src/lib/hand.ts'));
  const W = 1180;
  const H = 250;
  const line = (f, ms, n = 90) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const [x, y] = f(i / n);
      return { x, y, t: (ms * i) / n };
    });
  const wave = (u) => [100 + 900 * u, 125 + 60 * Math.sin(u * 25)];
  const zig = (u) => {
    const s = (u * 8) % 2;
    return [100 + 900 * u, 60 + 120 * (s < 1 ? s : 2 - s)];
  };
  assert.equal(
    read(
      line(() => [50, 50], 100),
      W,
      H,
    ),
    null,
    'a point says nothing',
  );
  assert.equal(
    read(
      line((u) => [100 + 900 * u, 120], 900),
      W,
      H,
    ).bounce,
    0,
    'a straight line does not swing',
  );
  assert.ok(
    read(line(wave, 1200), W, H).round > read(line(zig, 1200), W, H).round + 0.6,
    'curves are rounder than corners',
  );
  assert.ok(read(line(wave, 500), W, H).pace > read(line(wave, 2500), W, H).pace, 'a quick hand is quick');
  for (const [w, h] of [
    [1180, 330],
    [350, 210],
  ])
    for (const { id } of HANDS) {
      const f = read(write(id, w, h), w, h);
      assert.ok(
        f.round >= 0 && f.round <= 1.6 && f.pace >= 0.5 && f.pace <= 2 && f.bounce >= 0 && f.bounce <= 1,
        id,
      );
      if (id === 'strict' || id === 'wild') assert.ok(f.round < 0.3, id);
      else assert.ok(f.round > 0.9, `${id} ${f.round}`);
      const kept = place(keep(write(id, w, h), w, h), w, h);
      assert.equal(kept.length, 160);
      assert.ok(
        kept.every(([x, y]) => x >= 0 && x <= w && y >= 0 && y <= h),
        id,
      );
    }
});
