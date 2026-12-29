// Reads the props of every part from its types, and writes them with its name and level to src/content.
//   node scripts/props.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { SRC as src, folderOf } from '../../../motion/registry/files.mjs';
import items from '../../../motion/registry/items/index.mjs';
import { GROUPS, KINDS, WORLDS, levelOf } from '../../../motion/registry/levels.mjs';
import { SITES, rules } from '../../../motion/registry/sites.mjs';
import { COMMON, NOTES } from '../src/content/notes.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dirOf = (name) => path.join(src, folderOf(name));
const files = items.map((i) => path.join(dirOf(i.name), i.name + '.tsx'));
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  noEmit: true,
  types: ['react', 'react-dom'],
  allowImportingTsExtensions: true,
});
const check = program.getTypeChecker();
const F = ts.TypeFormatFlags;
const doc = (s) => ts.displayPartsToString(s.getDocumentationComment(check)).trim();
const text = (t, at) =>
  check
    .typeToString(
      t,
      at,
      F.NoTruncation |
        F.UseSingleQuotesForStringLiteralType |
        F.WriteArrowStyleSignature |
        F.UseAliasDefinedOutsideCurrentScope,
    )
    .replace(/import\("[^"]+"\)\./g, '')
    .replace(/\bReact\./g, '');

/** `{ a = 1, b }` in the function's own first argument. */
function defaults(fn) {
  const is = {};
  const p = fn?.parameters?.[0]?.name;
  if (p && ts.isObjectBindingPattern(p))
    for (const e of p.elements)
      if (e.initializer) {
        const t = e.initializer.getText();
        if (t.length < 40) is[(e.propertyName ?? e.name).getText()] = t;
      }
  return is;
}
const from = (decl) => {
  let n = decl && ts.isVariableDeclaration(decl) ? decl.initializer : decl;
  while (n && ts.isCallExpression(n)) n = n.arguments[0];
  return n;
};

function rows(type, at, is, part) {
  const seen = new Map();
  const parts = type.isUnion() ? type.types : [type];
  for (const t of parts)
    for (const p of check.getPropertiesOfType(t)) {
      const d = p.valueDeclaration ?? p.declarations?.[0];
      if (!d || !d.getSourceFile().fileName.startsWith(src) || seen.has(p.name)) continue;
      const optional = !!(p.flags & ts.SymbolFlags.Optional) || parts.some((o) => !o.getProperty(p.name));
      let of = check.getTypeOfSymbolAtLocation(p, at);
      if (optional) of = check.getNonNullableType(of);
      const typed = d.type?.getText().replace(/\s+/g, ' ');
      seen.set(p.name, {
        name: p.name,
        type: typed && typed.length < 160 ? typed : text(of, at),
        ...(optional ? {} : { needed: true }),
        ...(is[p.name] ? { default: is[p.name] } : {}),
        about:
          doc(p) ||
          NOTES[part]?.[p.name] ||
          NOTES[path.basename(path.dirname(d.getSourceFile().fileName))]?.[p.name] ||
          COMMON[p.name] ||
          '',
      });
    }
  return [...seen.values()];
}

const all = {};
for (const [i, { name }] of items.entries()) {
  const file = program.getSourceFile(files[i]);
  const parts = [];
  const types = [];
  for (const s of check.getExportsOfModule(check.getSymbolAtLocation(file))) {
    const t = s.flags & ts.SymbolFlags.Alias ? check.getAliasedSymbol(s) : s;
    const d = t.declarations?.[0];
    if (!d || !d.getSourceFile().fileName.startsWith(src)) continue;
    if (/^[A-Z]/.test(s.name) && t.flags & ts.SymbolFlags.Value) {
      const of = check.getTypeOfSymbolAtLocation(t, d);
      const sig = of.getCallSignatures()[0];
      const p = sig?.parameters[0];
      if (!sig || (p && sig.parameters.length > 1 && !check.typeToString(of).includes('ForwardRef')))
        continue;
      const list = p ? rows(check.getTypeOfSymbolAtLocation(p, d), d, defaults(from(d)), name) : [];
      parts.push({ name: s.name, about: doc(t), props: list });
    } else if (t.flags & (ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface) && !/Props$/.test(s.name))
      types.push({ name: s.name, about: doc(t), code: d.getText().replace(/^export /, '') });
  }
  all[name] = { parts, types };
}
const read = (n) => fs.readFileSync(path.join(root, 'public/r', n + '.json'), 'utf8');
/** Only what it uses itself, not what those are made of in turn. */
const uses = (name) => {
  const dir = dirOf(name);
  const own = new Set();
  for (const f of fs.readdirSync(dir))
    if (/\.tsx?$/.test(f))
      for (const [, to] of fs
        .readFileSync(path.join(dir, f), 'utf8')
        .matchAll(/from '(?:\.\.\/)+(?:[a-z]+\/)?([a-z-]+)\/[a-z-]+'/g))
        if (to !== 'foundation' && to !== name && items.some((i) => i.name === to)) own.add(to);
  return [...own];
};
const list = items.map(({ name, title, about, example }) => {
  const level = levelOf(name);
  const { files, dependencies = [] } = JSON.parse(read(name));
  return {
    name,
    title,
    about,
    level,
    ...(level === 'component' ? { group: GROUPS.find((g) => g.items.includes(name)).id } : {}),
    uses: uses(name),
    ...(dependencies.length ? { motion: true } : {}),
    files: files.length,
    example,
  };
});
const SECTIONS = KINDS.flatMap((k) => k.items);
const order = [...GROUPS.flatMap((g) => g.items), ...SECTIONS];
const at = (p) => (order.includes(p.name) ? order.indexOf(p.name) : 100 + list.indexOf(p));
list.sort((a, b) => at(a) - at(b));
/** The part that a class belongs to: the one with the most rules about its first word. */
const shared = new Set(
  fs
    .readdirSync(path.join(src, 'foundation'))
    .filter((f) => f.endsWith('.css') && f !== 'string-slider.css')
    .flatMap((f) =>
      [...fs.readFileSync(path.join(src, 'foundation', f), 'utf8').matchAll(/\.pkm-([a-z0-9]+)/g)].map(
        (m) => m[1],
      ),
    ),
);
const most = {};
for (const { name } of items)
  for (const f of fs.readdirSync(dirOf(name)))
    if (f.endsWith('.css'))
      for (const [, k] of fs.readFileSync(path.join(dirOf(name), f), 'utf8').matchAll(/\.pkm-([a-z0-9]+)/g))
        if (!shared.has(k)) {
          most[k] ??= {};
          most[k][name] = (most[k][name] ?? 0) + 1;
        }
const apart = {
  of: Object.fromEntries(
    Object.entries(most)
      .sort()
      .map(([k, n]) => [k, Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]]),
  ),
  say: Object.fromEntries(
    list.map((p) => [p.name, (/^.*?[.!?](?=\s|$)/.exec(p.about)?.[0] ?? p.about).replaceAll('`', '')]),
  ),
};
/* The whole websites: where each page is, and what to change. */
const sites = SITES.map(({ routes, ...x }) => ({
  ...x,
  routes: routes.map(([to, title, file]) => ({ to, title, file: `app/${file}` })),
}));
const files_ = {
  'sites.json': JSON.stringify(sites, null, 1) + '\n',
  'rules.json': JSON.stringify(rules('ORIGIN', items), null, 1) + '\n',
  'apart.json': JSON.stringify(apart, null, 1) + '\n',
  'kinds.json': JSON.stringify(KINDS, null, 1) + '\n',
  'worlds.json': JSON.stringify(WORLDS, null, 1) + '\n',
  'props.json': JSON.stringify(all, null, 1) + '\n',
  'parts.json': JSON.stringify(list, null, 1) + '\n',
  'groups.json': JSON.stringify(GROUPS, null, 1) + '\n',
  'names.json':
    JSON.stringify(
      list.map(({ name, title, level }) => ({ name, title, level })),
      null,
      1,
    ) + '\n',
};
const dir = path.join(root, 'src/content');
if (process.argv.includes('--check')) {
  for (const [f, t] of Object.entries(files_))
    if (fs.readFileSync(path.join(dir, f), 'utf8') !== t) {
      console.error(`${f} is not up to date. Run pnpm content`);
      process.exit(1);
    }
  console.log('src/content is up to date');
} else {
  for (const [f, t] of Object.entries(files_)) fs.writeFileSync(path.join(dir, f), t);
  const n = Object.values(all).flatMap((a) => a.parts);
  const mute = Object.entries(all).flatMap(([k, a]) =>
    a.parts.flatMap((p) => p.props.filter((x) => !x.about).map((x) => `${k}.${x.name}`)),
  );
  console.log(
    `${list.length} parts, ${n.length} components, ${n.reduce((a, p) => a + p.props.length, 0)} props${mute.length ? `, without a word about them: ${mute.join(' ')}` : ''}`,
  );
}
