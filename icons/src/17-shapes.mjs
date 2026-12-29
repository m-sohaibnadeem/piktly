import { polar, poly, rotate, rect } from '../helpers.mjs';
export const category = 'Shapes';
const ngon = (n, r, rot, cy = 12) => poly(Array.from({ length: n }, (_, i) => polar(12, cy, r, rot + (i * 360) / n)));
export default {
  triangle: { tags: 'shape polygon three sides play', anim: 'pop', svg: `
    <path class="s" d="M10.27 4.5 3.1 17a2 2 0 0 0 1.73 3h14.34a2 2 0 0 0 1.73-3L13.73 4.5a2 2 0 0 0-3.46 0z"/>` },
  hexagon: { tags: 'shape polygon six sides honeycomb', anim: 'turn', svg: `
    <path class="s" d="${ngon(6, 9.5, -90)}"/>` },
  pentagon: { tags: 'shape polygon five sides', anim: 'pop', svg: `
    <path class="s" d="${ngon(5, 9.75, -90, 12.75)}"/>` },
  octagon: { tags: 'shape polygon eight sides stop', anim: 'pop', svg: `
    <path class="s" d="${ngon(8, 9.75, -112.5)}"/>` },
  diamond: { tags: 'shape rhombus lozenge gem', anim: 'turn', svg: `
    <path class="s" d="${rotate(rect(5.75, 5.75, 12.5, 12.5, 2.25), 45)}"/>` },
  cube: { tags: '3d box shape geometry', anim: 'turn', svg: `
    <path class="s" d="M12 2.75 20 7.25v9.5L12 21.25 4 16.75v-9.5z"/><path d="M4 7.25 12 11.75l8-4.5"/><path d="M12 11.75v9.5"/>` },
  cylinder: { tags: '3d shape tube geometry', anim: 'pop', svg: `
    <path class="s" d="M5 6c0-1.66 3.13-3 7-3s7 1.34 7 3v12c0 1.66-3.13 3-7 3s-7-1.34-7-3z"/><path d="M5 6c0 1.66 3.13 3 7 3s7-1.34 7-3"/>` },
  cone: { tags: '3d shape geometry funnel', anim: 'pop', svg: `
    <path class="s" d="M12 3 4.75 17.5c0 1.93 3.25 3.5 7.25 3.5s7.25-1.57 7.25-3.5z"/><path d="M4.75 17.5c0-1.93 3.25-3.5 7.25-3.5s7.25 1.57 7.25 3.5"/>` },
  spade: { tags: 'cards suit poker game', anim: 'pop', svg: `
    <path class="s" d="M12 3c2.5 3 7.5 6 7.5 9.75A3.75 3.75 0 0 1 13 15.25L14 20h-4l1-4.75a3.75 3.75 0 0 1-6.5-2.5C4.5 9 9.5 6 12 3z"/>` },
  club: { tags: 'cards suit poker game clover', anim: 'pop', svg: `
    <path class="s" d="M12 3.5a3.75 3.75 0 0 1 3.4 5.35 3.75 3.75 0 1 1-2.65 6.4L13.5 20h-3l.75-4.75a3.75 3.75 0 1 1-2.65-6.4A3.75 3.75 0 0 1 12 3.5z"/>` },
  'star-of-life': { tags: 'medical asterisk star emergency', anim: 'turn', svg: `
    <path class="s" d="M10.25 3.5h3.5v5.47l4.74-2.74 1.75 3.03L15.5 12l4.74 2.74-1.75 3.03-4.74-2.74v5.47h-3.5v-5.47l-4.74 2.74-1.75-3.03L8.5 12 3.76 9.26l1.75-3.03 4.74 2.74z"/>` },
};
