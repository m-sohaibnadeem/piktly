// The project's style file, piktly.json: one icon style, a few sizes and the names this project has settled
// on.
import fs from 'node:fs';
import path from 'node:path';
import { VARIANTS } from '@piktly/core/runtime';
import { resolveIcon, suggestIcons } from '@piktly/core/search';

export const STYLE_FILE = 'piktly.json';
/** The style that marks "selected" next to each resting style. */
export const ACTIVE = {
  thin: 'solid',
  light: 'solid',
  line: 'solid',
  bold: 'solid',
  sharp: 'sharp-solid',
  twotone: 'bulk',
  duotone: 'bulk',
  solid: 'solid',
  'sharp-solid': 'sharp-solid',
  bulk: 'solid',
};
const FRAMEWORKS = ['react', 'vue', 'svelte', 'web', 'html', 'font', 'flutter', 'swift', 'svg'];

export function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

/** Nearest folder at or above `dir` that contains `name`. */
export function findUp(dir, name) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, name))) return d;
    if (d === path.dirname(d)) return null;
  }
}

/** What the project is built with, from its manifest. */
export function detectFramework(dir) {
  const at = findUp(dir, 'package.json');
  const pkg = at && readJson(path.join(at, 'package.json'));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies };
  if (deps.svelte || deps['@sveltejs/kit']) return 'svelte';
  if (deps.vue || deps.nuxt) return 'vue';
  if (deps.react || deps.next || deps['react-dom']) return 'react';
  if (findUp(dir, 'pubspec.yaml')) return 'flutter';
  if (findUp(dir, 'Package.swift')) return 'swift';
  return pkg ? 'web' : null;
}

/** Problems in a style file, as sentences. */
export function validateStyle(s) {
  const out = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [`${STYLE_FILE} must be a JSON object.`];
  if (s.framework !== undefined && !FRAMEWORKS.includes(s.framework))
    out.push(`"framework" is "${s.framework}"; use one of ${FRAMEWORKS.join(', ')}.`);
  for (const k of ['style', 'active', 'accent'])
    if (s[k] !== undefined && !VARIANTS.includes(s[k]))
      out.push(`"${k}" is "${s[k]}"; use one of ${VARIANTS.join(', ')}.`);
  if (
    s.sizes !== undefined &&
    (!Array.isArray(s.sizes) || !s.sizes.length || s.sizes.some((n) => typeof n !== 'number' || !(n > 0)))
  )
    out.push('"sizes" must be a list of pixel sizes, such as [16, 20, 24].');
  if (s.icons !== undefined && (typeof s.icons !== 'object' || s.icons === null || Array.isArray(s.icons)))
    out.push('"icons" must map an idea to an icon name, such as { "delete": "trash" }.');
  else
    for (const [use, name] of Object.entries(s.icons || {}))
      if (typeof name !== 'string' || !resolveIcon(name))
        out.push(
          `"icons.${use}" is "${name}", which is not an icon.${typeof name === 'string' ? ` Closest: ${suggestIcons(name, 3).join(', ') || 'none'}.` : ''}`,
        );
  return out;
}

/** Load the style that applies in `dir`: { dir, file, style, problems } or null when there is none. */
export function loadStyle(dir = process.cwd()) {
  const at = findUp(dir, STYLE_FILE);
  if (!at) return null;
  const file = path.join(at, STYLE_FILE);
  const read = readJson(file),
    usable = read && typeof read === 'object' && !Array.isArray(read),
    raw = usable ? read : {};
  const problems = read === null ? [`${STYLE_FILE} is not valid JSON.`] : validateStyle(read);
  // A broken field is reported and ignored, so one typo does not disable the rest.
  const good = (k) => (VARIANTS.includes(raw[k]) ? raw[k] : undefined);
  const style = {
    framework: FRAMEWORKS.includes(raw.framework) ? raw.framework : undefined,
    style: good('style') || 'line',
  };
  style.active = good('active') || ACTIVE[style.style];
  style.accent = good('accent') || 'duotone';
  style.sizes =
    Array.isArray(raw.sizes) && raw.sizes.length && raw.sizes.every((n) => n > 0) ? raw.sizes : [16, 20, 24];
  style.icons = Object.fromEntries(
    Object.entries((typeof raw.icons === 'object' && raw.icons) || {})
      .map(([k, v]) => [k.toLowerCase().trim(), typeof v === 'string' ? resolveIcon(v) : null])
      .filter(([, v]) => v),
  );
  return { dir: at, file, style, problems };
}

/** A new style file for a project. */
export function newStyle(dir, opts = {}) {
  const style = VARIANTS.includes(opts.style) ? opts.style : 'line';
  return {
    framework: FRAMEWORKS.includes(opts.framework) ? opts.framework : detectFramework(dir) || 'react',
    style,
    active: VARIANTS.includes(opts.active) ? opts.active : ACTIVE[style],
    accent: VARIANTS.includes(opts.accent)
      ? opts.accent
      : style.startsWith('sharp')
        ? 'sharp-solid'
        : 'duotone',
    sizes: opts.sizes?.length ? opts.sizes : [16, 20, 24],
    icons: opts.icons || {},
  };
}
export const styleText = (s) =>
  JSON.stringify(s, null, 2).replace(/\[\s+([\d.,\s]+?)\s+\]/g, (_, l) => `[${l.replace(/\s+/g, ' ')}]`) +
  '\n';
