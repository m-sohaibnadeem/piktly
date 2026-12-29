// The motion components go into other people's projects.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { promisify } from 'node:util';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'motion/src');
/** One file of the source, without the styles that it brings. */
const load = (file) => {
  const code = stripTypeScriptTypes(
    fs.readFileSync(path.join(SRC, file), 'utf8').replace(/^import '[^']+\.css';$/gm, ''),
  );
  return import('data:text/javascript,' + encodeURIComponent(code));
};
const quick = (what, run, most = 1500) => {
  const from = performance.now();
  run();
  const took = performance.now() - from;
  assert.ok(took < most, `${what} took ${Math.round(took)} ms`);
};

test('motion: a text that was made to break the page is read quickly, and does not break it', async () => {
  const { parse, settled, sizes, split } = await load('components/streaming-answer/markdown.ts');
  const many = (s, n = 20000) => s.repeat(n);
  const texts = {
    stars: many('*a '),
    strong: many('**a '),
    under: many('_a '),
    struck: many('~~a '),
    ticks: many('`a '),
    brackets: many('['),
    pictures: many('!['),
    links: many('[a]('),
    titles: many('[a](b "'),
    quotes: many('> '),
    rules: many('- ') + 'x',
    blanks: many(' ') + 'x',
    numbers: '[' + many('1,'),
    addresses: many('http://a '),
    inside: many('[a', 5000) + many(']', 5000),
    lists: Array.from({ length: 2000 }, (_, i) => ' '.repeat(i) + '- a').join('\n'),
  };
  for (const [name, text] of Object.entries(texts))
    for (const open of [false, true])
      quick(name, () => sizes(split(open ? settled(text) : text).flatMap((x) => parse(x, open))));
});

test('motion: a text can only link to addresses that are safe', async () => {
  const { inline } = await load('components/streaming-answer/markdown.ts');
  const { safeLink, webLink, hostOf } = await load('foundation/link.ts');
  for (const url of [
    'javascript:alert(1)',
    'JaVaScRiPt:x',
    ' javascript:x',
    'java\nscript:x',
    '\u0001javascript:x',
    'data:text/html,x',
    'vbscript:x',
    'file:///x',
  ]) {
    assert.equal(safeLink(url), undefined, url);
    assert.equal(webLink(url), undefined, url);
    assert.ok(!inline(`[a](${url})`).some((n) => n.href), url);
  }
  for (const url of ['https://a.b', '/x', '#y', 'x/y', '?q', 'mailto:a@b.c', 'tel:+49'])
    assert.equal(safeLink(url), url);
  for (const url of ['http:foo bar', 'https://[', '']) assert.doesNotThrow(() => hostOf(url));
});

test('motion: long code and long edits do not stop the page', async () => {
  const { highlight } = await load('foundation/highlight.ts');
  const { tokens, compare, compose } = await load('components/suggested-edit/compare.ts');
  for (const bit of ['a$', "'\\", '1.', '/*', '`\n', '"', 'a_'])
    quick(bit, () => highlight(bit.repeat(40000), 'js'));
  const old = 'one two ' + 'a b '.repeat(6000) + 'the end';
  const now = 'one two ' + 'c d '.repeat(6000) + 'the end';
  quick('compare', () => {
    const { hunks } = compare(tokens(old), tokens(now), true);
    assert.equal(
      compose(hunks, () => true),
      now,
    );
    assert.equal(
      compose(hunks, () => false),
      old,
    );
  });
});

/** What brings more than its own folder: the two whole websites write pages and the font, and the rules for agents are two texts. */
const WIDE = {
  plainrun: /^app\/[\w[\]/.-]+\.tsx$/,
  askerby: /^app\/[\w[\]/.-]+\.tsx$/,
  'for-agents': /^~\/(\.claude\/skills\/piktly-parts\/SKILL\.md|\.cursor\/rules\/piktly-parts\.mdc)$/,
};
test('motion: nothing pretended goes into a project', () => {
  const dir = path.join(ROOT, 'apps/site/public/r');
  for (const f of fs.readdirSync(dir)) {
    const { files = [], dependencies = [], name } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (f === 'registry.json') continue;
    const packages = new Set(
      files
        .flatMap((x) =>
          /\.tsx?$/.test(x.target)
            ? [
                ...x.content.matchAll(
                  /^(?:(?:import|export)\b[^;'"]*?\bfrom |import )['"]([^.'"][^'"]*)['"]/gm,
                ),
              ]
            : [],
        )
        .map((m) => m[1].replace(/^([^@/]+)\/.*/, '$1'))
        .filter((x) => !['react', 'react-dom', 'next'].includes(x) && !x.startsWith('@/')),
    );
    assert.deepEqual(
      dependencies.map((d) => d.replace(/(?<=.)@[^@/]+$/, '')).sort(),
      [...packages].sort(),
      `${name} brings what it imports, and nothing else`,
    );
    for (const x of packages)
      assert.ok(x === 'motion' || (WIDE[name] && x.startsWith('@fontsource')), `${name}: ${x}`);
    for (const file of files) {
      assert.ok(
        /^components\/piktly\/[\w-]+\/[\w.-]+\.(tsx?|css)$/.test(file.target) ||
          WIDE[name]?.test(file.target),
        `${name}: ${file.target} stays in its own folder`,
      );
      assert.doesNotMatch(file.target, /\.\./);
      assert.doesNotMatch(
        file.content,
        /482913|4242 ?4242/,
        `${file.target}: a code or a card from the demos`,
      );
    }
  }
});

test('motion: a new project has nothing to complain about in the code that it gets', async () => {
  const at = path.join(ROOT, 'motion');
  await promisify(execFile)(
    process.execPath,
    [path.join(at, 'node_modules/eslint/bin/eslint.js'), '--max-warnings', '0'],
    { cwd: at, maxBuffer: 1e7 },
  ).catch((e) => assert.fail(e.stdout || e.message));
});

test('a shader begins with its version, or the browser refuses it', () => {
  for (const f of fs.readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.ts'))) {
    const text = fs.readFileSync(path.join(SRC, f), 'utf8');
    for (const m of text.matchAll(/#version/g)) assert.match(text[m.index - 1], /[`']/, f);
    for (const [, head] of text.matchAll(/const (\w+) = [`']#version/g))
      for (const m of text.matchAll(new RegExp(`\\$\\{${head}\\}`, 'g')))
        assert.equal(text[m.index - 1], '`', `${f}: ${head}`);
  }
});
