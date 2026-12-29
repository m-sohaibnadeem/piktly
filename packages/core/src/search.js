// Search and name resolution for Piktly. Zero dependencies, runs anywhere.
import { INDEX, ALIASES } from './search-index.js';

const STOP = new Set('a an the go icon icons for of to with and or in on my svg glyph symbol ui'.split(' '));
// Words that name a widget, not an idea ("button", "menu"). They count for little next to other words.
const WEAK = new Set('button btn field input row item dialog modal page screen tab tabs action cta control widget section card panel form menu dropdown toggle link bar badge'.split(' '));
// What a plain word means in an interface when it is the whole query.
const MEANS = {
  back: 'arrow-left', left: 'arrow-left', right: 'arrow-right', up: 'arrow-up', down: 'arrow-down',
  arrow: 'arrow-right', chart: 'chart-bar', graph: 'chart-line', website: 'globe', rotate: 'rotate-cw', control: 'sliders', controls: 'sliders', new: 'plus', create: 'plus',
  out: 'log-out', contact: 'user-square', customer: 'user', customers: 'users', face: 'smile', handle: 'grip-vertical', support: 'headset',
};
const words = (s) => String(s).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const stem = (w) => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y'
  : w.length > 5 && w.endsWith('ing') ? w.slice(0, -3)
  : w.length > 4 && w.endsWith('ed') ? w.slice(0, -2)
  : w.length > 3 && w.endsWith('es') && /(sh|ch|x|ss)es$/.test(w) ? w.slice(0, -2)
  : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

function near(a, b) { // word a, typed token b: edit distance ≤ 1
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (Math.min(la, lb) < 5) return la >= 4 && lb === la + 1 && b.startsWith(a); // "gearz" → gear, not "sort" → sport
  let i = 0, j = 0, edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
  }
  return edits + (la - i) + (lb - j) <= 1;
}

const ALIAS_BY_TARGET = {};
for (const [a, t] of Object.entries(ALIASES)) (ALIAS_BY_TARGET[t] ??= []).push(a);

// One record per icon, with each kind of word kept apart so a name hit outranks a tag hit.
const RECORDS = INDEX.map(([name, aliases, tags, categories, base]) => {
  const parts = name.split('-');
  const al = aliases ? aliases.split(' ') : [];
  // A modifier part such as "plus" or "off" also answers to that icon's aliases ("add").
  const partAliases = parts.flatMap((p) => ALIAS_BY_TARGET[p] || []);
  // A one-word alias ("gear") means the icon; one word of a longer alias ("power-settings-new") only hints at it.
  const whole = new Set([...al, ...partAliases].filter((a) => !a.includes('-')));
  return {
    name, parts, aliases: al, base: base || null,
    aliasWhole: whole, aliasWords: new Set([...al, ...partAliases].flatMap(words)),
    tags: new Set((tags ? tags.split(' ') : []).flatMap(words)),
    cats: new Set(categories.split('|').flatMap(words)),
    categories: categories.split('|'),
    tagList: tags ? tags.split(' ') : [],
  };
});
const BY_NAME = new Map(RECORDS.map((r) => [r.name, r]));
// Names with digits lose their hyphens as component names: Grid3x3Icon is grid-3x3.
const BY_COMPACT = new Map(RECORDS.map((r) => [r.name.replaceAll('-', ''), r.name]));

/** Every icon name. */
export const iconNames = RECORDS.map((r) => r.name);
/** alias → icon name, e.g. { gear: 'settings', 'trash-2': 'trash' }. */
export const aliases = ALIASES;

function tokenScore(t, r) {
  const s = stem(t);
  let best = 0; const hit = (v) => { if (v > best) best = v; };
  r.parts.forEach((p, i) => { if (p === t) hit(i === 0 ? 36 : 32); else if (stem(p) === s) hit(28); else if (t.length >= 3 && p.startsWith(t)) hit(12); else if (near(p, t)) hit(10); });
  if (r.aliasWhole.has(t)) hit(26); else if (r.aliasWhole.has(s)) hit(22); else if (r.aliasWords.has(t) || r.aliasWords.has(s)) hit(14);
  if (r.tags.has(t)) hit(22); else if (r.tags.has(s)) hit(19);
  if (best < 12) for (const w of r.aliasWords) if ((t.length >= 3 && w.startsWith(t)) || near(w, t)) { hit(9); break; }
  if (best < 12) for (const w of r.tags) if ((t.length >= 3 && w.startsWith(t)) || near(w, t)) { hit(8); break; }
  if (r.cats.has(t) || r.cats.has(s)) hit(7);
  return best;
}

/**
 * Find icons for a word, a phrase or a UI intent: "gear", "delete user", "dark mode toggle".
 * Ranks by name, then aliases, then tags, then categories; tolerates plurals and one typo.
 * @param {string} query
 * @param {{ limit?: number, category?: string, includeVariants?: boolean, cutoff?: number }} [opts] cutoff: drop hits below this share of the best score (default 0.2; 0 keeps all)
 * @returns {{ name: string, score: number, category: string, categories: string[], tags: string[], aliases: string[], base: string | null }[]}
 */
export function searchIcons(query, opts = {}) {
  const { limit = 20, category, includeVariants = true, cutoff = 0.2 } = opts;
  const raw = words(query);
  const toks = raw.filter((w) => !STOP.has(w));
  const tokens = toks.length ? toks : raw;
  if (!tokens.length) return [];
  const joined = tokens.join('-');
  const exact = BY_NAME.has(joined) ? joined : ALIASES[joined] || null;
  const ideas = tokens.length > 1 ? tokens.filter((t) => !WEAK.has(t)) : tokens;
  const means = !BY_NAME.has(joined) && ideas.length === 1 && Object.hasOwn(MEANS, ideas[0]) ? MEANS[ideas[0]] : null;
  const cat = category && category.toLowerCase();
  // In a UI phrase the first idea usually leads ("filter list", "share link"); widget words count little.
  const weight = (t, i = tokens.indexOf(t)) => (tokens.length > 1 && WEAK.has(t) && tokens.some((x) => !WEAK.has(x)) ? 0.3 : i === 0 && tokens.length > 1 ? 1.15 : 1);
  const total = tokens.reduce((n, t) => n + weight(t), 0);
  const out = [];
  for (const r of RECORDS) {
    if (cat && !r.categories.some((c) => c.toLowerCase() === cat)) continue;
    if (!includeVariants && r.base) continue;
    let sum = 0, matched = 0;
    let strong = 0;
    for (const t of tokens) { const w = weight(t); const v = tokenScore(t, r); if (v) { sum += v * w; matched += w; if (w >= 1) strong++; } }
    if (!matched && r.name !== exact && r.name !== means) continue;
    if (!strong && total > tokens.length * 0.3 + 1e-9 && r.name !== exact && r.name !== means) continue; // only "button" matched in "checkout button"
    let score = sum * (matched / total) ** 2;
    const covered = r.parts.filter((p) => tokens.some((t) => t === p || stem(t) === stem(p) || (ALIAS_BY_TARGET[p] || []).some((a) => words(a).includes(t)))).length;
    if (covered === r.parts.length) score += 18; // every part of the name was asked for
    else if (r.base) score *= 0.55; // a variant ("user-plus") only wins when its badge was asked for
    if (r.name === means) score += 90;
    if (r.name === exact) score += 120;
    else if (r.aliases.includes(joined)) score += 90;
    if (score > 0) out.push({ r, score });
  }
  out.sort((a, b) => b.score - a.score || a.r.name.length - b.r.name.length || (a.r.name < b.r.name ? -1 : 1));
  const floor = out.length ? out[0].score * cutoff : 0; // drop the long tail of weak matches
  return out.filter((o) => o.score >= floor).slice(0, limit).map(({ r, score }) => ({
    name: r.name, score: Math.round(score), category: r.categories[0], categories: r.categories,
    tags: r.tagList, aliases: r.aliases, base: r.base,
  }));
}

/**
 * Turn whatever an agent or a person typed into a real icon name, or null.
 * Accepts kebab names, aliases, component names and common prefixes:
 * "settings", "gear", "SettingsIcon", "GearIcon", "lucide:cog", "fa-gear", "PiktlyIcons.settings", "trash_2".
 * @param {string} input
 * @returns {string | null}
 */
export function resolveIcon(input) {
  if (!input) return null;
  let s = String(input).trim();
  if (BY_NAME.has(s)) return s;
  s = s.replace(/^(?:@?[\w-]+\/)?(?:lucide|heroicons|fa[srbld]?|fa-(?:solid|regular|light|thin|duotone)|mdi|tabler|bi|piktly|icon)[:/._-]/i, '');
  s = s.replace(/^PiktlyIcons\w*\./, '').replace(/^\./, '');
  s = s.replace(/(?<=[A-Za-z0-9])Icon$/, '').replace(/^Icon(?=[A-Z])/, '');
  const kebab = s.replace(/([a-z])([A-Z0-9])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').replace(/[\s_.]+/g, '-').toLowerCase().replace(/-+/g, '-').replace(/^-|-$/g, '');
  for (const k of [kebab, kebab.replace(/-(outline|solid|line|regular|fill|filled|light|thin|bold|duotone)$/, ''), kebab.replace(/(\D)-?(\d)$/, '$1-$2')]) {
    if (BY_NAME.has(k)) return k;
    if (ALIASES[k]) return ALIASES[k];
  }
  return (/\d/.test(kebab) && BY_COMPACT.get(kebab.replaceAll('-', ''))) || null;
}

/** Closest real names for a name that does not exist, for "did you mean" messages. */
export function suggestIcons(input, limit = 5) {
  const hit = resolveIcon(input);
  if (hit) return [hit];
  const words = String(input).replace(/Icon$/, '').replace(/([a-z])([A-Z0-9])/g, '$1-$2');
  // A misspelt name first ("arrow-rigt"), then icons with that meaning.
  const key = words.toLowerCase().replace(/[\s_]+/g, '-'), near = [];
  const most = key.length < 4 ? 0 : key.length < 8 ? 1 : 2;
  if (most) for (const [n, to] of [...[...BY_NAME.keys()].map((n) => [n, n]), ...Object.entries(ALIASES)]) {
    if (Math.abs(n.length - key.length) > most) continue;
    const d = distance(key, n, most);
    if (d <= most) near.push([d + (n === to ? 0 : 0.5), to]);
  }
  near.sort((a, b) => a[0] - b[0]);
  return [...new Set([...near.map((x) => x[1]), ...searchIcons(words, { limit }).map((r) => r.name)])].slice(0, limit);
}

/** Letters to add, drop, change or swap to turn a into b; stops counting past `most`. */
function distance(a, b, most) {
  let prev2 = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
      if (row[j] < low) low = row[j];
    }
    if (low > most) return most + 1;
    prev2 = prev; prev = row;
  }
  return prev[b.length];
}

/** Look up one icon's metadata by name or alias. */
export function iconInfo(input) {
  const name = resolveIcon(input);
  if (!name) return null;
  const r = BY_NAME.get(name);
  return { name, category: r.categories[0], categories: r.categories, tags: r.tagList, aliases: r.aliases, base: r.base };
}
