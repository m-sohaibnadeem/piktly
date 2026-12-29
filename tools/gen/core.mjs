// @piktly/core: icon data modules + runtime + metadata.
import fs from 'node:fs';
import path from 'node:path';
import { write, clean, camel, pascal, HEADER, VERSION } from './util.mjs';

export function genCore(ROOT, icons, compiled) {
  const dir = path.join(ROOT, 'packages/core');
  clean(path.join(dir, 'icons'));
  const idx = [HEADER];
  const dts = [HEADER, "import type { IconData } from './runtime.js';"];
  for (const ic of icons) {
    const r = compiled[ic.name].runtime;
    write(path.join(dir, 'icons', ic.name + '.js'), `${HEADER}export default ${JSON.stringify(r)};\n`);
    write(
      path.join(dir, 'icons', ic.name + '.d.ts'),
      `import type { IconData } from '../runtime.js';\ndeclare const icon: IconData;\nexport default icon;\n`,
    );
    idx.push(`export { default as icon${pascal(ic.name)} } from './icons/${ic.name}.js';`);
    dts.push(`export declare const icon${pascal(ic.name)}: IconData;`);
  }
  idx.push("export * from './runtime.js';");
  dts.push("export * from './runtime.js';");
  write(path.join(dir, 'index.js'), idx.join('\n') + '\n');
  write(path.join(dir, 'index.d.ts'), dts.join('\n') + '\n');
  fs.copyFileSync(path.join(dir, 'src/runtime.js'), path.join(dir, 'runtime.js'));
  // search: name/alias/tag index + the shared ranker
  const index = icons.map((ic) => [
    ic.name,
    ic.aliases.join(' '),
    ic.tags.join(' '),
    ic.categories.join('|'),
    ...(ic.base ? [ic.base] : []),
  ]);
  write(
    path.join(dir, 'search-index.js'),
    `${HEADER}export const INDEX = ${JSON.stringify(index)};\nexport const ALIASES = ${JSON.stringify(icons.aliases)};\n`,
  );
  fs.copyFileSync(path.join(dir, 'src/search.js'), path.join(dir, 'search.js'));
  write(path.join(dir, 'search.d.ts'), SEARCH_DTS);
  write(path.join(dir, 'aliases.json'), JSON.stringify(icons.aliases, null, 1) + '\n');
  write(path.join(dir, 'aliases.js'), `${HEADER}export { ALIASES as aliases } from './search-index.js';\n`);
  write(
    path.join(dir, 'aliases.d.ts'),
    `/** Other names the icons answer to. */\nexport type IconAlias = ${Object.keys(icons.aliases)
      .map((a) => `'${a}'`)
      .join(' | ')};\nexport declare const aliases: Record<IconAlias, string>;\n`,
  );
  write(path.join(dir, 'runtime.d.ts'), RUNTIME_DTS);
  const meta = icons.map((ic) => ({
    name: ic.name,
    category: ic.category,
    categories: ic.categories,
    tags: ic.tags,
    aliases: ic.aliases,
    ...(ic.base ? { base: ic.base } : {}),
    animation: ic.anim,
  }));
  write(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  write(
    path.join(dir, 'all.js'),
    `${HEADER}${icons.map((ic, i) => `import i${i} from './icons/${ic.name}.js';`).join('\n')}\nexport const icons = { ${icons.map((ic, i) => `'${ic.name}': i${i}`).join(', ')} };\n`,
  );
  write(
    path.join(dir, 'all.d.ts'),
    `import type { IconData } from './runtime.js';\nexport declare const icons: Record<${icons.map((i) => `'${i.name}'`).join(' | ')}, IconData>;\n`,
  );
  write(
    path.join(dir, 'package.json'),
    JSON.stringify(
      {
        name: '@piktly/core',
        version: VERSION,
        description: 'Piktly — icon data and framework-agnostic renderer.',
        type: 'module',
        sideEffects: false,
        main: './index.js',
        types: './index.d.ts',
        exports: {
          '.': { types: './index.d.ts', default: './index.js' },
          './runtime': { types: './runtime.d.ts', default: './runtime.js' },
          './all': { types: './all.d.ts', default: './all.js' },
          './search': { types: './search.d.ts', default: './search.js' },
          './aliases': { types: './aliases.d.ts', default: './aliases.js' },
          './icons/*': { types: './icons/*.d.ts', default: './icons/*.js' },
          './meta.json': './meta.json',
          './aliases.json': './aliases.json',
          './llms.txt': './llms.txt',
        },
        files: [
          'index.js',
          'index.d.ts',
          'runtime.js',
          'runtime.d.ts',
          'all.js',
          'all.d.ts',
          'search.js',
          'search.d.ts',
          'search-index.js',
          'aliases.js',
          'aliases.d.ts',
          'icons',
          'meta.json',
          'aliases.json',
          'llms.txt',
          'README.md',
        ],
        license: 'MIT',
        keywords: KEYWORDS,
      },
      null,
      2,
    ) + '\n',
  );
}

export const KEYWORDS = [
  'icons',
  'icon-library',
  'svg-icons',
  'svg',
  'icon-set',
  'duotone',
  'animated-icons',
  'react-icons',
  'vue-icons',
  'svelte-icons',
  'tree-shakable',
  'typescript',
  'mcp',
  'ai-agents',
  'llms-txt',
];

const SEARCH_DTS = `export interface IconHit {
  name: string;
  score: number;
  /** Primary category. */
  category: string;
  categories: string[];
  tags: string[];
  /** Other names this icon answers to (gear and cog for settings). */
  aliases: string[];
  /** For a generated variant such as user-plus, the icon it is built on. */
  base: string | null;
}
/** Every icon name. */
export declare const iconNames: string[];
/** alias → icon name. */
export declare const aliases: Record<string, string>;
/** Ranked search over names, aliases, tags and categories. Accepts words, phrases and UI intents. */
export declare function searchIcons(query: string, opts?: { limit?: number; category?: string; includeVariants?: boolean; /** Drop hits below this share of the best score. Default 0.2. */ cutoff?: number }): IconHit[];
/** Resolve a name, alias, component name or prefixed name ("GearIcon", "lucide:cog") to an icon name. */
export declare function resolveIcon(input: string): string | null;
/** Closest real names for a name that does not exist. */
export declare function suggestIcons(input: string, limit?: number): string[];
/** Metadata for one icon by name or alias. */
export declare function iconInfo(input: string): Omit<IconHit, 'score'> | null;
`;

const RUNTIME_DTS = `export type IconVariant = 'thin' | 'light' | 'line' | 'bold' | 'sharp' | 'twotone' | 'duotone' | 'solid' | 'sharp-solid' | 'bulk';
export type IconAnimate = 'hover' | 'loop' | 'mount' | 'click';
export type IconAnimation =
  | 'pop' | 'beat' | 'wiggle' | 'shake' | 'spin' | 'turn' | 'turn-back' | 'nudge-right' | 'nudge-left' | 'nudge-up'
  | 'nudge-down' | 'nudge-out' | 'bounce' | 'float' | 'tilt' | 'swing' | 'flash' | 'tada' | 'lift' | 'rise' | 'slide'
  | 'slide-back' | 'sweep' | 'draw' | 'blink' | (string & {});
/** Compiled icon: name, stroke elements [d, roleFlags, part?], solid outline, sharp paths (0 = same as l), sharp solid outline, bulk layers [soft, full], default animation. */
export interface IconData { n: string; l: Array<[string, number] | [string, number, string]>; s: string; h: Array<string | 0>; q: string; b: [string, string]; a: string }
export interface IconOptions {
  variant?: IconVariant;
  /** Style shown while the nearest control is pressed, selected, checked or current. */
  activeVariant?: IconVariant;
  /** CSS size (number = px). Default '1em'. */
  size?: number | string;
  /** Stroke weight in icon units (0.5–3). Thin 0.75, Light 1, Line 1.5, Bold 2. Ignored by Solid, Sharp Solid and Bulk. */
  weight?: number;
  /** Adjust stroke weight for the rendered size. Default true. */
  optical?: boolean;
  /** When to play the icon's micro-animation. */
  animate?: IconAnimate;
  /** Override the default animation. Use "preset@part" to target a named part. */
  animation?: IconAnimation;
  primary?: string;
  secondary?: string;
  secondaryOpacity?: number;
  /** Swap the opacities of the two layers (Duotone, Two-tone, Bulk). */
  swap?: boolean;
  /** Accessible label. Without it the icon is decorative (aria-hidden). */
  title?: string;
  class?: string;
  uid?: string;
  /** Literal colours and no runtime attributes (static files). */
  plain?: boolean;
}
export interface IconNode { tag: string; attrs: Record<string, string | number>; children?: IconNode[]; text?: string }
export declare const VARIANTS: IconVariant[];
export declare const PRESETS: Record<string, unknown>;
export declare const css: string;
/** Only the rules that make icons follow the state of their control. */
export declare const reactiveCss: string;
export declare function strokeWidth(o?: { variant?: IconVariant; weight?: number; size?: number | string; optical?: boolean }): number;
export declare function iconTree(icon: IconData, opts?: IconOptions): IconNode;
export declare function toSvg(icon: IconData, opts?: IconOptions): string;
export declare function motionCss(): string;
export declare function injectStyles(doc?: Document | null): void;
export declare function attachClick(svg: Element | null): () => void;
export declare function nextUid(): string;
`;
