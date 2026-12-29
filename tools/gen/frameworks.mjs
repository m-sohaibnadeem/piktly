// React 19, Vue 3.5 and Svelte 5 packages — one prop API everywhere.
import path from 'node:path';
import { write, clean, pascal, HEADER, VERSION, REPO } from './util.mjs';
import { toSvg } from '../../packages/core/src/runtime.js';
import { KEYWORDS } from './core.mjs';

// JSDoc for each component: what it is, its other names, and a picture that editors show on hover.
function preview(data) {
  const inner = toSvg(data, { plain: true, primary: '#111', secondary: '#111' })
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>$/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 28 28"><rect width="28" height="28" rx="3" fill="#fff"/><g transform="translate(2 2)" fill="none">${inner}</g></svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}
export function iconDoc(ic, compiled, C) {
  const also = ic.aliases.length ? ` Also called ${ic.aliases.slice(0, 8).join(', ')}.` : '';
  return `/**
 * ${ic.name} icon. ${ic.categories.join(' · ')}. Tags: ${ic.tags.join(', ') || '—'}.${also}
 *
 * ![${ic.name}](${preview(compiled[ic.name].runtime)})
 *
 * @example <${C} variant="line" size={20} />
 * @see ${REPO}
 */`;
}
const aliasDoc = (a, C) => `/** Alias of {@link ${C}} ("${a}"). Same icon, same props. */`;
/** Alias exports whose component name does not clash with a real one. */
export function aliasExports(icons) {
  const real = new Set(icons.map((ic) => pascal(ic.name) + 'Icon'));
  const out = [];
  for (const ic of icons)
    for (const a of ic.aliases) {
      const A = pascal(a) + 'Icon';
      if (real.has(A) || out.some((o) => o.A === A)) continue;
      out.push({ A, C: pascal(ic.name) + 'Icon', a, name: ic.name });
    }
  return out;
}

const PROPS_DOC = `  variant?: IconVariant;
  /**
   * The style to show while the control around the icon is on: a pressed toggle, the selected tab,
   * a checked radio, the current page. CSS only: it reads aria-pressed, aria-selected, aria-checked,
   * aria-current and the data attributes of common component libraries.
   * @example <HeartIcon activeVariant="solid" />
   */
  activeVariant?: IconVariant;
  /** CSS size; numbers are pixels. Default '1em'. */
  size?: number | string;
  /** Stroke weight in icon units (Thin 0.75, Light 1, Line 1.5, Bold 2). */
  weight?: number;
  /** Optical sizing — thicker strokes when small, finer when large. Default true. */
  optical?: boolean;
  /** Play the icon's micro-animation on hover, loop, mount or click. */
  animate?: IconAnimate;
  /** Override the default animation ("preset" or "preset@part"). */
  animation?: IconAnimation;
  /** Primary colour (defaults to currentColor). */
  primary?: string;
  /** Secondary colour in Duotone, Two-tone and Bulk (defaults to currentColor at 40%). */
  secondary?: string;
  secondaryOpacity?: number;
  /** Swap the opacities of the two layers. */
  swap?: boolean;
  /** Accessible label; omit for decorative icons. */
  title?: string;`;

const pkg = (name, extra) =>
  JSON.stringify(
    {
      name,
      version: VERSION,
      type: 'module',
      sideEffects: false,
      license: 'MIT',
      dependencies: { '@piktly/core': 'workspace:^' },
      ...extra,
    },
    null,
    2,
  ) + '\n';

export function genReact(ROOT, icons, compiled) {
  const dir = path.join(ROOT, 'packages/react');
  clean(path.join(dir, 'icons'));
  // Icon.js runs on the server. client.js holds the two parts that need the browser.
  write(
    path.join(dir, 'client.js'),
    `'use client';
${HEADER}import { createElement, useRef, useEffect, useCallback } from 'react';
import { css, attachClick } from '@piktly/core/runtime';

/** The stylesheet. React puts it in <head> once, on the server too. */
export function IconStyles() { return createElement('style', { href: 'piktly', precedence: 'piktly' }, css); }

/** An <svg> that replays its animation when its control is clicked. */
export function ClickSvg({ ref, ...props }) {
  const inner = useRef(null);
  useEffect(() => attachClick(inner.current), []);
  const setRef = useCallback((el) => {
    inner.current = el;
    if (typeof ref === 'function') return ref(el);
    if (ref) ref.current = el;
  }, [ref]);
  return createElement('svg', { ...props, ref: setRef });
}
`,
  );
  write(
    path.join(dir, 'Icon.js'),
    `${HEADER}import { createElement, Fragment, useId } from 'react';
import { iconTree } from '@piktly/core/runtime';
import { IconStyles, ClickSvg } from './client.js';

const camel = (k) => (k.startsWith('data-') || k.startsWith('aria-') || k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()));
function toProps(attrs) {
  const props = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') props.className = v;
    else if (k === 'style') props.style = Object.fromEntries(String(v).split(';').filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i), d.slice(i + 1)]; }));
    else props[camel(k)] = v;
  }
  return props;
}
const kids = (node) => (node.text != null ? node.text : (node.children || []).map((c, i) => createElement(c.tag, { ...toProps(c.attrs), key: i }, kids(c))));

/** Render any icon data. React 19: \`ref\` is a regular prop. Works in server components. */
export function Icon({ icon, variant, activeVariant, size, weight, optical, animate, animation, primary, secondary, secondaryOpacity, swap, title, className, style, ...rest }) {
  const uid = 'pk' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tree = iconTree(icon, { variant, activeVariant, size, weight, optical, animate, animation, primary, secondary, secondaryOpacity, swap, title, uid, class: className });
  const attrs = toProps(tree.attrs);
  return createElement(Fragment, null,
    createElement(IconStyles),
    createElement(animate === 'click' ? ClickSvg : 'svg', { ...attrs, ...rest, style: { ...attrs.style, ...style } }, kids(tree)));
}

export function createIcon(icon, displayName) {
  const C = (props) => createElement(Icon, { ...props, icon });
  C.displayName = displayName;
  return C;
}
`,
  );
  write(
    path.join(dir, 'Icon.d.ts'),
    `import type { SVGProps, Ref, FC } from 'react';
import type { IconData, IconVariant, IconAnimate, IconAnimation } from '@piktly/core/runtime';
export type { IconData, IconVariant, IconAnimate, IconAnimation };
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
${PROPS_DOC}
  ref?: Ref<SVGSVGElement>;
}
export declare function Icon(props: IconProps & { icon: IconData }): JSX.Element;
export declare function createIcon(icon: IconData, displayName: string): FC<IconProps>;
export type PiktlyIcon = FC<IconProps>;
`,
  );
  const idx = [HEADER, "export { Icon, createIcon } from './Icon.js';"];
  const dts = ["export * from './Icon.js';", "import type { PiktlyIcon } from './Icon.js';"];
  for (const ic of icons) {
    const C = pascal(ic.name) + 'Icon';
    write(
      path.join(dir, 'icons', C + '.js'),
      `${HEADER}import { createIcon } from '../Icon.js';\nimport data from '@piktly/core/icons/${ic.name}';\nexport default createIcon(data, '${C}');\n`,
    );
    write(
      path.join(dir, 'icons', C + '.d.ts'),
      `import type { PiktlyIcon } from '../Icon.js';\ndeclare const ${C}: PiktlyIcon;\nexport default ${C};\n`,
    );
    idx.push(`export { default as ${C} } from './icons/${C}.js';`);
    dts.push(iconDoc(ic, compiled, C), `export declare const ${C}: PiktlyIcon;`);
  }
  for (const { A, C } of aliasExports(icons)) {
    idx.push(`export { default as ${A} } from './icons/${C}.js';`);
    dts.push(aliasDoc(A, C), `export declare const ${A}: PiktlyIcon;`);
  }
  write(path.join(dir, 'index.js'), idx.join('\n') + '\n');
  write(path.join(dir, 'index.d.ts'), dts.join('\n') + '\n');
  write(
    path.join(dir, 'dynamic.js'),
    `${HEADER}import { createElement } from 'react';\nimport { icons } from '@piktly/core/all';\nimport { resolveIcon } from '@piktly/core/search';\nimport { Icon } from './Icon.js';\n/** Render by name or alias (pulls in every icon — prefer named imports). */\nexport function DynamicIcon({ name, ...props }) { const icon = icons[name] || icons[resolveIcon(name)]; return icon ? createElement(Icon, { ...props, icon }) : null; }\nexport const iconNames = Object.keys(icons);\n`,
  );
  write(
    path.join(dir, 'dynamic.d.ts'),
    `import type { IconProps } from './Icon.js';\nimport type { icons } from '@piktly/core/all';\nimport type { IconAlias } from '@piktly/core/aliases';\nexport type IconName = keyof typeof icons;\n/** Render by icon name or alias ("settings", "gear"). Unknown names render nothing. */\nexport declare function DynamicIcon(props: IconProps & { name: IconName | IconAlias }): JSX.Element | null;\nexport declare const iconNames: IconName[];\n`,
  );
  write(
    path.join(dir, 'package.json'),
    pkg('@piktly/react', {
      description: 'Piktly for React 19 — tree-shakable, typed, animated.',
      main: './index.js',
      types: './index.d.ts',
      exports: {
        '.': { types: './index.d.ts', default: './index.js' },
        './dynamic': { types: './dynamic.d.ts', default: './dynamic.js' },
        './icons/*': { types: './icons/*.d.ts', default: './icons/*.js' },
      },
      files: ['*.js', '*.d.ts', 'icons'],
      peerDependencies: { react: '>=19' },
    }),
  );
}

export function genVue(ROOT, icons, compiled) {
  const dir = path.join(ROOT, 'packages/vue');
  clean(path.join(dir, 'icons'));
  write(
    path.join(dir, 'Icon.js'),
    `${HEADER}import { defineComponent, h, useId, onMounted, onBeforeUnmount, ref } from 'vue';
import { iconTree, injectStyles, attachClick } from '@piktly/core/runtime';

const render = (n) => h(n.tag, n.attrs, n.text != null ? n.text : (n.children || []).map(render));
export const iconProps = {
  variant: String, activeVariant: String, size: [Number, String], weight: Number, optical: { type: Boolean, default: true },
  animate: String, animation: String, primary: String, secondary: String, secondaryOpacity: Number,
  swap: Boolean, title: String,
};

export const Icon = defineComponent({
  name: 'PiktlyIcon', inheritAttrs: true,
  props: { icon: { type: Object, required: true }, ...iconProps },
  setup(props) {
    const uid = 'pk' + (useId?.() || Math.random().toString(36).slice(2)).replace(/[^a-zA-Z0-9_-]/g, '');
    const el = ref(null); let detach = () => {};
    onMounted(() => injectStyles());
    onMounted(() => { if (props.animate === 'click') detach = attachClick(el.value); });
    onBeforeUnmount(() => detach());
    return () => { const t = iconTree(props.icon, { ...props, uid }); return h('svg', { ...t.attrs, ref: el }, t.children.map(render)); };
  },
});

export function createIcon(icon, name) {
  return defineComponent({ name, props: iconProps, setup(props) { return () => h(Icon, { ...props, icon }); } });
}
`,
  );
  write(
    path.join(dir, 'Icon.d.ts'),
    `import type { DefineComponent } from 'vue';
import type { IconData, IconVariant, IconAnimate, IconAnimation } from '@piktly/core/runtime';
export type { IconData, IconVariant, IconAnimate, IconAnimation };
export interface IconProps {
${PROPS_DOC}
}
export type PiktlyIcon = DefineComponent<IconProps>;
export declare const Icon: DefineComponent<IconProps & { icon: IconData }>;
export declare function createIcon(icon: IconData, name: string): PiktlyIcon;
`,
  );
  const idx = [HEADER, "export { Icon, createIcon } from './Icon.js';"];
  const dts = ["export * from './Icon.js';", "import type { PiktlyIcon } from './Icon.js';"];
  for (const ic of icons) {
    const C = pascal(ic.name) + 'Icon';
    write(
      path.join(dir, 'icons', C + '.js'),
      `${HEADER}import { createIcon } from '../Icon.js';\nimport data from '@piktly/core/icons/${ic.name}';\nexport default createIcon(data, '${C}');\n`,
    );
    write(
      path.join(dir, 'icons', C + '.d.ts'),
      `import type { PiktlyIcon } from '../Icon.js';\ndeclare const ${C}: PiktlyIcon;\nexport default ${C};\n`,
    );
    idx.push(`export { default as ${C} } from './icons/${C}.js';`);
    dts.push(
      iconDoc(ic, compiled, C).replace(
        /<(\w+) variant="line" size=\{20\} \/>/,
        '<$1 variant="line" :size="20" />',
      ),
      `export declare const ${C}: PiktlyIcon;`,
    );
  }
  for (const { A, C } of aliasExports(icons)) {
    idx.push(`export { default as ${A} } from './icons/${C}.js';`);
    dts.push(aliasDoc(A, C), `export declare const ${A}: PiktlyIcon;`);
  }
  write(path.join(dir, 'index.js'), idx.join('\n') + '\n');
  write(path.join(dir, 'index.d.ts'), dts.join('\n') + '\n');
  write(
    path.join(dir, 'package.json'),
    pkg('@piktly/vue', {
      description: 'Piktly for Vue 3 — tree-shakable, typed, animated.',
      main: './index.js',
      types: './index.d.ts',
      exports: {
        '.': { types: './index.d.ts', default: './index.js' },
        './icons/*': { types: './icons/*.d.ts', default: './icons/*.js' },
      },
      files: ['*.js', '*.d.ts', 'icons'],
      peerDependencies: { vue: '>=3.5' },
    }),
  );
}

export function genSvelte(ROOT, icons, compiled) {
  const dir = path.join(ROOT, 'packages/svelte');
  clean(path.join(dir, 'icons'));
  write(
    path.join(dir, 'Icon.svelte'),
    `<!-- Generated by tools/build.mjs — do not edit. -->
<script>
  import { iconTree, injectStyles, attachClick, nextUid } from '@piktly/core/runtime';
  let { icon, variant, activeVariant, size, weight, optical = true, animate, animation, primary, secondary, secondaryOpacity, swap = false, title, class: klass, ...rest } = $props();
  const uid = nextUid();
  let el = $state();
  const tree = $derived(iconTree(icon, { variant, activeVariant, size, weight, optical, animate, animation, primary, secondary, secondaryOpacity, swap, title, uid, class: klass }));
  $effect(() => {
    injectStyles();
    if (animate === 'click' && el) return attachClick(el);
  });
</script>

{#snippet node(n)}
  <svelte:element this={n.tag} xmlns="http://www.w3.org/2000/svg" {...n.attrs}>{#if n.text != null}{n.text}{:else}{#each n.children ?? [] as c}{@render node(c)}{/each}{/if}</svelte:element>
{/snippet}

<svg bind:this={el} {...tree.attrs} {...rest}>{#each tree.children as c}{@render node(c)}{/each}</svg>
`,
  );
  write(
    path.join(dir, 'Icon.svelte.d.ts'),
    `import type { Component } from 'svelte';
import type { SVGAttributes } from 'svelte/elements';
import type { IconData, IconVariant, IconAnimate, IconAnimation } from '@piktly/core/runtime';
export interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, 'role'> {
${PROPS_DOC}
}
declare const Icon: Component<IconProps & { icon: IconData }>;
export default Icon;
`,
  );
  const idx = [HEADER, "export { default as Icon } from './Icon.svelte';"];
  const dts = [
    "export { default as Icon } from './Icon.svelte';",
    "export type { IconProps } from './Icon.svelte';",
    "import type { Component } from 'svelte';",
    "import type { IconProps } from './Icon.svelte';",
  ];
  for (const ic of icons) {
    const C = pascal(ic.name) + 'Icon';
    write(
      path.join(dir, 'icons', C + '.svelte'),
      `<script>\n  import Icon from '../Icon.svelte';\n  import icon from '@piktly/core/icons/${ic.name}';\n  let props = $props();\n</script>\n\n<Icon {icon} {...props} />\n`,
    );
    idx.push(`export { default as ${C} } from './icons/${C}.svelte';`);
    dts.push(iconDoc(ic, compiled, C), `export declare const ${C}: Component<IconProps>;`);
  }
  for (const { A, C } of aliasExports(icons)) {
    idx.push(`export { default as ${A} } from './icons/${C}.svelte';`);
    dts.push(aliasDoc(A, C), `export declare const ${A}: Component<IconProps>;`);
  }
  write(path.join(dir, 'index.js'), idx.join('\n') + '\n');
  write(path.join(dir, 'index.d.ts'), dts.join('\n') + '\n');
  write(
    path.join(dir, 'package.json'),
    pkg('@piktly/svelte', {
      description: 'Piktly for Svelte 5 — runes-native, typed, animated.',
      svelte: './index.js',
      types: './index.d.ts',
      exports: {
        '.': { types: './index.d.ts', svelte: './index.js', default: './index.js' },
        './icons/*': { svelte: './icons/*', default: './icons/*' },
      },
      files: ['*.js', '*.d.ts', '*.svelte', 'icons'],
      peerDependencies: { svelte: '>=5' },
    }),
  );
}
