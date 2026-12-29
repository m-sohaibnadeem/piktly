// Move a project from another icon library to Piktly.
import fs from 'node:fs';
import path from 'node:path';
import { resolveIcon, searchIcons } from '@piktly/core/search';
import { libraryFor, canMigrate, translate } from './libraries.js';
import { sourceFiles, readSource, blankComments, tags, imports, attr, literal } from './source.js';
import { readJson, findUp } from './project.js';

const pascal = (n) =>
  n
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
const kebab = (s) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([a-z])(\d)/g, '$1-$2')
    .toLowerCase();
const escape = (s) => s.replace(/[$]/g, '\\$&');
const word = (n) => new RegExp(`(?<![\\w$])${escape(n)}(?![\\w$])`, 'g');
const SIZED = /(^|[\s"'`:!])(?:size|w|h)-/;
const FILLED = /(^|[\s"'`])fill-(?!none\b|transparent\b|opacity)/;
const TYPES = {
  LucideIcon: 'PiktlyIcon',
  LucideProps: 'IconProps',
  TablerIcon: 'PiktlyIcon',
  TablerIconsProps: 'IconProps',
  IconProps: 'IconProps',
  IconType: 'PiktlyIcon',
};
const FA_SIZE = { '2xs': '0.625em', xs: '0.75em', sm: '0.875em', lg: '1.25em', xl: '1.5em', '2xl': '2em' };
const PHOSPHOR = {
  thin: 'thin',
  light: 'light',
  regular: 'line',
  bold: 'bold',
  fill: 'solid',
  duotone: 'duotone',
};

function frameworkOf(source, file) {
  if (/svelte/.test(source) || /\.svelte$/.test(file)) return 'svelte';
  if (/vue/.test(source) || /\.vue$/.test(file)) return 'vue';
  return 'react';
}
/** A few real names to choose from when nothing maps by itself. */
function ideas(lib, imported, source) {
  const base = lib.parse(imported, source)?.base || imported;
  return searchIcons(kebab(base).replace(/-/g, ' '), { limit: 3, includeVariants: false }).map((r) => r.name);
}

/**
 * Rewrite one file. Returns { code, changed, icons, unresolved, notes }.
 * @param {{ map?: Record<string, string> }} [opts] map: your own choices, old name → icon name
 */
export function migrateSource(raw, file = 'file.tsx', opts = {}) {
  const src = blankComments(raw);
  const out = { code: raw, changed: false, icons: [], unresolved: [], notes: [] };
  const decl = imports(src);
  const old = decl.filter((d) => {
    const l = libraryFor(d.source);
    return l && canMigrate(l, d.source);
  });
  for (const d of decl) {
    const l = libraryFor(d.source);
    if (l && !canMigrate(l, d.source))
      out.unresolved.push({ name: '*', from: d.source, why: 'this library is not supported yet', ideas: [] });
  }
  if (!old.length) return out;

  const edits = [];
  const edit = (start, end, text) => edits.push({ start, end, text });
  const all = tags(src);
  const isVue = /\.vue$/.test(file),
    isMarkup = isVue || /\.svelte$/.test(file);
  const inImport = (i) => decl.some((d) => i >= d.start && i < d.end);
  const fw = frameworkOf(old[0].source, file),
    pkg = `@piktly/${fw}`;
  const mine = decl.find((d) => d.source === pkg && !d.typeOnly && !d.star);
  const taken = new Map((mine?.names || []).map((n) => [n.imported, n.local]));
  const add = new Map(); // our component → the local names it is imported under
  const addTypes = [];
  const number = (n, v) => (isVue ? ` :${n}="${v}"` : ` ${n}={${v}}`);
  const note = (s) => {
    if (!out.notes.includes(s)) out.notes.push(s);
  };
  const drop = (a) => {
    let s = a.start;
    while (/\s/.test(src[s - 1])) s--;
    edit(s, a.end, '');
  };

  // Every name the file uses outside the imports being rewritten, and every name its imports bring in.
  const used = new Set(
    src
      .split('')
      .map((c, i) => (old.some((d) => i >= d.start && i < d.end) ? ' ' : c))
      .join('')
      .match(/[\w$]+/g),
  );
  const imported = new Set(
    decl.flatMap((d) => [d.def, d.star, ...d.names.map((n) => n.local)]).filter(Boolean),
  );
  // Old icons that already carry our name for the same icon: Heroicons' TrashIcon stays TrashIcon.
  const same = new Set(
    old
      .flatMap((d) =>
        d.star || libraryFor(d.source).wrapper
          ? []
          : d.names
              .filter((n) => !n.type && n.imported === n.local)
              .map(
                (n) => target(libraryFor(d.source), n.imported, d.source)?.component === n.local && n.local,
              ),
      )
      .filter(Boolean),
  );
  function target(lib, name, source) {
    const custom = opts.map?.[name] && resolveIcon(opts.map[name]),
      base = translate(lib, name, source);
    return custom
      ? {
          ...(base || { variant: lib.parse(name, source)?.style || 'line' }),
          name: custom,
          component: pascal(custom) + 'Icon',
          close: false,
        }
      : base;
  }
  /** Local name for our component C where the file calls the old icon L. */
  const nameFor = (C, L, renameable) => {
    const have = add.get(C) || new Set();
    add.set(C, have);
    if (renameable) {
      if (taken.has(C)) return taken.get(C);
      if (same.has(C)) {
        have.add(C);
        return C;
      }
      if (have.size) return [...have][0];
      if (C === L || (!used.has(C) && !imported.has(C))) {
        have.add(C);
        return C;
      }
    }
    if (taken.get(C) !== L) have.add(L);
    return L;
  };

  const faTags = all.filter((t) => t.name === 'FontAwesomeIcon' || t.name === 'font-awesome-icon');
  const faDone = new Set();
  for (const d of old) {
    const lib = libraryFor(d.source);
    if (d.star) {
      out.unresolved.push({
        name: `* as ${d.star}`,
        from: d.source,
        why: 'a whole-library import; name the icons it uses',
        ideas: [],
      });
      continue;
    }
    const specs = [
      ...(d.def
        ? [
            {
              def: true,
              imported: lib.defaultImport ? d.source.split('/')[2] || d.def : d.def,
              local: d.def,
              type: d.typeOnly,
            },
          ]
        : []),
      ...d.names,
    ];
    const keep = [];
    for (const s of specs) {
      if (s.type || lib.skip?.test(s.imported)) {
        keep.push(s);
        continue;
      }
      const t = target(lib, s.imported, d.source);
      if (!t) {
        keep.push(s);
        out.unresolved.push({
          name: s.imported,
          from: d.source,
          why: 'no icon with this meaning found by name',
          ideas: ideas(lib, s.imported, d.source),
        });
        continue;
      }
      const uses = [...src.matchAll(word(s.local))].map((m) => m.index).filter((i) => !inImport(i));

      if (lib.wrapper) {
        // <FontAwesomeIcon icon={faTrash} />
        const mineTags = faTags.filter((x) => {
          const a = attr(x, 'icon', ':icon');
          return a && a.value === s.local;
        });
        const left = uses.length - mineTags.length;
        if (mineTags.length) {
          const C = nameFor(t.component, t.component, true);
          for (const x of mineTags) {
            faDone.add(x);
            edit(x.start + 1, x.nameEnd, C + (t.variant !== 'line' ? ` variant="${t.variant}"` : ''));
            drop(attr(x, 'icon', ':icon'));
            const size = attr(x, 'size'),
              v = literal(size);
            if (size && v && (FA_SIZE[v] || /^\d+x$/.test(v)))
              edit(size.start, size.end, `size="${FA_SIZE[v] || v.replace('x', 'em')}"`);
            else if (size && !v) note('A FontAwesomeIcon size is computed; check it.');
            for (const n of ['fixedWidth', 'fixed-width']) {
              const a = attr(x, n);
              if (a) {
                drop(a);
                note('fixedWidth was removed: these icons are all square already.');
              }
            }
            for (const n of ['spin', 'pulse', 'spinPulse', 'beat', 'fade', 'bounce', 'shake']) {
              const a = attr(x, n);
              if (a) {
                if (a.kind === 'flag') edit(a.start, a.end, 'animate="loop"');
                else note(`"${n}" is computed on an icon; use animate="loop" instead.`);
              }
            }
            closing(x, C);
          }
          out.icons.push({
            from: s.imported,
            library: lib.id,
            to: t.name,
            variant: t.variant,
            uses: mineTags.length,
            close: t.close,
          });
        }
        if (left > 0 || !mineTags.length) {
          keep.push(s);
          if (left > 0)
            out.unresolved.push({
              name: s.imported,
              from: d.source,
              why: 'used outside a plain <FontAwesomeIcon icon={…} />',
              ideas: [t.name],
            });
        }
        continue;
      }

      const mineTags = all.filter(
        (x) => x.name === s.local || (isVue && x.name === kebab(s.local) && x.name !== s.local),
      );
      if (lib.id === 'mui' && mineTags.some((x) => attr(x, 'sx'))) {
        keep.push(s);
        out.unresolved.push({
          name: s.imported,
          from: d.source,
          why: 'styled with the MUI-only "sx" prop; move that to style or className first',
          ideas: [t.name],
        });
        continue;
      }
      const tagPos = new Set(mineTags.map((x) => x.start + 1));
      const others = uses.filter((i) => !tagPos.has(i) && !/<\/\s*$/.test(src.slice(Math.max(0, i - 3), i)));
      // A value we can rename with certainty: icon={X}, icon: X. Anything else keeps the old local name.
      const plain = others.filter(
        (i) =>
          /=\{\s*$|\b\w*icon\w*\s*:\s*$/i.test(src.slice(Math.max(0, i - 40), i)) &&
          /^\s*[,}\n)]/.test(src.slice(i + s.local.length, i + s.local.length + 6)),
      );
      const local = nameFor(t.component, s.local, plain.length === others.length);
      const px = lib.sizeOf ? lib.sizeOf(d.source) : lib.size;
      for (const x of mineTags) {
        let extra = '';
        if (lib.weights) {
          const w = attr(x, 'weight', ':weight');
          if (w) {
            const v = literal(w);
            if (v !== null) {
              if (PHOSPHOR[v] && PHOSPHOR[v] !== 'line') edit(w.start, w.end, `variant="${PHOSPHOR[v]}"`);
              else drop(w);
            } else {
              const swapped = w.value.replace(
                /(["'`])(thin|light|regular|bold|fill|duotone)\1/g,
                (_, q, k) => q + PHOSPHOR[k] + q,
              );
              if (swapped === w.value)
                note(
                  'A Phosphor weight is computed; make sure it now gives thin, light, line, bold, solid or duotone.',
                );
              edit(w.start, w.end, isVue ? `:variant="${swapped}"` : `variant={${swapped}}`);
            }
          } else if (t.variant !== 'line') extra += ` variant="${t.variant}"`;
          for (const n of ['mirrored']) {
            const a = attr(x, n);
            if (a) note('"mirrored" has no equivalent; flip the icon with CSS.');
          }
        } else if (t.variant !== 'line' && !attr(x, 'variant')) extra += ` variant="${t.variant}"`;
        // An outline icon filled in by hand, as in a liked heart, is our Solid style.
        if (lib.stroke && t.variant === 'line' && !attr(x, 'variant')) {
          const f = attr(x, 'fill', ':fill'),
            c = attr(x, 'className', 'class', ':class'),
            v = literal(f);
          if (v && v !== 'none' && v !== 'transparent') {
            if (v === 'currentColor') drop(f);
            extra += ' variant="solid"';
          } else if (f && v === null) {
            const swapped = f.value.replace(
              /(["'`])(currentColor|none|transparent)\1/g,
              (_, q, k) => q + (k === 'currentColor' ? 'solid' : 'line') + q,
            );
            if (/^[^"'`]*(["'`])(solid|line)\1\s*:\s*(["'`])(solid|line)\3$/.test(swapped))
              edit(f.start, f.end, isVue ? `:variant="${swapped}"` : `variant={${swapped}}`);
            else
              note(
                'An icon is filled with a computed "fill"; use variant="solid" for the filled state instead.',
              );
          } else if (c && FILLED.test(c.value || '')) {
            if (literal(c) !== null) extra += ' variant="solid"';
            else
              note(
                'An icon is filled by a class such as fill-current; use variant="solid" for the filled state instead.',
              );
          }
        }
        if (lib.stroke) {
          const a = attr(
            x,
            'strokeWidth',
            'stroke-width',
            ':stroke-width',
            ':strokeWidth',
            ...(lib.stroke === 'stroke' ? ['stroke', ':stroke'] : []),
          );
          if (a && !(a.name.endsWith('stroke') && literal(a) !== null && Number.isNaN(+literal(a))))
            edit(a.start, a.start + a.name.length, a.name.startsWith(':') ? ':weight' : 'weight');
          const abs = attr(x, 'absoluteStrokeWidth', 'absolute-stroke-width', ':absolute-stroke-width');
          if (abs) {
            drop(abs);
            note('absoluteStrokeWidth was removed: optical sizing keeps strokes even at small sizes.');
          }
        }
        if (lib.id === 'mui') {
          const f = attr(x, 'fontSize'),
            v = literal(f);
          if (f && { small: 20, medium: 24, large: 35, inherit: 0 }[v] !== undefined) {
            const n = { small: 20, medium: 24, large: 35, inherit: 0 }[v];
            if (n) edit(f.start, f.end, `size={${n}}`);
            else drop(f);
          } else if (f) note('A MUI fontSize is computed; use size instead.');
          else if (!hasSize(x)) extra += number('size', 24);
          const c = attr(x, 'color');
          if (
            c &&
            /^(primary|secondary|error|warning|info|success|action|disabled|inherit)$/.test(literal(c) || '')
          ) {
            drop(c);
            if (literal(c) !== 'inherit')
              note(
                `MUI's color="${literal(c)}" was removed: colour the icon through the parent's text colour.`,
              );
          }
        } else if (px && !hasSize(x)) extra += number('size', px);
        // Right after the name, so later attributes and spreads still win.
        if (x.name !== local || extra) edit(x.start + 1, x.nameEnd, local + extra);
        if (x.name !== local) closing(x, local);
      }
      if (local !== s.local) for (const i of plain) edit(i, i + s.local.length, local);
      if (others.length && (t.variant !== 'line' || (px && lib.id !== 'phosphor')))
        note(
          `${s.imported} is passed around as a value: where it is rendered, set ${[px && `size={${px}}`, t.variant !== 'line' && `variant="${t.variant}"`].filter(Boolean).join(' and ')} to keep its look.`,
        );
      out.icons.push({
        from: s.imported,
        library: lib.id,
        to: t.name,
        variant: t.variant,
        uses: uses.length,
        close: t.close,
      });
    }
    // Types follow only when no icon of this library stays behind in the file.
    const staying = keep.filter((s) => !s.type && !lib.skip?.test(s.imported));
    if (
      fw === 'react' &&
      !staying.length &&
      keep.every((s) => TYPES[s.imported] && (s.type || lib.id !== 'phosphor'))
    ) {
      for (const s of keep.splice(0))
        addTypes.push(`type ${TYPES[s.imported]}${TYPES[s.imported] === s.local ? '' : ` as ${s.local}`}`);
    }
    if (keep.length === specs.length) continue;
    let end = d.end;
    if (!keep.length) {
      edit(d.start, end, '');
      d.gone = true;
    } else {
      const def = keep.find((s) => s.def),
        names = keep.filter((s) => !s.def);
      edit(
        d.start,
        end,
        `import ${[def?.local, names.length && `{ ${names.map((s) => `${s.type && !d.typeOnly ? 'type ' : ''}${s.imported}${s.imported === s.local ? '' : ` as ${s.local}`}`).join(', ')} }`].filter(Boolean).join(', ')} from ${d.quote}${d.source}${d.quote}${d.semi}`,
      );
    }
  }
  // The <FontAwesomeIcon> wrapper goes once nothing uses it.
  if (faDone.size && faDone.size === faTags.length)
    for (const d of decl)
      if (/^@fortawesome\/(react|vue|svelte)-fontawesome$/.test(d.source)) {
        const rest = [...src.matchAll(word('FontAwesomeIcon'))].filter(
          (m) =>
            !inImport(m.index) &&
            !faTags.some((t) => m.index >= t.start && m.index <= t.start + 1) &&
            !/<\/\s*$/.test(src.slice(Math.max(0, m.index - 3), m.index)),
        );
        if (!rest.length && d.names.length + (d.def ? 1 : 0) === 1) {
          edit(d.start, d.end, '');
          d.gone = true;
        }
      }

  function hasSize(x) {
    if (attr(x, 'size', ':size', 'width', ':width', 'height', ':height', 'fontSize')) return true;
    const c = attr(x, 'className', 'class', ':class');
    return !!c && (SIZED.test(c.value || '') || (c.kind === 'expr' && !/["'`]/.test(c.value || '')));
  }
  function closing(x, name) {
    if (x.selfClosing) return;
    const m = new RegExp(`</\\s*${escape(x.name)}(?=\\s*>)`, 'g');
    m.lastIndex = x.end;
    const c = m.exec(src);
    if (c) edit(c.index, c.index + c[0].length, `</${name}`);
  }

  const wanted = [...add]
    .flatMap(([C, locals]) => [...locals].map((l) => (C === l ? C : `${C} as ${l}`)))
    .concat(addTypes);
  if (!edits.length && !wanted.length) return out;
  if (wanted.length) {
    if (mine) {
      const close = src.lastIndexOf('}', mine.end);
      let at = close;
      while (/[\s,]/.test(src[at - 1])) at--;
      edit(at, close, `, ${wanted.join(', ')} `);
    } else {
      const first = old[0],
        line = `import { ${wanted.join(', ')} } from ${first.quote}${pkg}${first.quote}${first.semi}`;
      const here = edits.find((e) => e.start === first.start && e.end === first.end);
      if (here) here.text = here.text ? `${line}\n${here.text}` : line;
      else edit(first.start, first.start, `${line}\n`);
      if (first.gone) first.gone = false;
    }
  }
  for (const d of decl)
    if (d.gone) {
      const e = edits.find((x) => x.start === d.start && x.text === '');
      if (e && raw[e.end] === '\n' && (d.start === 0 || /\n[ \t]*$/.test(raw.slice(0, d.start)))) {
        e.end++;
        while (/[ \t]/.test(raw[e.start - 1])) e.start--;
      }
    }

  edits.sort((a, b) => a.start - b.start || a.end - b.end);
  let code = '',
    pos = 0;
  for (const e of edits) {
    if (e.start < pos) {
      if (e.end <= pos) continue;
      throw new Error(`${file}: overlapping edits`);
    }
    code += raw.slice(pos, e.start) + e.text;
    pos = e.end;
  }
  out.code = code + raw.slice(pos);
  out.changed = out.code !== raw;
  return out;
}

/** Plan (default) or apply a migration for a folder or a file. */
export function migrateProject(target = process.cwd(), { write = false, map } = {}) {
  const at = path.resolve(target),
    base = fs.statSync(at).isFile() ? path.dirname(at) : at;
  const files = [],
    unresolved = new Map(),
    notes = new Map(),
    icons = new Map(),
    libraries = new Set(),
    left = new Set();
  for (const file of sourceFiles(at)) {
    if (!/\.([cm]?[jt]sx?|vue|svelte)$/.test(file)) continue;
    const raw = readSource(file);
    if (raw == null) continue;
    const rel = path.relative(base, file) || path.basename(file);
    let r;
    try {
      r = migrateSource(raw, file, { map });
    } catch (e) {
      notes.set(`${rel} was left alone: ${e.message}`, [rel]);
      for (const d of imports(blankComments(raw))) if (libraryFor(d.source)) left.add(d.source);
      continue;
    }
    for (const d of imports(blankComments(raw)))
      if (libraryFor(d.source) || /^@fortawesome\/\w+-fontawesome$/.test(d.source))
        libraries.add(pkgOf(d.source));
    for (const d of imports(blankComments(r.code)))
      if (libraryFor(d.source) || /^@fortawesome\/\w+-fontawesome$/.test(d.source)) left.add(pkgOf(d.source));
    for (const u of r.unresolved) {
      const k = `${u.from}|${u.name}|${u.why}`;
      const e = unresolved.get(k) || { ...u, files: [] };
      e.files.push(rel);
      unresolved.set(k, e);
    }
    for (const n of r.notes) notes.set(n, [...(notes.get(n) || []), rel]);
    for (const i of r.icons) {
      const k = `${i.library}|${i.from}`;
      const e = icons.get(k) || { ...i, uses: 0 };
      e.uses += i.uses;
      icons.set(k, e);
    }
    if (r.changed) {
      files.push({
        file: rel,
        icons: r.icons.length,
        frameworks: imports(r.code)
          .map((d) => d.source)
          .filter((s) => /^@piktly\/(react|vue|svelte)$/.test(s)),
      });
      if (write) fs.writeFileSync(file, r.code);
    }
  }
  const home = findUp(base, 'package.json'),
    pkg = home && readJson(path.join(home, 'package.json'));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const need = [...new Set(files.flatMap((f) => f.frameworks))].filter((n) => !deps[n]);
  const done = [...libraries].filter((l) => !left.has(l) && deps[l]);
  return {
    dir: base,
    wrote: write && files.length > 0,
    files: files.map(({ file, icons: n }) => ({ file, icons: n })),
    icons: [...icons.values()].sort((a, b) => b.uses - a.uses),
    unresolved: [...unresolved.values()],
    notes: [...notes].map(([n, f]) => ({ note: n, files: f })),
    commands: [need.length && `npm i ${need.join(' ')}`, done.length && `npm rm ${done.join(' ')}`].filter(
      Boolean,
    ),
  };
}
const pkgOf = (s) =>
  s
    .split('/')
    .slice(0, s.startsWith('@') ? 2 : 1)
    .join('/');

export function migrateText(r) {
  if (!r.files.length && !r.unresolved.length) return 'No icons from another library found here.';
  const close = r.icons.filter((i) => i.close);
  const l = [
    !r.icons.length
      ? 'Everything that maps with certainty has already moved.'
      : `${r.wrote ? 'Moved' : 'Can move'} ${r.icons.length} icon${r.icons.length === 1 ? '' : 's'} in ${r.files.length} file${r.files.length === 1 ? '' : 's'} to Piktly.${r.wrote ? '' : ' Nothing has been changed yet; add --write to apply.'}`,
    '',
  ];
  for (const i of r.icons.slice(0, 60))
    l.push(
      `  ${i.from.padEnd(26)} → ${pascal(i.to)}Icon${i.variant !== 'line' ? ` (${i.variant})` : ''}${i.close ? '   check: close match' : ''}`,
    );
  if (r.icons.length > 60) l.push(`  and ${r.icons.length - 60} more`);
  if (r.unresolved.length) {
    l.push('', `${r.unresolved.length} left as they were:`);
    for (const u of r.unresolved)
      l.push(
        `  ${u.name} from ${u.from}: ${u.why}.${u.ideas.length ? ` Ideas: ${u.ideas.join(', ')}.` : ''} (${u.files.slice(0, 3).join(', ')}${u.files.length > 3 ? ', …' : ''})`,
      );
    l.push('  To choose one yourself: --map OldName=our-name');
  }
  if (r.notes.length) {
    l.push('', 'Worth a look:');
    for (const n of r.notes)
      l.push(`  ${n.note} (${n.files.slice(0, 3).join(', ')}${n.files.length > 3 ? ', …' : ''})`);
  }
  if (close.length)
    l.push('', `${close.length} marked "close match" lose a small detail of the old drawing.`);
  if (r.commands.length)
    l.push('', r.wrote ? 'Then run:' : 'After applying it, run:', ...r.commands.map((c) => `  ${c}`));
  return l.join('\n');
}
