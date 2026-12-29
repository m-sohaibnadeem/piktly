import { toSvg } from '@piktly/core/runtime';
import * as root from '../../../package.json';
import { iconInfo, iconNames, searchIcons } from '@piktly/core/search';
import type { IconName } from '@piktly/react/dynamic';
import { codeFor, type Colors, type Tab } from '@/code';
import { ICONS, type Variant } from '@/icons';

export { LAYERED, TABS, pascal, type Colors, type Tab } from '@/code';
export type { Variant };
export type Meta = {
  name: IconName;
  category: string;
  categories: string[];
  tags: string[];
  aliases: string[];
  base: string | null;
  animation: string;
};

export const META = iconNames.map((n) => ({
  ...iconInfo(n)!,
  animation: ICONS[n].a.split('@')[0],
})) as Meta[];
export const BY_NAME = new Map<string, Meta>(META.map((m) => [m.name, m]));
/** Primary categories, in library order: the "All" view groups by these. */
export const PRIMARY = [...new Set(META.map((m) => m.category))];
/** Every category an icon belongs to, A to Z: the filter list. */
export const CATEGORIES = [...new Set(META.flatMap((m) => m.categories))].sort((a, b) => a.localeCompare(b));
export const COUNTS: Record<string, number> = Object.fromEntries(
  CATEGORIES.map((c) => [c, META.filter((m) => m.categories.includes(c)).length]),
);
export const VARIANTS: [Variant, string][] = [
  ['thin', 'Thin'],
  ['light', 'Light'],
  ['line', 'Line'],
  ['bold', 'Bold'],
  ['sharp', 'Sharp'],
  ['twotone', 'Two-tone'],
  ['duotone', 'Duotone'],
  ['solid', 'Solid'],
  ['sharp-solid', 'Sharp Solid'],
  ['bulk', 'Bulk'],
];
/** Filled styles: stroke weight does not apply. */
export const FLAT = new Set<Variant>(['solid', 'sharp-solid', 'bulk']);
export type IconColor = 'green' | 'ink' | 'custom';
/** Duotone tint strength with custom colours (the CSS uses the same). */
export const CUSTOM_OPACITY = 0.5;

// The library's own search, best match first, then plain substring matches while somebody is typing.
export function find(q: string): Meta[] {
  const s = q.toLowerCase().trim();
  if (!s) return META;
  const out = new Set<Meta>(searchIcons(s, { limit: 2000, cutoff: 0.15 }).map((r) => BY_NAME.get(r.name)!));
  for (const m of META)
    if (
      m.name.includes(s) ||
      m.tags.some((t) => t.startsWith(s)) ||
      m.aliases.some((a) => a.startsWith(s)) ||
      (s.length > 2 &&
        m.categories.some((c) =>
          c
            .toLowerCase()
            .split(' ')
            .some((w) => w.startsWith(s)),
        ))
    )
      out.add(m);
  return [...out];
}

/** The rest of an icon's family (user, user-plus, user-check…), then icons that share its tags. */
export function related(m: Meta, limit = 14): Meta[] {
  const root = m.base ?? m.name;
  const tags = new Set([...m.tags, ...m.name.split('-')]);
  return META.map((o) => {
    if (o === m) return { o, n: 0 };
    let n = o.name === root ? 100 : o.base === root ? 50 : 0;
    for (const t of o.tags) if (tags.has(t)) n += 3;
    for (const t of o.name.split('-')) if (tags.has(t)) n += 3;
    if (n && o.category === m.category) n += 1;
    if (o.base && n < 50) n = 0;
    return { o, n };
  })
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n)
    .slice(0, limit)
    .map((x) => x.o);
}

export function snippets(name: IconName, v: Variant, colors: Colors = null): Record<Tab, string> {
  return codeFor(name, ICONS[name].a, v, svgOf(name, v, colors), colors);
}

/** Set to true once the packages are on npm: the site stops saying they are not. */
export const PUBLISHED: boolean = false;
export const INSTALL = 'npm i @piktly/react';

/** One recognisable icon per category, for the sidebar. Falls back to the first member. */
const REP_PICK: Record<string, string> = {
  Accessibility: 'accessibility',
  'Alerts & Notifications': 'bell',
  Animals: 'paw',
  Arrows: 'arrow-right',
  Buildings: 'building',
  Business: 'briefcase',
  'Charts & Diagrams': 'chart-pie',
  'Clothing & Fashion': 'shirt',
  Coding: 'code',
  Commerce: 'shopping-cart',
  Communication: 'message',
  Connectivity: 'wifi',
  Construction: 'hard-hat',
  'Creative & Dev': 'sparkles',
  Design: 'palette',
  Devices: 'smartphone',
  Editing: 'edit',
  Education: 'graduation-cap',
  Emoji: 'smile',
  Energy: 'zap',
  Files: 'file',
  'Food & Drink': 'coffee',
  'Games & Sports': 'gamepad',
  'Hands & Gestures': 'hand',
  'Holidays & Celebration': 'party-popper',
  Household: 'sofa',
  Interface: 'settings',
  Logistics: 'truck',
  'Maps & Location': 'map-pin',
  Mathematics: 'sigma',
  Media: 'play',
  'Medical & Health': 'heart-pulse',
  Money: 'coin',
  'Music & Audio': 'music',
  'People & Status': 'user',
  'Photos & Images': 'image',
  'Science & Space': 'planet',
  Security: 'shield',
  Shapes: 'shapes',
  Shopping: 'shopping-bag',
  Social: 'share',
  Spinners: 'loader',
  'Text Formatting': 'type',
  Time: 'clock',
  'Toggles & Controls': 'toggle-right',
  Transportation: 'car',
  'Travel & Places': 'plane',
  'Weather & Nature': 'sun',
  Writing: 'pen',
};
export const REP = Object.fromEntries(
  CATEGORIES.map((c) => {
    const pick = REP_PICK[c] as IconName | undefined;
    return [c, pick && ICONS[pick] ? pick : META.find((m) => m.categories.includes(c))!.name];
  }),
) as Record<string, IconName>;

export function svgOf(name: IconName, v: Variant, colors: Colors = null, size = 24) {
  return toSvg(ICONS[name], {
    variant: v,
    size,
    optical: false,
    plain: true,
    uid: 'pk-' + name,
    ...(colors
      ? { primary: colors.primary, secondary: colors.secondary, secondaryOpacity: CUSTOM_OPACITY }
      : {}),
  });
}

export const GITHUB = root.repository;
export const COUNT = META.length;
export const VARIANT_LABEL = Object.fromEntries(VARIANTS) as Record<Variant, string>;
