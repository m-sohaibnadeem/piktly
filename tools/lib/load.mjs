// Load every icon source and normalise to one model.
import fs from 'node:fs';
import path from 'node:path';
import { parseElements, nudgeElements, softenElements } from './geom.mjs';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SRC = path.join(ROOT, 'icons/src');

export const ROLE_FLAGS = { s: 1, t: 2, f: 4, x: 8, a: 16, g: 32, k: 64, o: 128, w: 256 };

export async function loadIcons() {
  const files = fs
    .readdirSync(SRC)
    .filter((f) => f.endsWith('.mjs'))
    .sort();
  const icons = [];
  const seen = new Set();
  for (const f of files) {
    const mod = await import(path.join(SRC, f));
    for (const [name, def] of Object.entries(mod.default)) {
      if (seen.has(name)) throw new Error('Duplicate icon: ' + name);
      if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) throw new Error('Bad icon name: ' + name);
      seen.add(name);
      let els;
      try {
        els = parseElements(def.svg);
        if (def.nudge) nudgeElements(els, def.nudge);
        for (const e of els) e.raw = e.d;
        if (!def.sharp) softenElements(els);
      } catch (e) {
        throw new Error(`${name}: ${e.message}`);
      }
      icons.push({
        name,
        category: def.category || mod.category,
        file: f,
        tags: (def.tags || '').split(/\s+/).filter(Boolean),
        anim: def.anim || 'pop',
        computed: !!def.computed,
        optical: !!def.optical,
        els,
        base: def.base || null,
      });
    }
  }
  // categories: primary first, then secondary listings, then those of a modifier's base icon
  const tax = (await import(path.join(ROOT, 'icons/taxonomy.mjs'))).default;
  const extra = {};
  for (const [cat, names] of Object.entries(tax))
    for (const n of names.split(/\s+/).filter(Boolean)) {
      if (!seen.has(n)) throw new Error(`taxonomy: ${cat} lists unknown icon ${n}`);
      (extra[n] ??= []).push(cat);
    }
  const byName = Object.fromEntries(icons.map((ic) => [ic.name, ic]));
  const cats = (ic) => [
    ...new Set([ic.category, ...(extra[ic.name] || []), ...(ic.base ? cats(byName[ic.base]) : [])]),
  ];
  for (const ic of icons) ic.categories = cats(ic);
  // aliases: other names for the same icon (icons/aliases.mjs)
  const { aliasMap } = await import(path.join(ROOT, 'icons/aliases.mjs'));
  const { map, errors } = aliasMap(icons.map((ic) => ic.name));
  if (errors.length) throw new Error('aliases:\n  ' + errors.join('\n  '));
  for (const ic of icons) ic.aliases = [];
  for (const [a, t] of Object.entries(map)) byName[t].aliases.push(a);
  icons.aliases = map;
  return icons;
}
