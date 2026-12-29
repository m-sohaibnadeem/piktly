import { rotate, rect } from '../helpers.mjs';
export const category = 'Creative & Dev';
const sparkle = (cx, cy, r) => { const k = r * 0.18;
  return `M${cx} ${cy - r}C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy}C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r}C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy}C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r}Z`; };
export default {
  sparkles: { tags: 'ai magic new shine generate', anim: 'tada', computed: true, svg: `
    <path class="s" d="${sparkle(10, 13, 7.5)}"/><path class="s" d="${sparkle(18, 5.5, 3)}"/><circle class="f a" cx="18.5" cy="18.5" r=".5"/>` },
  wand: { tags: 'magic ai auto generate effects', anim: 'wiggle', computed: true, svg: `
    <path d="m3.5 20.5 11-11"/><path d="m13 8 3 3"/><path class="s" d="${sparkle(18, 5.5, 3)}"/><circle class="f a" cx="20.5" cy="12" r=".5"/><circle class="f a" cx="11.5" cy="3.5" r=".5"/>` },
  rocket: { tags: 'launch startup ship fast deploy', anim: 'nudge-up', svg: `
    <path class="s" d="M12 2.5c2.9 1.9 4.25 5.1 4.25 9.25v4.5h-8.5v-4.5C7.75 7.6 9.1 4.4 12 2.5z"/>
    <path d="M7.75 11.75 5.6 13.9a2 2 0 0 0-.6 1.42v3.43l2.75-2.25"/><path d="m16.25 11.75 2.15 2.15a2 2 0 0 1 .6 1.42v3.43l-2.75-2.25"/>
    <circle cx="12" cy="9.5" r="1.75"/><path class="a" d="M10.5 18.75c0 1.35.55 2.3 1.5 2.75.95-.45 1.5-1.4 1.5-2.75"/>` },
  code: { tags: 'developer brackets html programming', anim: 'pop', svg: `<path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path class="a" d="m13.5 4.5-3 15"/>` },
  terminal: { tags: 'console command shell cli', anim: 'flash@cursor', svg: `
    <rect class="s" x="2.5" y="3.5" width="19" height="17" rx="2.5"/><path d="m7 9.5 3 2.5-3 2.5"/><path data-part="cursor" d="M12.5 15.5H17"/>` },
  bug: { tags: 'debug error issue insect', anim: 'shake', svg: `
    <path class="s" d="M7 13a5 5 0 0 1 10 0v2a5 5 0 0 1-10 0z"/><path d="M9.25 8.85a2.75 2.75 0 0 1 5.5 0"/><path d="M12 12v8"/>
    <path d="M7 14H3.5M20.5 14H17M7.45 11 4.75 9M16.55 11l2.7-2M8 18l-2.5 2M16 18l2.5 2"/>` },
  'git-branch': { tags: 'version control merge fork', anim: 'pop', svg: `
    <circle class="s" cx="6.5" cy="5.5" r="2.5"/><circle class="s" cx="6.5" cy="18.5" r="2.5"/><circle class="s" cx="17.5" cy="5.5" r="2.5"/>
    <path d="M6.5 8v8"/><path d="M17.5 8a6.5 6.5 0 0 1-6.5 6.5H9A2.5 2.5 0 0 0 6.5 17"/>` },
  layers: { tags: 'stack design levels', anim: 'bounce', svg: `
    <path class="s" d="M12 3 21 7.75 12 12.5 3 7.75z"/><path d="m3 12 9 4.75L21 12"/><path d="m3 16.25 9 4.75 9-4.75"/>` },
  'chart-bar': { tags: 'analytics stats graph data', anim: 'bounce', svg: `
    <rect class="s" x="4" y="12" width="4" height="8.5" rx="1.5"/><rect class="s" x="10" y="4" width="4" height="16.5" rx="1.5"/><rect class="s" x="16" y="8.5" width="4" height="12" rx="1.5"/>` },
  'chart-line': { tags: 'analytics trend graph growth', anim: 'draw', svg: `
    <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><path class="a" d="m7.5 14.5 3.5-4 3 3 5.5-6"/>` },
  'chart-pie': { tags: 'analytics share statistics', anim: 'pop', svg: `
    <path class="s" d="M20.5 13A8.5 8.5 0 1 1 11 3.5V13z"/><path class="t" d="M14 2.5A7.5 7.5 0 0 1 21.5 10H14z"/>` },
  palette: { tags: 'color design paint theme art', anim: 'tada', svg: `
    <path class="s" d="M12 21.5a9.5 9.5 0 1 1 9.5-9.5c0 2.5-2 4-4.5 4h-2a2 2 0 0 0-1.5 3.3c.6.7.2 2.2-1.5 2.2z"/>
    <circle class="f" cx="7.5" cy="11.5" r=".75"/><circle class="f" cx="9.5" cy="7.5" r=".75"/><circle class="f" cx="14.5" cy="7.5" r=".75"/>` },
  target: { tags: 'goal aim focus objective', anim: 'pop', svg: `
    <circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle class="f" cx="12" cy="12" r="1"/>` },
  compass: { tags: 'explore navigate direction discover', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="s" d="m16 8-2.25 5.75L8 16l2.25-5.75z"/>` },
  lightbulb: { tags: 'idea tip insight hint', anim: 'flash', svg: `
    <path class="s" d="M15 17v-1.1c0-.95.5-1.8 1.25-2.4a6.5 6.5 0 1 0-8.5 0c.75.6 1.25 1.45 1.25 2.4V17z"/><path d="M9.5 20.5h5"/>` },
  cursor: { tags: 'pointer click select mouse', anim: 'nudge-out', svg: `
    <path class="s" d="M5 4.06a.75.75 0 0 1 1.02-.7l13.5 5.4a.75.75 0 0 1-.07 1.42l-5.7 1.6-1.6 5.7a.75.75 0 0 1-1.42.07z"/>` },
  link: { tags: 'chain url hyperlink connect', anim: 'tilt', computed: true, svg: `<path d="${rotate("M10.5 8H7a4 4 0 0 0 0 8h3.5M13.5 8H17a4 4 0 0 1 0 8h-3.5", -45)}"/><path class="a" d="${rotate("M8.5 12h7", -45)}"/>` },
  scissors: { tags: 'cut clip trim tool', anim: 'wiggle', svg: `
    <circle class="s" cx="6" cy="6.5" r="2.5"/><circle class="s" cx="6" cy="17.5" r="2.5"/><path d="M8.25 8 20.5 17"/><path d="M8.25 16 20.5 7"/><circle class="f" cx="13.75" cy="12" r=".25"/>` },
  ruler: { tags: 'measure size length design', anim: 'tilt', computed: true, svg: `
    <path class="s" d="${rotate(rect(2.5, 8.5, 19, 7, 1.5), -45)}"/><path class="a" d="${rotate('M6 8.5V11M9.5 8.5v3.5M13 8.5V11M16.5 8.5v3.5', -45)}"/>` },
  eraser: { tags: 'delete clear rubber remove', anim: 'wiggle', svg: `
    <path class="s" d="M7.5 21 3.4 16.9a2 2 0 0 1 0-2.83L14.07 3.4a2 2 0 0 1 2.83 0l3.7 3.7a2 2 0 0 1 0 2.83L9.5 21z"/><path d="M9.5 21H20"/><path class="a" d="m8.75 8.75 6.5 6.5"/>` },
  crop: { tags: 'image trim resize frame', anim: 'pop', svg: `<path d="M6 3v13.5A1.5 1.5 0 0 0 7.5 18H21"/><path class="a" d="M3 6h13.5A1.5 1.5 0 0 1 18 7.5V21"/>` },
  shapes: { tags: 'geometry design circle square triangle', anim: 'tada', svg: `
    <path class="s" d="M12 3 16 10H8z"/><circle class="s" cx="7" cy="17" r="3.5"/><rect class="a" x="13.5" y="13.5" width="7" height="7" rx="1.5"/>` },
  'git-commit': { tags: 'version control node source', anim: 'pop', svg: `<circle class="s" cx="12" cy="12" r="3.5"/><path d="M2.5 12h6M15.5 12h6"/>` },
  'git-merge': { tags: 'version control combine branch', anim: 'pop', svg: `
    <circle class="s" cx="6" cy="5.5" r="2.5"/><circle class="s" cx="6" cy="18.5" r="2.5"/><circle class="s" cx="18" cy="12" r="2.5"/><path d="M6 8v8"/><path class="a" d="M6 8c0 3.5 3 4 6.5 4h3"/>` },
  'git-pull-request': { tags: 'version control review pr code', anim: 'pop', svg: `
    <circle class="s" cx="6" cy="5.5" r="2.5"/><circle class="s" cx="6" cy="18.5" r="2.5"/><circle class="s" cx="18" cy="18.5" r="2.5"/><path d="M6 8v8"/>
    <path class="a" d="M18 16V9a2.5 2.5 0 0 0-2.5-2.5H11"/><path class="a" d="M13.5 4 11 6.5 13.5 9"/>` },
  braces: { tags: 'code json object curly developer', anim: 'pop', svg: `
    <path d="M8 3.5H7a2 2 0 0 0-2 2V10a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4.5a2 2 0 0 0 2 2h1"/><path d="M16 3.5h1a2 2 0 0 1 2 2V10a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4.5a2 2 0 0 1-2 2h-1"/>` },
  pipette: { tags: 'eyedropper color picker sample', anim: 'tilt', svg: `
    <path class="s" d="m13.5 6.5 4 4L9 19H5v-4z"/><path class="a" d="m13.5 6.5 1.75-1.75a2.47 2.47 0 0 1 3.5 0l.5.5a2.47 2.47 0 0 1 0 3.5L17.5 10.5"/><path d="m12 5 7 7"/>` },
  magnet: { tags: 'attract pull magnetic physics', anim: 'wiggle', svg: `
    <path class="s" d="M5 3.5h4.5V12a2.5 2.5 0 0 0 5 0V3.5H19V12a7 7 0 0 1-14 0z"/><path class="a" d="M5 7.5h4.5M14.5 7.5H19"/>` },
  frame: { tags: 'artboard layout canvas design', anim: 'pop', svg: `<path d="M3 8h18M3 16h18M8 3v18M16 3v18"/>` },
  'pen-nib': { tags: 'vector bezier draw design', anim: 'tilt', svg: `
    <path class="s" d="M12 21 5 13.5l2-7L12 4l5 2.5 2 7z"/><path class="a" d="M12 4v7.5"/><circle cx="12" cy="13" r="1.25"/>` },
  brush: { nudge: [0, -1], tags: 'paint art draw design', anim: 'wiggle', svg: `
    <path d="m11 13 7-7a1.41 1.41 0 0 1 2 2l-7 7"/><path class="s" d="M9 13c-2 0-3.5 1.5-3.5 3.5 0 1.25-.75 2.25-2.5 2.75 2.75 1.25 6 1 7.75-.75.75-.75 1.25-1.75 1.25-3S11 13 9 13z"/>` },
};
