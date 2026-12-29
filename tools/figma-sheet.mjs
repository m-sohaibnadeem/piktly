// One SVG holding every icon × style as named 24×24 groups, for import into Figma.
import fs from 'node:fs';
import { loadIcons } from './lib/load.mjs';
import { compile } from './lib/compile.mjs';
import { toSvg } from '../packages/core/src/runtime.js';

const out = process.argv[2] || 'figma-sheet.svg';
const icons = await loadIcons();
const STYLES = ['Thin', 'Light', 'Line', 'Bold', 'Solid', 'Duotone'];
const COL = STYLES.length * 32 + 12; // one icon's row of styles
const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
// Figma gives an SVG path with no fill attribute a black fill, so stroked paths say fill="none" outright.
const ink = (s) =>
  s.replaceAll('currentColor', '#0C0D10').replace(/<path (?![^>]*\bfill=)/g, '<path fill="none" ');
let body = '';
let i = 0;
for (const ic of icons) {
  const { runtime, outlines } = compile(ic, { outlines: true });
  const hasCut = runtime.l.some((e) => e[1] & (8 | 64));
  STYLES.forEach((S, j) => {
    const v = S.toLowerCase();
    let g;
    if (v === 'solid') g = `<path d="${runtime.s}" fill="#0C0D10"/>`;
    else if (hasCut && v !== 'duotone') g = `<path d="${outlines[v]}" fill="#0C0D10"/>`;
    else if (hasCut)
      g = `<g opacity=".4"><path d="${outlines.duotone[1]}" fill="#0C0D10"/></g><path d="${outlines.duotone[0]}" fill="#0C0D10"/>`;
    else g = ink(inner(toSvg(runtime, { variant: v, size: 24, optical: false, plain: true })));
    const x = (i % 12) * COL + j * 32,
      y = Math.floor(i / 12) * 40;
    body += `<g id="${ic.name}__${S}" transform="translate(${x} ${y})"><rect width="24" height="24" fill="none"/>${g}</g>`;
  });
  i++;
}
const W = 12 * COL,
  H = Math.ceil(icons.length / 12) * 40;
fs.writeFileSync(
  out,
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`,
);
console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', icons.length * 4, 'variants');

// A use_figma script that turns the imported sheet into one component set per icon.
const META = Object.fromEntries(icons.map((ic) => [ic.name, [ic.category, ic.tags.join(', ')]]));
const convert = `const META = ${JSON.stringify(META)};
const page = figma.currentPage;
const isSheet = (n) => n.type !== 'COMPONENT_SET' && 'findOne' in n && n.name !== 'Piktly v1' && !!n.findOne((c) => c.name === 'home__Line');
const sheets = page.children.filter(isSheet);
const src = sheets[sheets.length - 1];
if (!src) return { error: 'No imported icon sheet on page ' + page.name };
const removed = [];
for (const n of [...page.children]) if (n !== src && (isSheet(n) || (n.type === 'FRAME' && n.name === 'Piktly v1'))) { removed.push(n.id); n.remove(); }
const ox = src.absoluteTransform[0][2], oy = src.absoluteTransform[1][2];
const order = [];
const byName = {};
for (const g of src.findAll((n) => /__(Thin|Light|Line|Bold|Solid|Duotone)$/.test(n.name))) { byName[g.name] = g; if (g.name.endsWith('__Line')) order.push(g.name.slice(0, -6)); }
await figma.loadFontAsync({ family: 'Inter', style: 'Bold' });
await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
const ink = { r: 12 / 255, g: 13 / 255, b: 16 / 255 };
const text = (chars, size, style, opacity = 1) => { const t = figma.createText(); t.fontName = { family: 'Inter', style }; t.characters = chars; t.fontSize = size; t.fills = [{ type: 'SOLID', color: ink, opacity }]; return t; };
const names = Object.keys(META);
const cats = [...new Set(names.map((n) => META[n][0]))];
const root = figma.createAutoLayout('VERTICAL', { name: 'Piktly v1', itemSpacing: 64, paddingLeft: 80, paddingRight: 80, paddingTop: 80, paddingBottom: 80 });
root.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
root.x = ox + src.width + 400; root.y = oy;
const cover = figma.createAutoLayout('VERTICAL', { name: 'Cover', itemSpacing: 12 }); cover.fills = [];
root.appendChild(cover);
cover.appendChild(text('Piktly', 72, 'Bold'));
cover.appendChild(text(names.length + ' icons in ' + cats.length + ' categories · Thin, Light, Line, Bold, Solid, Duotone · 24px grid · 1.5px round strokes · 2px corners', 22, 'Regular', 0.6));
cover.appendChild(text('Each icon is a component set with a Style property. Every style but Solid keeps live strokes, so stroke weight stays editable.', 16, 'Regular', 0.6));
const STY = ${JSON.stringify(STYLES)};
const created = []; const missing = []; const sections = {};
for (const cat of cats) {
  const sec = figma.createAutoLayout('VERTICAL', { name: cat, itemSpacing: 20 }); sec.fills = [];
  root.appendChild(sec);
  sec.appendChild(text(cat, 32, 'Bold'));
  const wrap = figma.createAutoLayout('HORIZONTAL', { name: cat + ' icons', itemSpacing: 16 }); wrap.fills = [];
  sec.appendChild(wrap);
  wrap.layoutWrap = 'WRAP'; wrap.counterAxisSpacing = 16; wrap.resize(1640, 100);
  wrap.primaryAxisSizingMode = 'FIXED'; wrap.counterAxisSizingMode = 'AUTO';
  sections[cat] = sec.id;
  for (const name of names) {
    if (META[name][0] !== cat) continue;
    const i = order.indexOf(name);
    if (i < 0) { missing.push(name); continue; }
    const comps = [];
    STY.forEach((S, j) => {
      const g = byName[name + '__' + S];
      if (!g) { missing.push(name + '/' + S); return; }
      const gx = ox + (i % 12) * ${COL} + j * 32, gy = oy + Math.floor(i / 12) * 40;
      const comp = figma.createComponent();
      comp.resize(24, 24); comp.name = 'Style=' + S; comp.fills = []; comp.clipsContent = false;
      for (const ch of [...g.children]) {
        if (ch.type === 'RECTANGLE' && Math.round(ch.width) === 24 && Math.round(ch.height) === 24) { ch.remove(); continue; }
        const ax = ch.absoluteTransform[0][2], ay = ch.absoluteTransform[1][2];
        comp.appendChild(ch); ch.x = ax - gx; ch.y = ay - gy;
      }
      comps.push(comp);
    });
    if (!comps.length) continue;
    const cs = figma.combineAsVariants(comps, wrap);
    cs.name = name;
    cs.description = META[name][0] + ' · ' + META[name][1];
    cs.layoutMode = 'HORIZONTAL'; cs.itemSpacing = 12;
    cs.paddingLeft = cs.paddingRight = cs.paddingTop = cs.paddingBottom = 12;
    cs.primaryAxisSizingMode = 'AUTO'; cs.counterAxisSizingMode = 'AUTO';
    cs.cornerRadius = 12; cs.strokes = [];
    cs.fills = [{ type: 'SOLID', color: { r: 0.965, g: 0.968, b: 0.976 } }];
    created.push(cs.id);
  }
}
src.remove();
root.x = 0; root.y = 0;
const first = await figma.getNodeByIdAsync(sections[cats[cats.length - 1]]);
if (first) await first.screenshot();
return { rootId: root.id, removed, componentSets: created.length, missing: missing.slice(0, 20), missingCount: missing.length };`;
const convertOut = out.replace(/\.svg$/, '') + '-convert.js';
fs.writeFileSync(convertOut, convert);
console.log(
  convertOut,
  (Buffer.byteLength(convert) / 1024).toFixed(0) + ' KB (paste into use_figma after importing the SVG)',
);
