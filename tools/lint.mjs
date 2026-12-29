// Design-rule linter. Errors fail the build; warnings are advisory.
//  E1 painted geometry must stay inside the 24px canvas safe zone (1–23)
//  E2 every icon needs tags for search
//  E3 animation preset must exist
//  E4 Duotone colour must be bounded: an open tinted shape may not end in mid-air (use `w`)
//  W1 hand-authored coordinates should sit on the 0.25px sub-grid
//  W2 key shapes: a base icon should fill at least 12px, and its painted box should sit
//     within 1.5px of the canvas centre (set `nudge` to centre it, or `optical: true`
//     on icons that are off-centre on purpose, such as play and volume)
import { loadIcons } from './lib/load.mjs';
import { bounds, tintSpill } from './lib/geom.mjs';
import { PRESETS } from '../packages/core/src/runtime.js';

const icons = await loadIcons();
let errors = 0,
  warnings = 0,
  shape = 0;
const err = (n, m) => {
  errors++;
  console.log(`  ✖ ${n}: ${m}`);
};
const warn = (n, m) => {
  if (m.startsWith('key shape')) shape++;
  else warnings++;
  if (process.argv.includes('--verbose')) console.log(`  ⚠ ${n}: ${m}`);
};
for (const ic of icons) {
  const b = bounds(ic.els);
  if (b.fLeft < 1 || b.fTop < 1 || b.fRight > 23 || b.fBottom > 23)
    err(
      ic.name,
      `outside safe zone [${b.fLeft.toFixed(2)}, ${b.fTop.toFixed(2)}, ${b.fRight.toFixed(2)}, ${b.fBottom.toFixed(2)}]`,
    );
  if (ic.tags.length < 2) err(ic.name, 'needs at least 2 search tags');
  if (!PRESETS[ic.anim.split('@')[0]]) err(ic.name, 'unknown animation ' + ic.anim);
  const part = ic.anim.split('@')[1];
  if (part && !ic.els.some((e) => e.part === part)) err(ic.name, `animation targets missing part "${part}"`);
  if (!ic.base) {
    const spill = tintSpill(ic.els);
    if (spill > 0.8) err(ic.name, `tint spills across an open edge (${spill.toFixed(1)}px)`);
  }
  if (!ic.base && !ic.optical) {
    const w = b.fRight - b.fLeft,
      h = b.fBottom - b.fTop;
    const cx = (b.fLeft + b.fRight) / 2 - 12,
      cy = (b.fTop + b.fBottom) / 2 - 12;
    if (Math.max(w, h) < 12) warn(ic.name, `key shape: only ${Math.max(w, h).toFixed(1)}px across`);
    if (Math.hypot(cx, cy) > 1.5)
      warn(ic.name, `key shape: off-centre by (${cx.toFixed(2)}, ${cy.toFixed(2)})`);
  }
  if (!ic.computed) {
    // only absolute command endpoints (M/L/H/V) are checked; arcs/curves may land off-grid by design
    for (const e of ic.els)
      for (const m of e.raw.matchAll(/[MLHV]\s*(-?[\d.]+)(?:[ ,](-?[\d.]+))?/g))
        for (const v of [m[1], m[2]])
          if (v != null && Math.abs(+v * 4 - Math.round(+v * 4)) > 1e-6) warn(ic.name, `off-grid ${v}`);
  }
}
console.log(
  `lint: ${icons.length} icons · ${errors} errors · ${warnings} grid warnings · ${shape} key-shape warnings`,
);
process.exit(errors ? 1 : 0);
