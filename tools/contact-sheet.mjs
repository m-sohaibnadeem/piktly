// Draws a review sheet: every icon in every style, with the keylines. Needs playwright.
//   node tools/contact-sheet.mjs [icon or file] [out.png] [scale]
import { createRequire } from 'node:module';
import { loadIcons } from './lib/load.mjs';
import { compile } from './lib/compile.mjs';
import { VARIANTS, toSvg, css } from '../packages/core/src/runtime.js';

const [filter = '', out = 'sheet.png', scaleArg = '1'] = process.argv.slice(2);
const icons = (await loadIcons()).filter((i) => i.file.includes(filter) || i.name === filter);
const grid = `<svg class="kl" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" fill="none" stroke="#f43f5e" stroke-width=".05"/><rect x="3" y="3" width="18" height="18" fill="none" stroke="#38bdf8" stroke-width=".05"/><circle cx="12" cy="12" r="10" fill="none" stroke="#38bdf8" stroke-width=".05"/>${Array.from({ length: 23 }, (_, i) => `<path d="M${i + 1} 0v24M0 ${i + 1}h24" stroke="#000" stroke-opacity=".06" stroke-width=".04"/>`).join('')}</svg>`;
const cells = icons
  .map((ic) => {
    const r = compile(ic).runtime;
    return `<div class="c"><div class="big">${grid}${toSvg(r, { size: 72, optical: false })}</div>
  <div class="row">${VARIANTS.map((v) => toSvg(r, { variant: v, size: 24, secondary: v === 'duotone' ? '#6366f1' : undefined, primary: v === 'duotone' ? '#312e81' : undefined })).join('')}</div>
  <div class="row s16">${['line', 'solid', 'duotone'].map((v) => toSvg(r, { variant: v, size: 16 })).join('')}</div>
  <div class="n">${ic.name}</div></div>`;
  })
  .join('');
const html = `<!doctype html><style>${css}
body{margin:0;padding:16px;font:11px system-ui;background:#fff;color:#111;display:grid;grid-template-columns:repeat(8,1fr);gap:10px;width:1180px}
.c{border:1px solid #eee;border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px}
.big{position:relative;width:72px;height:72px}.big>svg{position:absolute;inset:0;width:72px;height:72px}
.row{display:flex;gap:8px}.n{color:#666}</style>${cells}`;
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
const p = await b.newPage({ deviceScaleFactor: +scaleArg });
await p.setContent(html);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out, icons.length, 'icons');
