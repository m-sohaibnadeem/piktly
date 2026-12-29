// Layout, sorting, pointers, movement and object editing.
import { polar, rotate } from '../helpers.mjs';

export const category = 'Interface';
const dashedCircle = Array.from({ length: 12 }, (_, i) => {
  const a = i * 30 - 90 + 6; const [x1, y1] = polar(12, 12, 9.5, a); const [x2, y2] = polar(12, 12, 9.5, a + 18);
  return `M${x1} ${y1}A9.5 9.5 0 0 1 ${x2} ${y2}`;
}).join('');
const flipH = '<path class="s" d="M9 6v12H3.5z"/><path d="M15 6v12h5.5z"/><path class="a" d="M12 3v2M12 8v2M12 14v2M12 19v2"/>';
const moveH = '<path d="M3.5 12h17"/><path d="M6.5 8.5 3 12l3.5 3.5"/><path d="m17.5 8.5 3.5 3.5-3.5 3.5"/>';

export default {
  'grip-vertical': { tags: 'drag handle reorder move dots', anim: 'wiggle', svg: `
    <circle class="f" cx="9" cy="6" r=".75"/><circle class="f" cx="15" cy="6" r=".75"/><circle class="f" cx="9" cy="12" r=".75"/>
    <circle class="f" cx="15" cy="12" r=".75"/><circle class="f" cx="9" cy="18" r=".75"/><circle class="f" cx="15" cy="18" r=".75"/>`, optical: true },
  'grip-horizontal': { tags: 'drag handle reorder move dots', anim: 'wiggle', svg: `
    <circle class="f" cx="6" cy="9" r=".75"/><circle class="f" cx="12" cy="9" r=".75"/><circle class="f" cx="18" cy="9" r=".75"/>
    <circle class="f" cx="6" cy="15" r=".75"/><circle class="f" cx="12" cy="15" r=".75"/><circle class="f" cx="18" cy="15" r=".75"/>`, optical: true },
  'panel-right': { tags: 'layout sidebar drawer inspector', anim: 'slide-back', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><path class="a" d="M17.5 8h1M17.5 11h1"/>` },
  'panel-bottom': { tags: 'layout footer console drawer', anim: 'rise', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 15h18"/><path class="a" d="M6.5 17.5h4"/>` },
  'layout-columns': { tags: 'split view two columns layout', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M12 4v16"/>` },
  'layout-rows': { tags: 'split view two rows layout', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 12h18"/>` },
  'app-window': { tags: 'browser window application program', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 8.5h18"/><circle class="f" cx="6" cy="6.25" r=".5"/><circle class="f" cx="8.25" cy="6.25" r=".5"/>` },
  'circle-dashed': { tags: 'draft pending empty placeholder status', anim: 'turn', computed: true, svg: `<path d="${dashedCircle}"/>` },
  'sort-ascending': { tags: 'order sort low high increase', anim: 'nudge-down', svg: `
    <path d="M7.5 4.5v15"/><path d="m4 16 3.5 3.5L11 16"/><path class="a" d="M14 6h2.5M14 12h4.5M14 18h6.5"/>` },
  'sort-descending': { tags: 'order sort high low decrease', anim: 'nudge-down', svg: `
    <path d="M7.5 4.5v15"/><path d="m4 16 3.5 3.5L11 16"/><path class="a" d="M14 6h6.5M14 12h4.5M14 18h2.5"/>` },
  'list-filter': { tags: 'filter refine narrow sort lines', anim: 'pop', svg: `<path d="M3.5 6.5h17"/><path d="M6.5 12h11"/><path d="M9.5 17.5h5"/>` },
  crosshair: { tags: 'target aim focus locate center', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="8.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/><circle class="f" cx="12" cy="12" r=".5"/>` },
  'bell-dot': { tags: 'notification unread new alert badge', anim: 'wiggle', svg: `
    <path class="s" d="M6 15.5V10a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10.25 20a1.75 1.75 0 0 0 3.5 0"/><circle class="k s a" cx="18" cy="5.5" r="2.5"/>` },
  'pointer-click': { tags: 'click cursor select tap mouse', anim: 'pop', svg: `
    <path class="s" d="M9.5 9.5 20 13.5l-4.75 1.5-1.5 4.75z"/><path class="a" d="M9.5 3.5v2M5.25 5.25l1.4 1.4M3.5 9.5h2M5.25 13.75l1.4-1.4M13.75 5.25l-1.4 1.4"/>` },

  // arrows
  'refresh-ccw': { category: 'Arrows', tags: 'reload rotate sync counterclockwise', anim: 'turn-back', computed: true, svg: `
    <path d="M5.07 8.75A8 8 0 1 0 12 4.75"/><path d="M14.12 2.63 12 4.75l2.12 2.12"/>` },
  'move-horizontal': { category: 'Arrows', tags: 'resize width drag left right', anim: 'wiggle', svg: moveH },
  'move-vertical': { category: 'Arrows', tags: 'resize height drag up down', anim: 'bounce', computed: true, svg: moveH.replace(/d="([^"]+)"/g, (_, d) => `d="${rotate(d, 90)}"`) },
  split: { category: 'Arrows', tags: 'fork branch divide diverge', anim: 'nudge-up', svg: `
    <path d="M12 20.5V12L5 5"/><path d="m12 12 7-7"/><path d="M5 10.5V5h5.5"/><path d="M13.5 5H19v5.5"/>` },
  merge: { category: 'Arrows', tags: 'combine join converge', anim: 'nudge-down', svg: `
    <path d="M5 3.5 12 10.5v9.5"/><path d="m19 3.5-7 7"/><path d="m8.5 16.5 3.5 3.5 3.5-3.5"/>` },

  // editing
  'flip-horizontal': { category: 'Creative & Dev', tags: 'mirror reflect flip image edit', anim: 'pop', svg: flipH },
  'flip-vertical': { category: 'Creative & Dev', tags: 'mirror reflect flip image edit', anim: 'pop', computed: true, svg: flipH.replace(/d="([^"]+)"/g, (_, d) => `d="${rotate(d, 90)}"`) },
  'bring-forward': { category: 'Creative & Dev', tags: 'arrange order layer front', anim: 'nudge-out', svg: `
    <rect class="a" x="3.5" y="3.5" width="10" height="10" rx="2"/><rect class="k s" x="10.5" y="10.5" width="10" height="10" rx="2"/>` },
  'send-backward': { category: 'Creative & Dev', tags: 'arrange order layer back', anim: 'pop', svg: `
    <rect class="s" x="10.5" y="10.5" width="10" height="10" rx="2"/><rect class="k" x="3.5" y="3.5" width="10" height="10" rx="2"/>` },
  'object-group': { category: 'Creative & Dev', tags: 'group combine select objects', anim: 'pop', svg: `
    <path class="a" d="M3.5 7V5A1.5 1.5 0 0 1 5 3.5h2M17 3.5h2A1.5 1.5 0 0 1 20.5 5v2M20.5 17v2a1.5 1.5 0 0 1-1.5 1.5h-2M7 20.5H5A1.5 1.5 0 0 1 3.5 19v-2"/>
    <rect class="s" x="7" y="7" width="6" height="6" rx="1.25"/><rect class="k s" x="11" y="11" width="6" height="6" rx="1.25"/>` },
  'object-ungroup': { category: 'Creative & Dev', tags: 'ungroup separate split objects', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="3.5" width="8" height="8" rx="2"/><rect class="s a" x="12.5" y="12.5" width="8" height="8" rx="2"/>` },
  lasso: { category: 'Creative & Dev', tags: 'select freeform selection tool', anim: 'swing', svg: `
    <ellipse class="t" cx="12.5" cy="8.5" rx="9" ry="5.75"/><circle class="k s" cx="6.75" cy="14" r="1.75"/><path class="a" d="M6.25 17.25c-.5 1.25.25 1.75 1.25 2.25s1.25 1.5.25 2.25"/>` },
};
