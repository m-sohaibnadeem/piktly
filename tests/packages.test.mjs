// End-to-end checks for every generated package.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.join(ROOT, 'packages/react/package.json'));
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/core/meta.json'), 'utf8'));

const { VARIANTS: STYLES } = await import(path.join(ROOT, 'packages/core/runtime.js'));

test('core: every icon has stroke data and an outline for every filled style', async () => {
  const { icons } = await import(path.join(ROOT, 'packages/core/all.js'));
  assert.equal(Object.keys(icons).length, meta.length);
  for (const [name, ic] of Object.entries(icons)) {
    assert.ok(ic.l.length > 0, name);
    assert.match(ic.s, /^M/, name);
    assert.match(ic.q, /^M/, name);
    assert.equal(ic.h.length, ic.l.length, name);
    assert.ok(ic.b[0] || ic.b[1], name);
  }
});

test('core: variants, optical sizing, duotone and cutter masks', async () => {
  const { toSvg, strokeWidth } = await import(path.join(ROOT, 'packages/core/runtime.js'));
  const eyeOff = (await import(path.join(ROOT, 'packages/core/icons/eye-off.js'))).default;
  assert.ok(strokeWidth({ size: 16 }) > 1.5 && strokeWidth({ size: 48 }) < 1.5);
  assert.equal(strokeWidth({ size: 16, optical: false }), 1.5);
  assert.equal(strokeWidth({ variant: 'bold' }), 2);
  assert.equal(strokeWidth({ variant: 'thin' }), 0.75);
  assert.equal(strokeWidth({ variant: 'light' }), 1);
  assert.match(
    toSvg(eyeOff, { variant: 'thin', uid: 'u2' }),
    /stroke-width="3.75"/,
    'cutter gap stays 1.5px a side at Thin',
  );
  const duo = toSvg(eyeOff, { variant: 'duotone', uid: 'u1' });
  assert.match(duo, /<mask id="u1"/);
  assert.match(duo, /class="pk-2"/);
  assert.match(duo, /mask="url\(#u1\)"/);
  assert.match(toSvg(eyeOff, { variant: 'solid' }), /fill="var\(--pk-primary,currentColor\)"/);
  assert.match(toSvg(eyeOff, { title: 'Hidden' }), /role="img".*<title>Hidden<\/title>/);
});

test('react 19: SSR renders, ref is a plain prop, attributes are camelCased', async () => {
  const React = req('react');
  const { renderToString } = req('react-dom/server');
  const { BellIcon, EyeOffIcon } = await import(path.join(ROOT, 'packages/react/index.js'));
  const html = renderToString(
    React.createElement(
      'div',
      null,
      React.createElement(BellIcon, {
        variant: 'duotone',
        size: 32,
        animate: 'hover',
        secondary: '#f59e0b',
        className: 'x',
      }),
      React.createElement(EyeOffIcon, { ref: () => {} }),
      React.createElement(EyeOffIcon),
    ),
  );
  assert.match(html, /class="pk pk-bell x"/);
  assert.match(html, /stroke-width="1.368"/, 'optical sizing thins strokes at 32px');
  assert.match(html, /data-anim="wiggle"/);
  assert.match(html, /--pk-secondary:#f59e0b/);
  const ids = [...html.matchAll(/<mask id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 2, 'mask ids are unique per instance');
});

test('vue 3.5: SSR renders', async () => {
  const vreq = createRequire(path.join(ROOT, 'packages/vue/package.json'));
  const { createSSRApp, h } = vreq('vue');
  const { renderToString } = vreq('vue/server-renderer');
  const { HeartIcon } = await import(path.join(ROOT, 'packages/vue/index.js'));
  const html = await renderToString(
    createSSRApp({ render: () => h(HeartIcon, { variant: 'solid', size: 20, title: 'Like' }) }),
  );
  assert.match(html, /class="pk pk-heart"/);
  assert.match(html, /<title>Like<\/title>/);
  assert.match(html, /data-variant="solid"/);
});

test('svelte 5: components compile and SSR', async () => {
  const sreq = createRequire(path.join(ROOT, 'package.json'));
  const { compile } = sreq('svelte/compiler');
  const out = path.join(ROOT, 'node_modules/.pk-svelte-test');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
  const build = (src, dest) => {
    const code = compile(fs.readFileSync(src, 'utf8'), { generate: 'server', filename: src })
      .js.code.replace(/'@piktly\/core\/runtime'/g, `'${path.join(ROOT, 'packages/core/runtime.js')}'`)
      .replace(
        /'@piktly\/core\/icons\/([^']+)'/g,
        (_, f) => `'${path.join(ROOT, 'packages/core/icons', f)}.js'`,
      )
      .replace(/'\.\.\/Icon\.svelte'/g, `'../Icon.js'`);
    fs.writeFileSync(dest, code);
  };
  build(path.join(ROOT, 'packages/svelte/Icon.svelte'), path.join(out, 'Icon.js'));
  build(path.join(ROOT, 'packages/svelte/icons/RocketIcon.svelte'), path.join(out, 'icons/RocketIcon.js'));
  const { render } = await import(sreq.resolve('svelte/server'));
  const Rocket = (await import(path.join(out, 'icons/RocketIcon.js'))).default;
  const { body } = render(Rocket, { props: { variant: 'duotone', animate: 'hover' } });
  assert.match(body, /class="pk pk-rocket"/);
  assert.match(body, /class="pk-2"/);
  assert.match(body, /data-anim="nudge-up"/);
  assert.match(render(Rocket, { props: { activeVariant: 'solid' } }).body, /class="pk-on"/);
});

test('web: svg files, sprites, fonts and codepoints for every icon', () => {
  const web = path.join(ROOT, 'packages/web');
  for (const v of STYLES) {
    assert.equal(fs.readdirSync(path.join(web, 'svg', v)).length, meta.length);
    const sprite = fs.readFileSync(path.join(web, `dist/sprite-${v}.svg`), 'utf8');
    assert.equal((sprite.match(/<symbol /g) || []).length, meta.length);
    assert.ok(
      fs.statSync(
        path.join(
          web,
          `dist/fonts/Piktly-${v
            .split('-')
            .map((p) => p[0].toUpperCase() + p.slice(1))
            .join('')}.woff2`,
        ),
      ).size > 5000,
    );
  }
  const css = fs.readFileSync(path.join(web, 'dist/piktly-font.css'), 'utf8');
  const classes = [...css.matchAll(/\.(pkf-[a-z0-9-]+)::before\{content/g)].map((m) => m[1]);
  assert.equal(new Set(classes).size, meta.length);
  for (const v of STYLES) assert.ok(!classes.includes('pkf-' + v), `.pkf-${v} is a style, not an icon`);
  const plain = fs.readFileSync(path.join(web, 'svg/line/home.svg'), 'utf8');
  assert.doesNotMatch(plain, /var\(|class=|data-/, 'static SVGs are design-tool safe');
});

test('native: flutter and swift expose every icon', () => {
  const dart = fs.readFileSync(path.join(ROOT, 'packages/flutter/lib/src/icons.g.dart'), 'utf8');
  const swift = fs.readFileSync(path.join(ROOT, 'packages/swift/Sources/Piktly/PiktlyIcon.swift'), 'utf8');
  for (const m of meta) assert.ok(swift.includes(`= "${m.name}"`), m.name);
  assert.equal((dart.match(/static const IconData /g) || []).length, meta.length * 7); // every one-layer style
  assert.equal((dart.match(/static const PiktlyDuotoneIconData /g) || []).length, meta.length * 3); // duotone, two-tone, bulk
  assert.match(swift, /case `repeat` = "repeat"/, 'Swift keywords are escaped');
});

test('taxonomy: every icon has its primary category first, modifiers inherit their base', () => {
  for (const m of meta) {
    assert.ok(Array.isArray(m.categories) && m.categories[0] === m.category, m.name);
  }
  const byName = Object.fromEntries(meta.map((m) => [m.name, m]));
  const badged = byName['heart-circle-plus'];
  for (const c of byName.heart.categories)
    assert.ok(badged.categories.includes(c), 'heart-circle-plus inherits ' + c);
});

test('core: plain SVG bakes in custom colours, with no CSS variables', async () => {
  const { toSvg } = await import(path.join(ROOT, 'packages/core/runtime.js'));
  const { icons } = await import(path.join(ROOT, 'packages/core/all.js'));
  const svg = toSvg(icons.bell, {
    variant: 'duotone',
    plain: true,
    primary: '#123456',
    secondary: '#abcdef',
    secondaryOpacity: 0.5,
  });
  assert.match(svg, /#123456/);
  assert.match(svg, /#abcdef/);
  assert.match(svg, /opacity="0?\.5"/);
  assert.doesNotMatch(svg, /var\(|style=|currentColor/);
});

test('activeVariant: both styles in one icon, matched to state by CSS, in every web framework', async () => {
  const { toSvg, css } = await import(path.join(ROOT, 'packages/core/runtime.js'));
  const eyeOff = (await import(path.join(ROOT, 'packages/core/icons/eye-off.js'))).default;
  const both = toSvg(eyeOff, { activeVariant: 'duotone', title: 'Hide', uid: 'u' });
  assert.match(
    both,
    /^<svg[^>]*data-active-variant="duotone"[^>]*><title>Hide<\/title><g class="pk-off">.*<g class="pk-on" opacity="0">/,
  );
  assert.equal(both.match(/<title>/g).length, 1);
  assert.deepEqual(
    [...both.matchAll(/<mask id="([^"]+)"/g)].map((m) => m[1]),
    ['u', 'uon'],
  );
  assert.match(
    toSvg(eyeOff, { activeVariant: 'bold', weight: 1.5, optical: false, uid: 'u' }),
    /pk-on.*stroke-width="2"/,
    'a heavier active style stays heavier at any weight',
  );
  for (const o of [
    { activeVariant: 'line' },
    { activeVariant: 'nope' },
    { activeVariant: 'solid', plain: true },
  ])
    assert.doesNotMatch(toSvg(eyeOff, o), /pk-on/);
  for (const s of [
    'aria-pressed=true',
    'aria-selected=true',
    'aria-checked=true',
    'aria-current',
    'data-state=on',
  ])
    assert.ok(css.includes('[' + s + ']'), s);

  const React = req('react');
  const { renderToString } = req('react-dom/server');
  const R = await import(path.join(ROOT, 'packages/react/index.js'));
  const html = renderToString(
    React.createElement(
      'html',
      null,
      React.createElement('head'),
      React.createElement(
        'body',
        null,
        React.createElement(R.HeartIcon, { activeVariant: 'solid' }),
        React.createElement(R.StarIcon, { activeVariant: 'solid' }),
      ),
    ),
  );
  assert.equal(html.match(/class="pk-on"/g).length, 2);
  assert.equal(html.match(/data-href="piktly"/g).length, 1, 'one stylesheet, in the server HTML');
  const vreq = createRequire(path.join(ROOT, 'packages/vue/package.json'));
  const { createSSRApp, h } = vreq('vue');
  const V = await import(path.join(ROOT, 'packages/vue/index.js'));
  assert.match(
    await vreq('vue/server-renderer').renderToString(
      createSSRApp({ render: () => h(V.HeartIcon, { 'active-variant': 'solid' }) }),
    ),
    /class="pk-on"/,
  );
  assert.match(
    fs.readFileSync(path.join(ROOT, 'packages/web/dist/piktly-icon.js'), 'utf8'),
    /'active-variant'/,
  );
});

test('react: only client.js is a client module, so icons work in server components', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, 'packages/react', f), 'utf8');
  assert.match(read('client.js'), /^'use client';/);
  assert.doesNotMatch(read('Icon.js'), /use client|useRef|useEffect|useState/);
  assert.match(read('package.json'), /"\*\.js"/);
});

test('ui sdk: every icon its stylesheet draws has a Piktly drawing, in every style', () => {
  for (const v of STYLES) {
    const file = fs.readFileSync(
      path.join(ROOT, 'packages/web/dist', v === 'line' ? 'ui-sdk.css' : `ui-sdk-${v}.css`),
      'utf8',
    );
    for (const t of [
      'chevron',
      'check',
      'minus',
      'plus',
      'x',
      'eye',
      'eye-off',
      'calendar',
      'pipette',
      'star',
    ])
      assert.match(
        file,
        new RegExp(`--ui-icon-${t}: url\\("data:image/svg\\+xml,%3Csvg [^"]+%3C/svg%3E"\\);`),
        `${v} ${t}`,
      );
  }
});

test('npm packages: licence, public access, and a link to the source', () => {
  const { repository } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const p of ['core', 'react', 'vue', 'svelte', 'web', 'mcp']) {
    const dir = path.join(ROOT, 'packages', p);
    const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    const pkg = JSON.parse(read('package.json'));
    const readme = read('README.md');
    assert.equal(pkg.publishConfig.access, 'public');
    assert.match(read('LICENSE'), /MIT License/);
    assert.match(pkg.repository.url, new RegExp(repository));
    assert.ok(readme.includes(repository), p);
  }
});
