import { rotate } from '../helpers.mjs';
export const category = 'Household';
export default {
  lamp: { tags: 'light desk furniture bulb', anim: 'swing', svg: `
    <path class="s" d="M8 3.5h8l3 7H5z"/><path d="M12 10.5v10M8 20.5h8"/><path class="a" d="M15.75 10.5V14"/>` },
  sofa: { tags: 'couch furniture living room seat', anim: 'pop', svg: `
    <path class="s" d="M5 15V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7z"/><path class="s" d="M3.5 11A1.5 1.5 0 0 1 5 12.5V15h14v-2.5a1.5 1.5 0 1 1 3 0v4a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 16.5v-4A1.5 1.5 0 0 1 3.5 11z"/><path d="M4.5 18v2"/><path d="M19.5 18v2"/><path class="a" d="M12 5v10"/>` },
  bath: { tags: 'bathtub bathroom shower wash', anim: 'pop', svg: `
    <path class="s" d="M3 12h18v2.5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><path d="M5.5 12V5.75a2.25 2.25 0 0 1 4.25-1"/><path d="M7 19.5 6 21"/><path d="m17 19.5 1 1.5"/><path class="a" d="M9 8h2"/>` },
  door: { tags: 'entrance exit room open', anim: 'pop', svg: `
    <path class="s" d="M6 20.5V5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 5v15.5"/><path d="M3.5 20.5h17"/><circle class="f" cx="14.75" cy="12.5" r=".5"/>` },
  'washing-machine': { tags: 'laundry washer clothes appliance', anim: 'spin@drum', svg: `
    <rect class="s" x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M4 7h16"/><circle cx="12" cy="14" r="4.25"/><path class="a" data-part="drum" d="M9.5 14.5c1-.75 1.75-.75 2.5 0s1.5.75 2.5 0"/><circle class="f" cx="7" cy="4.75" r=".25"/><circle class="f" cx="9.5" cy="4.75" r=".25"/>` },
  fridge: { tags: 'refrigerator kitchen appliance cold', anim: 'pop', svg: `
    <rect class="s" x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M5 10h14"/><path class="a" d="M8.5 6v1.5"/><path class="a" d="M8.5 13v3"/>` },
  armchair: { tags: 'chair seat furniture lounge', anim: 'pop', svg: `
    <path class="s" d="M6 14.5V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v7.5z"/><path class="s" d="M4.5 10.5A1.5 1.5 0 0 1 6 12v2.5h12V12a1.5 1.5 0 1 1 3 0v4.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V12a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M6 18v2"/><path d="M18 18v2"/>` },
  fan: { tags: 'cooling air ventilation breeze desk', anim: 'spin@blades', computed: true, svg: `
    <circle class="s" cx="12" cy="10" r="7"/>
    ${[0, 120, 240].map((a) => `<path class="t" data-part="blades" d="${rotate('M11.25 9C10.25 7.25 10.5 5 12.25 5S14.5 7.25 13.25 9', a, 12, 10)}"/>`).join('')}
    <circle class="f a" cx="12" cy="10" r="1"/><path d="M12 17v3.5"/><path d="M8.5 20.5h7"/>` },
  'paint-roller': { tags: 'paint decorate wall renovate', anim: 'nudge-right', svg: `
    <rect class="s" x="3.5" y="3" width="14" height="5" rx="1.5"/><path d="M17.5 5.5h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H11a1 1 0 0 0-1 1v2"/><rect class="a" x="8.75" y="13.5" width="2.5" height="7" rx="1"/>` },
  hammer: { tags: 'tool build repair construction', anim: 'swing', svg: `
    <path d="m12.5 10.5-7.5 7.5a1.77 1.77 0 0 0 2.5 2.5l7.5-7.5"/><path class="s" d="M10 8 14 4h4l-1.5 1.5 3.5 3.5-4.5 4.5z"/>` },
  wrench: { tags: 'tool settings repair fix spanner', anim: 'wiggle', svg: `
    <path class="s" d="M14.5 3.5a5 5 0 0 0-4.65 6.85L4 16.2a2.12 2.12 0 0 0 3 3l5.85-5.85A5 5 0 0 0 20.25 8.4L17 11.5l-2.5-.5-.5-2.5 3.1-3.25A5 5 0 0 0 14.5 3.5z"/>` },
};
