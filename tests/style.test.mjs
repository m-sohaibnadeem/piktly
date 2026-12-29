import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const ts = createRequire(path.join(ROOT, 'motion/package.json'))('typescript');
const LIMIT = 260;
/** Their first comment is a table of commands, rules or data. */
const TABLES = /^(tools\/lint|icons\/src\/90-modifiers|packages\/(mcp\/cli|core\/src\/(runtime|search)))\./;

const FOLDERS = [
  'apps/site/src',
  'apps/site/scripts',
  'icons',
  'motion',
  'packages/core/src',
  'packages/mcp',
];
const files = [...FOLDERS, 'tools', 'tests'].flatMap((dir) =>
  fs
    .readdirSync(path.join(ROOT, dir), { recursive: true })
    .map((f) => path.join(dir, f))
    .filter((f) => /\.(m?[jt]s|tsx|css)$/.test(f) && !/node_modules|dist\//.test(f)),
);

/** Every comment, with `//` lines that follow each other as one. */
function comments(file, text) {
  if (file.endsWith('.css')) return text.match(/\/\*[^]*?\*\//g) ?? [];
  const found = new Map();
  const visit = (n) => {
    if (n.kind === ts.SyntaxKind.JsxText) return;
    for (const r of ts.getLeadingCommentRanges(text, n.getFullStart()) ?? []) found.set(r.pos, r.end);
    n.getChildren(source).forEach(visit);
  };
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  visit(source);
  const all = [];
  let last = -1;
  for (const [from, to] of [...found].sort((a, b) => a[0] - b[0])) {
    const c = text.slice(from, to);
    if (last >= 0 && c.startsWith('//') && !text.slice(last, from).trim()) all.push(all.pop() + '\n' + c);
    else all.push(c);
    last = c.startsWith('//') ? to : -1;
  }
  return all;
}

test('comments are one or two lines', () => {
  const long = files
    .filter((f) => !TABLES.test(f))
    .flatMap((f) =>
      comments(f, fs.readFileSync(path.join(ROOT, f), 'utf8'))
        .filter((c) => c.length > LIMIT)
        .map((c) => `${f}: ${c.slice(0, 80)}`),
    );
  assert.deepEqual(long, []);
});
