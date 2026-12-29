// Ready-to-paste code for one icon. Kept free of the icon data, so the icon pages can use it too.
import type { Variant } from '@/icons';

/** Styles drawn in two layers, so they take a secondary colour. */
export const LAYERED: Partial<Record<Variant, string>> = {
  duotone: 'PiktlyIconsDuotone',
  twotone: 'PiktlyIconsTwotone',
  bulk: 'PiktlyIconsBulk',
};
/** SwiftUI ships six styles; the others fall back to the closest. */
const SWIFT: Partial<Record<Variant, Variant>> = {
  sharp: 'line',
  twotone: 'line',
  'sharp-solid': 'solid',
  bulk: 'duotone',
};
/** Literal colours to bake into copied code and SVG (custom colour only). */
export type Colors = { primary: string; secondary: string } | null;

export const pascal = (n: string) =>
  n
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
const camel = (n: string) => {
  const p = pascal(n);
  return p[0].toLowerCase() + p.slice(1);
};

export const TABS = [
  ['react', 'React'],
  ['vue', 'Vue'],
  ['svelte', 'Svelte'],
  ['web', 'Web'],
  ['flutter', 'Flutter'],
  ['swift', 'SwiftUI'],
  ['svg', 'SVG'],
] as const;
export type Tab = (typeof TABS)[number][0];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dartColor = (h: string) => `Color(0xFF${h.slice(1).toUpperCase()})`;
const swiftColor = (h: string) => {
  const [r, g, b] = rgb(h).map((x) => +(x / 255).toFixed(3));
  return `Color(red: ${r}, green: ${g}, blue: ${b})`;
};

/** `anim` is the icon's own animation, `svg` its plain drawing in this style. */
export function codeFor(
  name: string,
  anim: string,
  v: Variant,
  svg: string,
  colors: Colors = null,
): Record<Tab, string> {
  const C = pascal(name) + 'Icon';
  const a = anim.split('@')[0];
  const duo = v in LAYERED;
  const sv = SWIFT[v] ?? v;
  const cp = colors ? ` primary="${colors.primary}"${duo ? ` secondary="${colors.secondary}"` : ''}` : '';
  const vp = (v === 'line' ? '' : ` variant="${v}"`) + cp;
  const dart = duo
    ? `PiktlyDuotoneIcon(${LAYERED[v]}.${camel(name)}, color: ${colors ? dartColor(colors.primary) : 'indigo'}, secondaryColor: ${colors ? dartColor(colors.secondary) : 'blue'})`
    : `Icon(${v === 'line' ? 'PiktlyIcons' : 'PiktlyIcons' + pascal(v)}.${camel(name)}, size: 24${colors ? `, color: ${dartColor(colors.primary)}` : ''})`;
  const swiftCase = name === 'repeat' ? '`repeat`' : camel(name);
  const swift =
    sv === 'duotone'
      ? `PiktlyDuotoneImage(.${swiftCase}, primary: ${colors ? swiftColor(colors.primary) : '.indigo'}, secondary: ${colors ? swiftColor(colors.secondary) : '.blue'})\n    .frame(width: 24, height: 24)`
      : `Image(piktly: .${swiftCase}${sv === 'line' ? '' : `, style: .${sv}`})\n    .foregroundStyle(${colors ? swiftColor(colors.primary) : '.primary'})`;
  const fontCls = v === 'line' ? 'pkf' : `pkf-${v}`;
  const flutterMotion: Record<string, string> = {
    wiggle: 'wiggle',
    beat: 'beat',
    shake: 'shake',
    bounce: 'bounce',
    tilt: 'tilt',
    spin: 'spin',
    turn: 'spin',
    'nudge-right': 'nudgeRight',
    'nudge-up': 'nudgeUp',
  };
  const swiftMotion: Record<string, string> = {
    wiggle: 'wiggle',
    bounce: 'bounce',
    tilt: 'tilt',
    shake: 'shake',
    spin: 'spin',
    turn: 'spin',
  };
  return {
    react: `import { ${C} } from '@piktly/react';\n\n<${C}${vp} size={24} animate="hover" />`,
    vue: `<script setup>\nimport { ${C} } from '@piktly/vue';\n</script>\n\n<${C}${vp} :size="24" animate="hover" />`,
    svelte: `<script>\n  import { ${C} } from '@piktly/svelte';\n</script>\n\n<${C}${vp} size={24} animate="hover" />`,
    web: `<script type="module" src="https://cdn.jsdelivr.net/npm/@piktly/web/dist/piktly-icon.js"></script>\n\n<piktly-icon name="${name}"${vp} animate="hover"></piktly-icon>\n\n<!-- or the icon font -->\n<i class="${fontCls} pkf-${name}${name === 'bold' ? '-icon' : ''}"></i>`,
    flutter: `import 'package:piktly/piktly.dart';\n\nPiktlyAnimated(\n  motion: PiktlyMotion.${flutterMotion[a] || 'pop'},\n  child: ${dart},\n)`,
    swift: `import Piktly\n\n${sv === v ? '' : `// SwiftUI has six styles; ${sv} is the closest\n`}${swift}\n    .piktlyMotion(.${swiftMotion[a] || 'pop'}, trigger: tapped)`,
    svg,
  };
}
