// @piktly/web: static SVGs, sprites, fonts, CSS and <piktly-icon>.
import fs from 'node:fs';
import path from 'node:path';
import { write, clean, HEADER, VERSION, STYLES, LAYER_OFFSET, fontClass } from './util.mjs';
import { toSvg, css as runtimeCss, VARIANTS } from '../../packages/core/src/runtime.js';
import { buildFonts } from './fonts.mjs';

export const FONT_FAMILIES = Object.fromEntries(STYLES.map((s) => [s.id, `Piktly ${s.name}`]));

const UI_SDK = {
  chevron: 'chevron-down',
  check: 'check',
  minus: 'minus',
  plus: 'plus',
  x: 'x',
  eye: 'eye',
  'eye-off': 'eye-off',
  calendar: 'calendar',
  pipette: 'pipette',
  star: 'star',
};
function uiSdkCss(v, compiled) {
  // Its rating draws an empty and a filled star from one shape, so that shape has to be solid.
  const filled = v === 'sharp' || v === 'sharp-solid' ? 'sharp-solid' : 'solid';
  const uri = (svg) =>
    `url("data:image/svg+xml,${svg
      .replace(/"/g, "'")
      .replace(/currentColor/g, 'black')
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')}")`;
  const vars = Object.entries(UI_SDK).map(
    ([token, name]) =>
      `  --ui-icon-${token}: ${uri(toSvg(compiled[name].runtime, { variant: token === 'star' ? filled : v, size: 16, plain: true, uid: 'm' }))};`,
  );
  return `/* Piktly for UI SDK's web.css. Import after @ui-sdk/core/web.css. */\n:root, :host {\n${vars.join('\n')}\n}\n`;
}

export async function genWeb(ROOT, icons, compiled, codepoints) {
  const dir = path.join(ROOT, 'packages/web');
  clean(path.join(dir, 'svg'));
  clean(path.join(dir, 'dist'));
  // 1. optimised static SVGs (plain mode: literal currentColor, design-tool safe)
  for (const v of VARIANTS) {
    const sprite = [];
    for (const ic of icons) {
      const r = compiled[ic.name].runtime;
      const svg = toSvg(r, { variant: v, size: 24, optical: false, plain: true, uid: `pk-${ic.name}-${v}` });
      write(path.join(dir, 'svg', v, ic.name + '.svg'), svg + '\n');
      sprite.push(
        svg
          .replace(/^<svg[^>]*>/, `<symbol id="pk-${ic.name}" viewBox="0 0 24 24" fill="none">`)
          .replace(/<\/svg>$/, '</symbol>'),
      );
    }
    write(
      path.join(dir, 'dist', `sprite-${v}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${sprite.join('')}</svg>\n`,
    );
  }
  // 2. fonts
  const fontCss = [];
  const jobs = [];
  for (const { id: v, file: suffix, layers } of STYLES) {
    const glyphs = icons.flatMap((ic) => {
      const o = compiled[ic.name].outlines[v];
      const cp = codepoints[ic.name];
      if (layers === 2)
        return [
          { name: ic.name, codepoint: cp, d: o[0] || 'M0 0Z' },
          { name: ic.name + '--back', codepoint: cp + LAYER_OFFSET, d: o[1] || 'M0 0Z' },
        ];
      return [{ name: ic.name, codepoint: cp, d: o }];
    });
    const file = `Piktly-${suffix}`;
    jobs.push({ file, fontName: FONT_FAMILIES[v], glyphs });
    fontCss.push(
      `@font-face{font-family:"${FONT_FAMILIES[v]}";src:url("./fonts/${file}.woff2") format("woff2"),url("./fonts/${file}.ttf") format("truetype");font-display:block}`,
    );
  }
  const built = await buildFonts(jobs);
  jobs.forEach(({ file }, i) => {
    write(path.join(dir, 'dist/fonts', file + '.ttf'), built[i].ttf);
    write(path.join(dir, 'dist/fonts', file + '.woff2'), built[i].woff2);
  });
  const cls = (s) => (s.id === 'line' ? '.pkf' : `.pkf-${s.id}`);
  const two = STYLES.filter((s) => s.layers === 2);
  fontCss.push(
    `${STYLES.map(cls).join(',')}{display:inline-block;font-style:normal;font-weight:normal;font-variant:normal;line-height:1;text-rendering:auto;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;speak:never}`,
    STYLES.map((s) => `${cls(s)}{font-family:"${FONT_FAMILIES[s.id]}"}`).join(''),
    `${two.map(cls).join(',')}{position:relative}`,
    `${two.map((s) => cls(s) + '::before').join(',')}{position:relative;z-index:1;color:var(--pk-primary,currentColor)}`,
    `${two.map((s) => cls(s) + '::after').join(',')}{content:var(--pk-back);position:absolute;left:0;top:0;color:var(--pk-secondary,currentColor);opacity:var(--pk-secondary-opacity,.4)}`,
  );
  for (const ic of icons) {
    const cp = codepoints[ic.name];
    fontCss.push(
      `.${fontClass(ic.name)}{--pk-back:"\\${(cp + LAYER_OFFSET).toString(16)}"}.${fontClass(ic.name)}::before{content:"\\${cp.toString(16)}"}`,
    );
  }
  write(path.join(dir, 'dist/piktly-font.css'), fontCss.join('\n') + '\n');
  write(path.join(dir, 'dist/piktly.css'), runtimeCss + '\n');
  // UI SDK (ui-sdk.dev) draws ten icons from CSS variables. One import swaps them for ours, in any style.
  for (const v of VARIANTS)
    write(path.join(dir, 'dist', v === 'line' ? 'ui-sdk.css' : `ui-sdk-${v}.css`), uiSdkCss(v, compiled));
  // 3. web component (ES module, CDN-friendly: imports sit next to it)
  fs.copyFileSync(path.join(ROOT, 'packages/core/src/runtime.js'), path.join(dir, 'dist/runtime.js'));
  write(
    path.join(dir, 'dist/icons.js'),
    `${HEADER}export const icons = ${JSON.stringify(Object.fromEntries(icons.map((ic) => [ic.name, compiled[ic.name].runtime])))};\n`,
  );
  write(
    path.join(dir, 'dist/piktly-icon.js'),
    `${HEADER}import { toSvg, injectStyles, attachClick, nextUid } from './runtime.js';
import { icons } from './icons.js';

const ATTRS = ['name', 'variant', 'active-variant', 'size', 'weight', 'optical', 'animate', 'animation', 'primary', 'secondary', 'secondary-opacity', 'swap', 'label'];
/** <piktly-icon name="bell" variant="duotone" animate="hover"></piktly-icon>, or active-variant="solid" to follow its control */
export class PiktlyIcon extends HTMLElement {
  static observedAttributes = ATTRS;
  #uid = nextUid(); #detach = () => {};
  connectedCallback() { this.style.display ||= 'inline-flex'; this.render(); }
  disconnectedCallback() { this.#detach(); }
  attributeChangedCallback() { if (this.isConnected) this.render(); }
  render() {
    const icon = icons[this.getAttribute('name')];
    if (!icon) { this.innerHTML = ''; return; }
    const a = (k) => this.getAttribute(k) ?? undefined;
    const size = a('size'); const num = (v) => (v == null ? undefined : Number(v));
    const animate = a('animate');
    injectStyles();
    this.innerHTML = toSvg(icon, {
      variant: a('variant'), activeVariant: a('active-variant'), size: size && /^\\d+(\\.\\d+)?$/.test(size) ? Number(size) : size, weight: num(a('weight')),
      optical: a('optical') !== 'false', animate, animation: a('animation'), primary: a('primary'), secondary: a('secondary'),
      secondaryOpacity: num(a('secondary-opacity')), swap: this.hasAttribute('swap'), title: a('label'), uid: this.#uid,
    });
    this.#detach(); if (animate === 'click') this.#detach = attachClick(this.firstElementChild);
  }
}
if (!customElements.get('piktly-icon')) customElements.define('piktly-icon', PiktlyIcon);
export { icons };
`,
  );
  write(path.join(dir, 'codepoints.json'), JSON.stringify(codepoints, null, 1) + '\n');
  write(
    path.join(dir, 'package.json'),
    JSON.stringify(
      {
        name: '@piktly/web',
        version: VERSION,
        description:
          'Piktly for the web: SVG files, sprites, icon fonts and the <piktly-icon> Web Component.',
        type: 'module',
        license: 'MIT',
        main: './dist/piktly-icon.js',
        exports: {
          '.': './dist/piktly-icon.js',
          './ui-sdk.css': './dist/ui-sdk.css',
          './ui-sdk-*.css': './dist/ui-sdk-*.css',
          './svg/*': './svg/*',
          './dist/*': './dist/*',
          './codepoints.json': './codepoints.json',
        },
        files: ['dist', 'svg', 'codepoints.json'],
        sideEffects: ['./dist/piktly-icon.js', '*.css'],
      },
      null,
      2,
    ) + '\n',
  );
}
