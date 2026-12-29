// Shared by the MCP server and the CLI: search results, code for every platform, raw SVG and setup guides.
import { FLUTTER, SWIFT } from './links.js';
import { createRequire } from 'node:module';
import { searchIcons, resolveIcon, suggestIcons, iconInfo, iconNames } from '@piktly/core/search';
import { icons } from '@piktly/core/all';
import { toSvg, VARIANTS } from '@piktly/core/runtime';
import { loadStyle, newStyle, styleText, detectFramework, STYLE_FILE } from './project.js';
import { KITS, findKit } from './kits.js';

const require = createRequire(import.meta.url);
export const VERSION = require('./package.json').version;
export const META = require('@piktly/core/meta.json');

export const FRAMEWORKS = ['react', 'vue', 'svelte', 'web', 'html', 'font', 'flutter', 'swift', 'svg'];
export { VARIANTS, KITS, findKit, loadStyle, newStyle, styleText, detectFramework, STYLE_FILE };
// Styles drawn in two layers, and the core style SwiftUI uses in place of one it does not ship.
const LAYERED = { duotone: 'PiktlyIconsDuotone', twotone: 'PiktlyIconsTwotone', bulk: 'PiktlyIconsBulk' };
const SWIFT_STYLE = { sharp: null, twotone: null, 'sharp-solid': 'solid', bulk: 'duotone' };
export { searchIcons, resolveIcon, suggestIcons, iconInfo, iconNames };

const pascal = (n) =>
  n
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
const camel = (n) => {
  const p = pascal(n);
  return p[0].toLowerCase() + p.slice(1);
};
const DART_RESERVED = new Set(
  'abstract as assert async await break case catch class const continue covariant default deferred do dynamic else enum export extends extension external factory false final finally for Function get hide if implements import in interface is late library mixin new null on operator part required rethrow return set show static super switch sync this throw true try typedef var void while with yield'.split(
    ' ',
  ),
);
const SWIFT_RESERVED = new Set(
  'associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case continue default defer do else fallthrough for guard if in repeat return switch where while as Any catch false is nil super self Self throw throws true try'.split(
    ' ',
  ),
);

/** Identifier of an icon in each platform. */
export function ids(name) {
  const c = camel(name);
  return {
    react: pascal(name) + 'Icon',
    vue: pascal(name) + 'Icon',
    svelte: pascal(name) + 'Icon',
    flutter: DART_RESERVED.has(c) ? c + 'Icon' : c,
    swift: SWIFT_RESERVED.has(c) ? '`' + c + '`' : c,
    web: name,
    html: `pk-${name}`,
    font: VARIANTS.includes(name) ? `pkf-${name}-icon` : `pkf-${name}`,
    svg: `${name}.svg`,
  };
}

export const INSTALL = {
  react: 'npm i @piktly/react',
  vue: 'npm i @piktly/vue',
  svelte: 'npm i @piktly/svelte',
  web: 'npm i @piktly/web',
  html: 'npm i @piktly/web',
  font: 'npm i @piktly/web',
  flutter: FLUTTER,
  swift: SWIFT,
  svg: 'npm i @piktly/web   # files in node_modules/@piktly/web/svg/<style>/<name>.svg',
};

const FLUTTER_CLASS = {
  thin: 'PiktlyIconsThin',
  light: 'PiktlyIconsLight',
  line: 'PiktlyIcons',
  bold: 'PiktlyIconsBold',
  solid: 'PiktlyIconsSolid',
  sharp: 'PiktlyIconsSharp',
  'sharp-solid': 'PiktlyIconsSharpSolid',
};

/** Import line and usage snippet for several icons at once. */
export function code(names, framework = 'react', { variant, active, size } = {}) {
  const fw = FRAMEWORKS.includes(framework) ? framework : 'react';
  const v = variant && variant !== 'line' ? variant : null;
  const on = active && active !== (variant || 'line') ? active : null;
  const list = names.map((n) => ({ n, id: ids(n) }));
  const sz = size ?? 20;
  switch (fw) {
    case 'react':
    case 'svelte': {
      const pkg = `@piktly/${fw}`;
      return {
        install: INSTALL[fw],
        imports: `import { ${list.map((x) => x.id.react).join(', ')} } from '${pkg}';`,
        usage: list
          .map(
            (x) =>
              `<${x.id.react}${v ? ` variant="${v}"` : ''}${on ? ` activeVariant="${on}"` : ''} size={${sz}} />`,
          )
          .join('\n'),
      };
    }
    case 'vue':
      return {
        install: INSTALL.vue,
        imports: `import { ${list.map((x) => x.id.vue).join(', ')} } from '@piktly/vue';`,
        usage: list
          .map(
            (x) =>
              `<${x.id.vue}${v ? ` variant="${v}"` : ''}${on ? ` active-variant="${on}"` : ''} :size="${sz}" />`,
          )
          .join('\n'),
      };
    case 'web':
      return {
        install: INSTALL.web,
        imports: `import '@piktly/web'; // registers <piktly-icon>`,
        usage: list
          .map(
            (x) =>
              `<piktly-icon name="${x.n}"${v ? ` variant="${v}"` : ''}${on ? ` active-variant="${on}"` : ''} size="${sz}"></piktly-icon>`,
          )
          .join('\n'),
      };
    case 'html':
      return {
        install: INSTALL.html,
        imports: `<!-- inline node_modules/@piktly/web/dist/sprite-${v || 'line'}.svg once in <body> -->`,
        usage: list
          .map((x) => `<svg width="${sz}" height="${sz}" aria-hidden="true"><use href="#pk-${x.n}"/></svg>`)
          .join('\n'),
      };
    case 'font':
      return {
        install: INSTALL.font,
        imports: `<link rel="stylesheet" href="node_modules/@piktly/web/dist/piktly-font.css">`,
        usage: list
          .map((x) => `<i class="pkf${v ? '-' + v : ''} ${x.id.font}" aria-hidden="true"></i>`)
          .join('\n'),
      };
    case 'flutter':
      return {
        install: INSTALL.flutter,
        imports: `import 'package:piktly/piktly.dart';`,
        usage: list
          .map((x) =>
            LAYERED[v]
              ? `PiktlyDuotoneIcon(${LAYERED[v]}.${x.id.flutter}, size: ${sz})`
              : `Icon(${FLUTTER_CLASS[v || 'line']}.${x.id.flutter}, size: ${sz})`,
          )
          .join('\n'),
      };
    case 'swift': {
      const sv = v in SWIFT_STYLE ? SWIFT_STYLE[v] : v;
      const note =
        v in SWIFT_STYLE
          ? `// SwiftUI ships thin, light, line, bold, solid and duotone; this is ${sv || 'line'}, the closest to ${v}\n`
          : '';
      return {
        install: INSTALL.swift,
        imports: 'import Piktly',
        usage:
          note +
          list
            .map((x) =>
              sv === 'duotone'
                ? `PiktlyDuotoneImage(.${x.id.swift}).frame(width: ${sz}, height: ${sz})`
                : `Image(piktly: .${x.id.swift}${sv ? `, style: .${sv}` : ''})`,
            )
            .join('\n'),
      };
    }
    case 'svg':
      return {
        install: INSTALL.svg,
        imports: '',
        usage: list.map((x) => svg(x.n, { variant, size: sz })).join('\n'),
      };
  }
}

/** Standalone SVG markup (currentColor, no runtime needed). */
export function svg(name, { variant = 'line', size = 24, color } = {}) {
  const n = resolveIcon(name);
  if (!n) return null;
  return toSvg(icons[n], { variant, size, plain: true, primary: color, secondary: color });
}

/** Search result rows enriched with the component name for one framework. */
export function results(query, { limit = 12, category, framework = 'react', includeVariants = true } = {}) {
  return searchIcons(query, { limit, category, includeVariants }).map((r) => ({
    name: r.name,
    component: ids(r.name)[framework] ?? ids(r.name).react,
    category: r.category,
    aliases: r.aliases.slice(0, 6),
    tags: r.tags,
    variantOf: r.base,
    score: r.score,
  }));
}

/** The size a project uses for a plain icon: 20 when it is one of its sizes, else the nearest to it. */
const usualSize = (st) =>
  st ? st.sizes.reduce((a, b) => (Math.abs(b - 20) < Math.abs(a - 20) ? b : a)) : undefined;

/** One best icon per UI need, with runners-up. A project's own names come first, then its style and sizes. */
export function pick(needs, { framework = 'react', style = null } = {}) {
  const rows = needs.map((need) => {
    const chosen = style?.icons?.[need.toLowerCase().trim()];
    const exact = chosen || resolveIcon(need);
    const hits = searchIcons(need, { limit: 4 });
    const best = exact || hits[0]?.name || null;
    return {
      need,
      icon: best,
      component: best ? ids(best)[framework] : null,
      ...(chosen ? { fromProject: true } : {}),
      alternatives: chosen
        ? []
        : hits
            .map((h) => h.name)
            .filter((n) => n !== best)
            .slice(0, 3),
    };
  });
  const found = [...new Set(rows.map((r) => r.icon).filter(Boolean))];
  return {
    picks: rows,
    code: found.length ? code(found, framework, { variant: style?.style, size: usualSize(style) }) : null,
  };
}

/** A ready-made icon list for a screen, in the project's style. */
export function kit(query, { framework = 'react', style = null } = {}) {
  const id = findKit(query);
  if (!id) return null;
  const k = KITS[id];
  const icons = k.icons.map(({ use, icon }) => {
    const n = style?.icons?.[use.toLowerCase()] || icon;
    return { use, icon: n, component: ids(n)[framework] };
  });
  const names = [...new Set(icons.map((i) => i.icon))];
  const variant = k.style === 'accent' ? style?.accent || 'duotone' : style?.style;
  const size = k.style === 'accent' ? 32 : k.pair ? 24 : usualSize(style);
  const c = code(names, framework, { variant, size });
  // On the web one icon carries both styles; elsewhere the selected tab gets its own.
  const active = style?.active || 'solid';
  const reacts = ['react', 'vue', 'svelte', 'web'].includes(framework);
  const pair = k.pair
    ? code(names.slice(0, 1), framework, reacts ? { variant, active, size } : { variant: active, size }).usage
    : null;
  return {
    id,
    title: k.title,
    about: k.about,
    icons,
    code: {
      install: c.install,
      imports: c.imports,
      example: c.usage.split('\n')[0],
      ...(pair
        ? {
            selected: pair,
            ...(reacts
              ? { note: 'This icon changes style by itself while its tab or button is selected.' }
              : {}),
          }
        : {}),
    },
  };
}
export const kitList = () =>
  Object.entries(KITS).map(([id, k]) => ({ id, title: k.title, about: k.about, icons: k.icons.length }));
export function kitText(k) {
  const w = Math.max(...k.icons.map((i) => i.use.length));
  return `${k.title}: ${k.about}. ${k.icons.length} icons; delete what the screen does not need.\n\n${k.icons.map((i) => `  ${i.use.padEnd(w)}  ${i.icon}`).join('\n')}\n\n${k.code.install}\n\n${k.code.imports}\n\n${k.code.example}${k.code.selected ? `\n${k.code.selected}   ${k.code.note ? 'changes style while its tab or button is selected' : 'selected'}` : ''}`;
}
/** The project's style in words, or how to choose one. */
export function styleSummary(project) {
  if (!project)
    return `No ${STYLE_FILE} in this project. Pick one style for it and save the file, so every screen matches.`;
  const s = project.style;
  const own = Object.entries(s.icons).map(([u, n]) => `${u} → ${n}`);
  return `Project style (${project.file}):\n  resting: ${s.style}\n  selected: ${s.active}\n  large accents and empty states: ${s.accent}\n  sizes: ${s.sizes.join(', ')}${s.framework ? `\n  framework: ${s.framework}` : ''}${own.length ? `\n  this project's names: ${own.join(', ')}` : ''}${project.problems.length ? `\n\nFix in the file:\n${project.problems.map((p) => `  ${p}`).join('\n')}` : ''}`;
}

/** Categories with counts and a few members. */
export function categories() {
  const m = new Map();
  for (const ic of META)
    for (const c of ic.categories) {
      const e = m.get(c) || { name: c, count: 0, examples: [] };
      e.count++;
      if (!ic.base && e.examples.length < 8) e.examples.push(ic.name);
      m.set(c, e);
    }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export function inCategory(cat) {
  const c = String(cat).toLowerCase();
  return META.filter((ic) => ic.categories.some((x) => x.toLowerCase() === c)).map((ic) => ic.name);
}

export function guide(framework = 'react') {
  const c = code(['settings', 'bell'], framework);
  return `# Piktly — ${framework}

${META.length} icons in ${VARIANTS.length} styles (${VARIANTS.join(', ')}) drawn on one 24px grid.

Install:
  ${c.install}

Use:
  ${c.imports}
  ${c.usage.split('\n').join('\n  ')}

Rules that keep code correct:
- Icon names are kebab-case ("arrow-right"). Components are PascalCase + "Icon" (ArrowRightIcon); Flutter and Swift use camelCase (PiktlyIcons.arrowRight, .arrowRight).
- Common names from other icon sets work as aliases: GearIcon and CogIcon are SettingsIcon, TrashCanIcon is TrashIcon, XMarkIcon is XIcon.
- Props everywhere: variant (${VARIANTS.map((v) => `'${v}'`).join('|')}, default 'line'), size (px or CSS, default 1em), weight (stroke), primary/secondary colours (default currentColor), animate ('hover'|'loop'|'mount'|'click'), title (accessible label; without it the icon is aria-hidden).
- For toggles, tabs, navigation and radios on the web, write the icon once with activeVariant="solid" (active-variant in Vue and HTML). It fills while its control is on, read from aria-pressed, aria-selected, aria-checked, aria-current or data-state. Do not switch variant or icon by hand.
- Icons inherit text colour, so style them with the parent's colour class.
- Badged variants exist as their own icons: user-plus, file-circle-alert, wifi-off, bell-off, check-circle.
- Do not guess a name: search first (search_icons), or check with get_icon, which suggests the closest names.
`;
}
