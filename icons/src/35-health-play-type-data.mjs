// Health, animals, games, type, shapes, maths and charts.
import { star, polar, rotate } from '../helpers.mjs';
export const category = 'Medical & Health';
const AN = { category: 'Animals' }; const G = { category: 'Games & Sports' }; const TX = { category: 'Text Formatting' };
const SH = { category: 'Shapes' }; const MA = { category: 'Mathematics' }; const CH = { category: 'Charts & Diagrams' };
const HEART = 'M12 20C8 17.5 3.5 14 3.5 9.25A4.75 4.75 0 0 1 8.25 4.5c1.6 0 2.9.8 3.75 2 .85-1.2 2.15-2 3.75-2a4.75 4.75 0 0 1 4.75 4.75C20.5 14 16 17.5 12 20z';
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
const halfStar = (() => { const P = (r, a) => polar(12, 12.6, r, a).map((v) => +v.toFixed(2)).join(' '); return `M${P(9.5, -90)}L${P(4.6, -126)}L${P(9.5, -162)}L${P(4.6, 162)}L${P(9.5, 126)}L${P(4.6, 90)}z`; })();
const radar = (r) => [0, 1, 2, 3, 4].map((i) => polar(12, 12.5, r, -90 + i * 72).map((v) => +v.toFixed(2)).join(' ')).join(' ');

export default {
  ambulance: { tags: 'emergency hospital vehicle rescue', anim: 'nudge-right', svg: `
    <path class="s" d="M2.5 7a1.5 1.5 0 0 1 1.5-1.5h10V17H2.5zM14 9h3.5l4 4.5V17H14"/><path class="a" d="M8.25 8.5v5M5.75 11h5"/><circle class="s" cx="6.5" cy="17.5" r="2"/><circle class="s" cx="17.5" cy="17.5" r="2"/>` },
  brain: { tags: 'mind think intelligence neurology', anim: 'beat', svg: `
    <path class="s" d="M12 6a2.75 2.75 0 0 0-5-1.25A2.75 2.75 0 0 0 4 7.75c0 .8.25 1.5.75 2a3.25 3.25 0 0 0 .5 5.25A3 3 0 0 0 8.5 19.5 3.25 3.25 0 0 0 12 18z"/><path class="s" d="M12 6a2.75 2.75 0 0 1 5-1.25 2.75 2.75 0 0 1 3 3c0 .8-.25 1.5-.75 2a3.25 3.25 0 0 1-.5 5.25 3 3 0 0 1-3.25 4.5A3.25 3.25 0 0 1 12 18z"/><path class="a" d="M12 6v12M8.5 9.5a2 2 0 0 1 2 2M15.5 9.5a2 2 0 0 0-2 2M8 14.5h2M16 14.5h-2"/>` },
  'pill-bottle': { tags: 'medicine prescription pharmacy jar', anim: 'shake', svg: `
    <rect class="s" x="5.5" y="3" width="13" height="4" rx="1.25"/><path class="s" d="M6.5 7h11v12a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z"/><path class="a" d="M6.5 11h11v5h-11z"/>` },
  virus: { tags: 'germ bacteria infection covid', anim: 'turn', computed: true, svg: `
    <circle class="s" cx="12" cy="12" r="6"/><path d="${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [a, b] = polar(12, 12, 6, i * 45); const [c, d] = polar(12, 12, 8.75, i * 45); return `M${a.toFixed(2)} ${b.toFixed(2)}L${c.toFixed(2)} ${d.toFixed(2)}`; }).join('')}"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [c, d] = polar(12, 12, 9.25, i * 45); return `<circle class="f" cx="${c.toFixed(2)}" cy="${d.toFixed(2)}" r=".75"/>`; }).join('')}<circle class="a" cx="10" cy="10.5" r="1.25"/><circle class="a" cx="14" cy="13.5" r=".75"/>` },
  lungs: { tags: 'breathe respiratory organ health', anim: 'beat', svg: `
    <path class="s" d="M8.5 6.5C6 7 3 11.5 3 17c0 2 1 3 2.5 3 2 0 4.5-1 4.5-3.5V9c0-1.5-.5-2.75-1.5-2.5zM15.5 6.5C18 7 21 11.5 21 17c0 2-1 3-2.5 3-2 0-4.5-1-4.5-3.5V9c0-1.5.5-2.75 1.5-2.5z"/><path class="a" d="M12 3v7a2 2 0 0 1-2 2M12 10a2 2 0 0 0 2 2"/>` },
  'face-mask': { tags: 'surgical mask protection covid', anim: 'pop', svg: `
    <path class="s" d="M6 8.5c2-1 4-1.5 6-1.5s4 .5 6 1.5v6c-1.5 2-3.75 3-6 3s-4.5-1-6-3z"/><path d="M6 9.5H4.5a2 2 0 0 0 0 4H6M18 9.5h1.5a2 2 0 0 1 0 4H18"/><path class="a" d="M9 11h6M9.5 14h5"/>` },
  'petri-dish': { tags: 'lab culture bacteria science', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.5"/><circle class="a" cx="10" cy="10.5" r="1.25"/><circle class="a" cx="14.25" cy="13.75" r="1.75"/><circle class="f" cx="14" cy="9.25" r=".5"/><circle class="f" cx="9.5" cy="14.5" r=".5"/>` },
  'heart-crack': { tags: 'broken heartbreak sad breakup', anim: 'shake', svg: `
    <path class="s" d="${HEART}"/><path class="a" d="m12 6.5-1.5 3.5 3 2.5-2 3.5 1 1.5"/>` },
  'test-tubes': { tags: 'lab experiment chemistry samples', anim: 'swing', svg: `
    <path class="s" d="M5 3.5h5M6 3.5v13a1.5 1.5 0 0 0 3 0v-13M14 3.5h5M15 3.5v13a1.5 1.5 0 0 0 3 0v-13"/><path class="a" d="M6 11h3M15 13h3"/><path d="M3 21h18"/>` },

  // animals
  owl: { ...AN, tags: 'bird night wise hoot', anim: 'tilt', svg: `
    <path class="s" d="M5.5 3.5 8 6h8l2.5-2.5V14a6.5 6.5 0 0 1-13 0z"/><circle cx="9" cy="10.5" r="2.25"/><circle cx="15" cy="10.5" r="2.25"/><path class="a" d="m11.25 13 .75 1.25.75-1.25"/><circle class="f" cx="9" cy="10.5" r=".5"/><circle class="f" cx="15" cy="10.5" r=".5"/><path d="M9 20.5v1M15 20.5v1"/>` },
  whale: { ...AN, tags: 'ocean sea mammal marine', anim: 'swing', svg: `
    <path class="s" d="M2.5 13.5a6 6 0 0 1 6-6c4.5 0 6 3.75 8.25 3.75 1.25 0 2-.75 2-2-1.75-.25-2.75-1.25-3-3 1.5 0 2.75.5 3.5 1.5.65-1 1.5-1.5 2.5-1.75.25 1.75-.25 2.75-1.25 3.5.75 5.75-3 10-8.75 10H8.5a6 6 0 0 1-6-6z"/><circle class="f" cx="6.75" cy="12.25" r=".5"/><path class="a" d="M8.5 4.75V4.5M6.5 3c1 0 2 .5 2 1.5 0-1 1-1.5 2-1.5M6 16c1.5 1 3.5 1 5-.25"/>` },
  frog: { ...AN, tags: 'toad amphibian pond jump', anim: 'bounce', svg: `
    <path class="s" d="M5.5 9.5a2.75 2.75 0 1 1 5-1.5h3a2.75 2.75 0 1 1 5 1.5c1.25 1.25 2 2.75 2 4.5 0 3.5-3.75 6-8.5 6S3.5 17.5 3.5 14c0-1.75.75-3.25 2-4.5z"/><circle class="f" cx="8" cy="7.5" r=".75"/><circle class="f" cx="16" cy="7.5" r=".75"/><path class="a" d="M8.5 13.5a4.5 4.5 0 0 0 7 0"/>` },
  spider: { ...AN, tags: 'bug arachnid web insect halloween', anim: 'swing', svg: `
    <circle class="s" cx="12" cy="8.5" r="2.25"/><circle class="s" cx="12" cy="14.75" r="4"/><path d="M8.5 12.75 5.5 11l-1-4M8 15H4.5l-1.75 2.25M9 17.5 6.5 19 6 21.5M15.5 12.75l3-1.75 1-4M16 15h3.5l1.75 2.25M15 17.5l2.5 1.5.5 2.5"/><path class="a" d="M12 6.25V2.5"/>` },
  duck: { ...AN, tags: 'bird pond quack rubber', anim: 'wiggle', svg: `
    <path class="s" d="M10.75 3.5a4 4 0 0 1 4 4c0 1-.25 1.75-.75 2.5 1.5.5 3.25.25 4.75-1 .75-.6 1.75-.25 1.9.75.85 5.5-2.9 10.25-8.9 10.25H10c-4 0-7-2.5-7-6 0-2 1-3.75 2.75-4.5l1.5-.5a4 4 0 0 1 3.5-5.5z"/><path class="a" d="M6.75 6.5 3 7.25l1 1.75h3.25"/><circle class="f" cx="10.5" cy="7" r=".5"/><path class="a" d="M9 14c1.25 1.75 4.75 1.75 6.25-.5"/>` },
  penguin: { ...AN, tags: 'bird antarctic cold ice', anim: 'wiggle', svg: `
    <path class="s" d="M12 2.5a5 5 0 0 1 5 5v4c1.5 1.5 2.5 3.5 2.5 5.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4c0-2 1-4 2.5-5.5v-4a5 5 0 0 1 5-5z"/><path class="t a" d="M12 9c2.5 0 4 2.5 4 5.5s-1.5 5-4 5-4-2-4-5S9.5 9 12 9z"/><path d="m11 7 1 1.25L13 7"/><circle class="f" cx="10" cy="5.75" r=".5"/><circle class="f" cx="14" cy="5.75" r=".5"/>` },
  ladybug: { ...AN, tags: 'insect beetle bug luck', anim: 'wiggle', svg: `
    <path class="s" d="M12 7.5a7 7 0 0 1 7 7c0 3.5-3 6-7 6s-7-2.5-7-6a7 7 0 0 1 7-7z"/><path d="M8.5 8.5a3.5 3.5 0 0 1 7 0M12 7.5v13M10 5 8.5 3M14 5l1.5-2"/><circle class="a" cx="8.75" cy="13" r="1.25"/><circle class="a" cx="15.25" cy="13" r="1.25"/><circle class="a" cx="9.25" cy="17" r="1"/><circle class="a" cx="14.75" cy="17" r="1"/>` },

  // games & sports
  'chess-pawn': { ...G, tags: 'chess piece strategy board game', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="6" r="3"/><path class="s" d="M9.5 10.5h5L15.5 16h-7zM6.5 18.5a2.5 2.5 0 0 1 2.5-2.5h6a2.5 2.5 0 0 1 2.5 2.5v2h-11z"/><path class="a" d="M8.5 10.5h7"/>` },
  'chess-rook': { ...G, tags: 'chess castle tower strategy game', anim: 'bounce', svg: `
    <path class="s" d="M6.5 3.5h2.25V6h2V3.5h2.5V6h2V3.5h2.25V8l-2 2v6h-9v-6l-2-2z"/><path class="s" d="M5.5 18.5a2.5 2.5 0 0 1 2.5-2.5h8a2.5 2.5 0 0 1 2.5 2.5v2h-13z"/><path class="a" d="M8.5 10h7"/>` },
  cards: { ...G, tags: 'playing cards poker deck casino', anim: 'tilt', computed: true, svg: `
    <path class="a" d="${rotate(rr(4, 5, 10, 14.5, 2), -10, 9, 12)}"/><path class="s k" d="${rotate(rr(9.5, 4, 10, 14.5, 2), 8, 14.5, 11.25)}"/><path class="a" d="M15.25 9.25c-.75-1.25-2.5-.75-2.5.75 0 1.5 2.5 3.5 2.5 3.5s2.5-2 2.5-3.5c0-1.5-1.75-2-2.5-.75z"/>` },
  swords: { ...G, tags: 'battle fight combat rpg duel', anim: 'shake', svg: `
    <path class="s" d="M3.5 3.5h3l8.25 8.25-3 3L3.5 6.5z"/><path class="s k" d="M20.5 3.5h-3l-8.25 8.25 3 3 8.25-8.25z"/><path d="M11.5 16 16 11.5M12.5 16 8 11.5M15 15l4 4M9 15l-4 4"/><circle class="a" cx="19.75" cy="19.75" r="1.25"/><circle class="a" cx="4.25" cy="19.75" r="1.25"/>` },
  bowling: { ...G, tags: 'ball pins strike alley', anim: 'nudge-right', svg: `
    <circle class="s" cx="8.5" cy="14.5" r="6"/><circle class="f" cx="7" cy="12" r=".75"/><circle class="f" cx="10" cy="11.5" r=".75"/><circle class="f" cx="8.75" cy="14.25" r=".75"/><path class="a" d="M18 3a1.5 1.5 0 0 1 1.5 1.5c0 1-.5 1.5-.5 2.5 0 1.5 1.75 3 1.75 6 0 3-1.25 4.5-2.75 4.5s-2.75-1.5-2.75-4.5c0-3 1.75-4.5 1.75-6 0-1-.5-1.5-.5-2.5A1.5 1.5 0 0 1 18 3z"/><path class="a" d="M17 8h2"/>` },
  golf: { ...G, tags: 'flag hole course putt', anim: 'swing', svg: `
    <path d="M10 18.5V3"/><path class="a" d="M10 3.5 17.5 7 10 10.5z"/><path class="s" d="M3.5 18.5c0-1.5 3-2.75 6.5-2.75s10.5 1.25 10.5 2.75-4 2.5-8.5 2.5-8.5-1-8.5-2.5z"/>` },
  football: { ...G, tags: 'american football rugby nfl ball', anim: 'turn', svg: `
    <path class="s" d="M19.5 4.5c-6-1-11.5 0-14 3.5S3 15 4.5 19.5c6 1 11.5 0 14-3.5S21 9 19.5 4.5z"/><path class="a" d="m9 15 6-6M10.5 11.5l2 2M12.5 9.5l2 2M8.5 13.5l2 2"/>` },
  volleyball: { ...G, tags: 'ball beach sport net', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M12 12V2.5M12 12l8.25 4.75M12 12l-8.25 4.75"/><path d="M12 2.5c3.5 2 5.5 5.5 5.5 9.5M20.25 16.75c-3.5 2-7.5 2-11 0M3.75 16.75C3.75 12.75 5.75 9.25 9.25 7.25"/>` },
  'ping-pong': { ...G, tags: 'table tennis paddle racket', anim: 'swing', svg: `
    <path class="s" d="M15.5 3.5a6 6 0 0 1 0 8.5l-3.5 3.5-5.5-5.5L10 6.5a6 6 0 0 1 5.5-3z"/><path d="m9.25 12.75-5.5 5.5a1.5 1.5 0 0 0 2 2l5.5-5.5"/><circle class="a" cx="18.5" cy="18.5" r="2"/>` },
  skateboard: { nudge: [0, -1.5], ...G, tags: 'skate board ride trick', anim: 'nudge-right', svg: `
    <path class="s" d="M3.1 9.2c.6-.3 1.2 0 1.5.5.35.6.8.8 1.4.8h12c.6 0 1.05-.2 1.4-.8.3-.5.9-.8 1.5-.5.6.35.7 1 .4 1.6-.7 1.4-1.8 2.2-3.3 2.2H6c-1.5 0-2.6-.8-3.3-2.2-.3-.6-.2-1.25.4-1.6z"/><path d="M7.5 13v1.5M16.5 13v1.5"/><circle class="a" cx="7.5" cy="16.75" r="2.25"/><circle class="a" cx="16.5" cy="16.75" r="2.25"/>` },
  kite: { ...G, tags: 'wind fly toy play', anim: 'float', svg: `
    <path class="s" d="M20.5 3.5 18.5 13l-9.75 2.25L11 5.5z"/><path d="M20.5 3.5 8.75 15.25M11 5.5l7.5 7.5"/><path class="a" d="M8.75 15.25c-1.5 1.25-.5 2.75-1.75 4s-2.5-.25-4 1.25"/>` },
  'boxing-glove': { ...G, tags: 'fight punch boxing sport', anim: 'nudge-right', svg: `
    <path class="s" d="M6 13V8.5A5.5 5.5 0 0 1 11.5 3h3A5.5 5.5 0 0 1 20 8.5V12a4 4 0 0 1-4 4H9a3 3 0 0 1-3-3z"/><path class="a" d="M6 11.5a2.5 2.5 0 0 1 2.5-2.5h3"/><rect class="s" x="8" y="16" width="9.5" height="5" rx="1.5"/>` },

  // text
  subscript: { ...TX, tags: 'chemistry formula index lower', anim: 'pop', svg: `
    <path class="s" d="m3.5 5 9 11M12.5 5l-9 11"/><path class="a" d="M16 15.25a2 2 0 0 1 3.75.75c0 1.75-3.75 2.5-3.75 4.5h4"/>` },
  superscript: { ...TX, tags: 'exponent power footnote upper', anim: 'pop', svg: `
    <path class="s" d="m3.5 8 9 11M12.5 8l-9 11"/><path class="a" d="M16 4.25A2 2 0 0 1 19.75 5c0 1.75-3.75 2.5-3.75 4.5h4"/>` },
  'spell-check': { ...TX, tags: 'spelling grammar proofread typo', anim: 'draw', svg: `
    <path d="m3 13 4-9.5 4 9.5M4.5 9.75h5"/><path class="a" d="m10.5 17 3 3 7-7.5"/>` },
  'remove-formatting': { ...TX, tags: 'clear format plain text eraser', anim: 'shake', svg: `
    <path d="M4 6V4.5h14V6M11 4.5l-3.5 15M5.5 19.5h5"/><path class="a" d="m14.5 13.5 6 6M20.5 13.5l-6 6"/>` },
  'line-height': { ...TX, tags: 'leading spacing typography paragraph', anim: 'pop', svg: `
    <path class="s" d="M11 6h10M11 12h10M11 18h10"/><path class="a" d="M5.5 4v16M3 6.5l2.5-2.5L8 6.5M3 17.5 5.5 20 8 17.5"/>` },
  'list-tree': { ...TX, tags: 'outline nested hierarchy indent', anim: 'pop', svg: `
    <path class="s" d="M9 5h12M13 12h8M13 19h8"/><path class="a" d="M4 4v13a2 2 0 0 0 2 2h3M4 10a2 2 0 0 0 2 2h3"/>` },

  // shapes
  pyramid: { ...SH, tags: 'triangle 3d egypt geometry', anim: 'pop', svg: `
    <path class="s" d="M12 2.5 21 17.5 12 21.5 3 17.5z"/><path class="a" d="M12 2.5v19"/>` },
  sphere: { ...SH, tags: 'ball globe 3d geometry orb', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M2.5 12c0 2 4.25 3.5 9.5 3.5s9.5-1.5 9.5-3.5"/><path d="M2.5 12c0-2 4.25-3.5 9.5-3.5s9.5 1.5 9.5 3.5"/>` },
  torus: { ...SH, tags: 'donut ring 3d geometry', anim: 'turn', svg: `
    <ellipse class="s" cx="12" cy="12" rx="9.5" ry="6.5"/><path class="a" d="M7 11.5c1.25 1.25 3 2 5 2s3.75-.75 5-2"/><path d="M8.5 12.75c1-.75 2.25-1.25 3.5-1.25s2.5.5 3.5 1.25"/>` },
  parallelogram: { ...SH, tags: 'rhomboid quadrilateral geometry slant', anim: 'pop', svg: `
    <path class="s" d="M7.5 5.5H21L16.5 18.5H3z"/>` },
  semicircle: { ...SH, tags: 'half circle arc dome geometry', anim: 'pop', svg: `
    <path class="s" d="M2.5 16.5a9.5 9.5 0 0 1 19 0z"/>` },
  'star-half': { ...SH, tags: 'rating review half star score', anim: 'spin', computed: true, svg: `
    <path class="s" d="${star(12, 12.6, 9.5, 4.6)}"/><path class="a t" d="${halfStar}"/>` },

  // maths
  approx: { ...MA, tags: 'approximately about almost equal tilde', anim: 'pop', svg: `
    <path d="M4.5 9.5c1-1.5 2.25-2 3.75-1.5s3 1.5 4.5 1.5 2.75-.5 3.75-1.5 2-1.25 3-.5"/><path class="a" d="M4.5 16c1-1.5 2.25-2 3.75-1.5s3 1.5 4.5 1.5 2.75-.5 3.75-1.5 2-1.25 3-.5"/>` },
  'less-than': { ...MA, tags: 'compare smaller math operator', anim: 'nudge-left', svg: `
    <path d="M18 5 6 12l12 7"/>` },
  'greater-than': { ...MA, tags: 'compare larger math operator', anim: 'nudge-right', svg: `
    <path d="m6 5 12 7-12 7"/>` },
  integral: { ...MA, tags: 'calculus math sum area', anim: 'draw', svg: `
    <path d="M17 4.5A2 2 0 0 0 13 4c-.5 2-1 7-1.5 11s-.5 6-2.5 6a2 2 0 0 1-2-1.5"/>` },
  angle: { ...MA, tags: 'degree geometry corner measure', anim: 'pop', svg: `
    <path class="w" d="M4.5 19.5 9.97 13.65A8 8 0 0 1 12.5 19.5z"/><path d="M19 4 4.5 19.5h16"/><path class="a" d="M10 13.65a8 8 0 0 1 2.5 5.85"/>` },
  'axis-3d': { ...MA, tags: 'xyz coordinates 3d space', anim: 'pop', svg: `
    <path d="M4.5 3.5v16h16M4.5 19.5l7-7"/><path class="a" d="m2.5 5.5 2-2 2 2M18.5 17.5l2 2-2 2M9 12.5h2.5V15"/>` },
  omega: { ...MA, tags: 'ohm resistance greek letter', anim: 'pop', svg: `
    <path d="M3.5 19.5H9V17a7 7 0 1 1 6 0v2.5h5.5"/>` },

  // charts
  'chart-bar-stacked': { ...CH, tags: 'stacked bar segmented analytics', anim: 'bounce', svg: `
    <rect class="s" x="4" y="9" width="4" height="11.5" rx="1.5"/><rect class="s" x="10" y="4" width="4" height="16.5" rx="1.5"/><rect class="s" x="16" y="12" width="4" height="8.5" rx="1.5"/><path class="a" d="M4 14.5h4M10 11.5h4M16 16.5h4"/>` },
  'chart-bar-horizontal': { ...CH, tags: 'bar graph ranking analytics', anim: 'bounce', svg: `
    <rect class="s" x="3.5" y="4" width="11" height="4" rx="1.5"/><rect class="s" x="3.5" y="10" width="17" height="4" rx="1.5"/><rect class="s" x="3.5" y="16" width="7" height="4" rx="1.5"/>` },
  'chart-spline': { ...CH, tags: 'curve smooth trend analytics', anim: 'draw', svg: `
    <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><path class="a" d="M7 15c2.5 0 3-8 6-8s3 5 5 5 2.5-2 2.5-2"/>` },
  'chart-bubble': { ...CH, tags: 'scatter bubbles data plot', anim: 'pop', svg: `
    <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><circle class="s" cx="9.5" cy="14" r="2.5"/><circle class="s" cx="16" cy="8" r="3.5"/><circle class="a" cx="17" cy="15.5" r="1.5"/>` },
  'chart-radar': { ...CH, tags: 'spider web chart skills compare', anim: 'turn', computed: true, svg: `
    <path class="s" d="M${radar(9.25)}z"/><path class="a t" d="M${[0, 1, 2, 3, 4].map((i) => polar(12, 12.5, [6.5, 4, 6, 3, 5][i], -90 + i * 72).map((v) => +v.toFixed(2)).join(' ')).join(' ')}z"/>` },
  'chart-funnel': { ...CH, tags: 'conversion pipeline sales funnel', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="4" rx="1.5"/><rect class="s" x="6" y="10" width="12" height="4" rx="1.5"/><rect class="a" x="9" y="16" width="6" height="4" rx="1.5"/>` },
  'chart-waterfall': { ...CH, tags: 'bridge chart cumulative finance', anim: 'bounce', svg: `
    <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><rect class="s" x="7" y="11" width="3" height="6.5" rx="1"/><rect class="s" x="11.5" y="7" width="3" height="4" rx="1"/><rect class="a" x="16" y="7" width="3" height="10.5" rx="1"/>` },
};
