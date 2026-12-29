import { rays, union, circle, rect, polar } from '../helpers.mjs';
export const category = 'Weather & Nature';
const cloudBig = union(circle(7.25, 15.5, 4), circle(12.75, 11.5, 6), circle(17.25, 16, 3.5), rect(7.25, 14, 10, 5.5));
const cloudTop = union(circle(7.5, 11, 3.5), circle(12.5, 8, 5), circle(17, 11.5, 3), rect(7.5, 10, 9.5, 4.5));
const flake = (() => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = -90 + i * 60; const [tx, ty] = polar(12, 12, 6.75, a);
    const [l1x, l1y] = polar(12, 12, 9.4, a - 17); const [l2x, l2y] = polar(12, 12, 9.4, a + 17);
    d += `M${l1x} ${l1y}L${tx} ${ty}L${l2x} ${l2y}`;
  }
  return d;
})();
export default {
  sun: { tags: 'light day bright weather', anim: 'turn', computed: true, svg: `<circle class="s" cx="12" cy="12" r="4"/><path d="${rays(12, 12, 7.25, 9.5, 8, -90)}"/>` },
  moon: { tags: 'night dark sleep theme', anim: 'tilt', svg: `<path class="s" d="M20.5 14.25A8.5 8.5 0 1 1 9.75 3.5a6.75 6.75 0 0 0 10.75 10.75z"/>` },
  cloud: { tags: 'weather sky storage', anim: 'float', computed: true, svg: `<path class="s" d="${cloudBig}"/>` },
  'cloud-rain': { tags: 'weather rain storm', anim: 'float', computed: true, svg: `
    <path class="s" d="${cloudTop}"/><path class="a" d="m8 17.5-1 3"/><path class="a" d="m12.25 17.5-1 3"/><path class="a" d="m16.5 17.5-1 3"/>` },
  'cloud-lightning': { tags: 'storm thunder weather', anim: 'flash', computed: true, svg: `
    <path class="s" d="${cloudTop}"/><path class="x" d="m13 12.5-2.5 4h4L12 21"/>` },
  'cloud-snow': { tags: 'snow winter weather cold', anim: 'float', computed: true, svg: `
    <path class="s" d="${cloudTop}"/><circle class="f" cx="8" cy="18" r=".25"/><circle class="f" cx="12" cy="18" r=".25"/><circle class="f" cx="16" cy="18" r=".25"/><circle class="f" cx="10" cy="21" r=".25"/><circle class="f" cx="14" cy="21" r=".25"/>` },
  snowflake: { tags: 'winter cold freeze', anim: 'turn', computed: true, svg: `<path d="${rays(12, 12, 0, 9.5, 6, -90)}"/><path d="${flake}"/>` },
  wind: { tags: 'air breeze weather', anim: 'float', svg: `<path d="M3.75 10H14a2.25 2.25 0 1 0-2.25-2.25"/><path d="M3.75 13.5h14.5a2.25 2.25 0 1 1-2.25 2.25"/><path d="M3.75 17h6"/>` },
  umbrella: { tags: 'rain protection insurance', anim: 'swing', svg: `<path class="s" d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z"/><path d="M12 12v6.5a2 2 0 0 1-4 0"/>` },
  droplet: { tags: 'water liquid drop humidity', anim: 'bounce', svg: `
    <path class="s" d="M12 3.5s6.5 6.4 6.5 11a6.5 6.5 0 0 1-13 0c0-4.6 6.5-11 6.5-11z"/><path class="a" d="M9 15a3 3 0 0 0 2.5 2.75"/>` },
  flame: { tags: 'fire hot trending burn', anim: 'beat', svg: `
    <path class="s" d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-4-3-6.5-4-10.5-1.5 1-3 3-3 5.5-1-.75-2-2-2.25-3-2 1.75-3.75 4.5-3.75 8A6.5 6.5 0 0 0 12 21.5z"/>
    <path d="M12 18.5a2.5 2.5 0 0 0 2.5-2.5c0-1.75-1.5-3-2.5-4.5-1 1.5-2.5 2.75-2.5 4.5a2.5 2.5 0 0 0 2.5 2.5z"/>` },
  leaf: { tags: 'nature eco plant green', anim: 'swing', svg: `<path class="s" d="M5 19C5 10.5 10 4.5 20 4c-.5 10-6.5 15-15 15z"/><path d="m3.5 20.5 10-10"/>` },
  thermometer: { tags: 'temperature heat weather', anim: 'bounce', svg: `
    <path class="s" d="M14.5 13.5V4.75a2.5 2.5 0 0 0-5 0v8.75A4.25 4.25 0 1 0 14.5 13.5z"/><path d="M12 17V8.5"/>` },
  sunrise: { tags: 'morning dawn day', anim: 'nudge-up@sun', svg: `<path class="s" data-part="sun" d="M7.5 14.5a4.5 4.5 0 0 1 9 0z"/><path d="M3 14.5h18"/><path d="M7 18h10"/><path d="M12 8V6"/><path d="m7.4 9.9-1.41-1.41"/><path d="m16.6 9.9 1.41-1.41"/>` },
  tree: { tags: 'pine forest nature park', anim: 'swing', svg: `
    <path class="s" d="M12 3 6.5 10h2.75L5.5 15.5h13L14.75 10h2.75z"/><path d="M12 15.5v5"/>` },
  flower: { tags: 'blossom spring garden nature', anim: 'turn', computed: true, svg: `
    <path class="s" d="${union(circle(12, 5.75, 2.75), circle(15.25, 9, 2.75), circle(12, 12.25, 2.75), circle(8.75, 9, 2.75), circle(12, 9, 2.5))}"/><circle class="a" cx="12" cy="9" r="1.75"/>
    <path d="M12 15v6"/><path class="t" d="M12 19c-2.5 0-4-1.5-4.5-3.5 2.5 0 4 1.5 4.5 3.5zM12 18.5c2.5 0 4-1.5 4.5-3.5-2.5 0-4 1.5-4.5 3.5z"/>` },
  sprout: { tags: 'plant grow seedling eco', anim: 'rise', svg: `
    <path d="M12 21v-8.5"/><path class="s" d="M12 13.5C12 10 9.5 7.5 5 7.5c0 3.5 2.5 6 7 6z"/><path class="s" d="M12 11c0-3.5 2.5-6 7-6 0 3.5-2.5 6-7 6z"/><path d="M7.5 21h9"/>` },
  rainbow: { tags: 'weather colors pride sky', anim: 'draw', svg: `
    <path d="M3 16.5a9 9 0 0 1 18 0"/><path class="a" d="M6 16.5a6 6 0 0 1 12 0"/><path d="M9 16.5a3 3 0 0 1 6 0"/>` },
  waves: { tags: 'water ocean sea beach', anim: 'float', svg: `
    <path d="M2.5 7.5q1.58-1.5 3.17 0t3.16 0 3.17 0 3.17 0 3.16 0 3.17 0"/><path class="a" d="M2.5 12q1.58-1.5 3.17 0t3.16 0 3.17 0 3.17 0 3.16 0 3.17 0"/><path d="M2.5 16.5q1.58-1.5 3.17 0t3.16 0 3.17 0 3.17 0 3.16 0 3.17 0"/>` },
};
