import { union, circle } from '../helpers.mjs';
export const category = 'Music & Audio';
export default {
  guitar: { tags: 'instrument music acoustic strings', anim: 'wiggle', computed: true, svg: `
    <path class="s" d="${union(circle(7.75, 16.25, 5), circle(11.75, 12.25, 3.75))}"/><path d="m14.5 9.5 5-5"/><path d="m18 3 3 3"/><circle class="a" cx="10.25" cy="13.75" r="1.25"/><path class="a" d="m5.75 16.25 2 2"/>` },
  piano: { tags: 'keys keyboard instrument music', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M8.5 20v-5.5"/><path d="M15.5 20v-5.5"/><path class="a" d="M8.5 4v10.5M15.5 4v10.5M12 4v10.5"/>` },
  drum: { tags: 'percussion instrument music beat', anim: 'beat', svg: `
    <path class="s" d="M4 9.5C4 7.55 7.58 6 12 6s8 1.55 8 3.5v7c0 1.95-3.58 3.5-8 3.5s-8-1.55-8-3.5z"/><path d="M4 9.5c0 1.95 3.58 3.5 8 3.5s8-1.55 8-3.5"/><path class="a" d="m14.5 8 5-5.5M9.5 8 4.5 2.5"/>` },
  waveform: { tags: 'audio sound wave voice podcast', anim: 'beat', svg: `
    <path d="M3.5 10.5v3"/><path d="M7.5 7v10"/><path class="a" d="M11.5 4v16"/><path d="M15.5 8v8"/><path d="M19.5 10.5v3"/>` },
  'music-note': { tags: 'song single note sound', anim: 'bounce', svg: `
    <circle class="s" cx="8.5" cy="17.5" r="3"/><path d="M11.5 17.5V3.5l6 2.5v3.5l-6-2.5"/>` },
  'volume-low': { optical: true, tags: 'sound quiet speaker audio', anim: 'pop', svg: `
    <path class="s" d="M5 9h2.5L12 4.5v15L7.5 15H5a1.5 1.5 0 0 1-1.5-1.5v-3A1.5 1.5 0 0 1 5 9z"/><path class="a" d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>` },
  equalizer: { tags: 'mixer audio levels sound settings', anim: 'beat', svg: `
    <path d="M5 4v16"/><path d="M12 4v16"/><path d="M19 4v16"/><rect class="a" x="3" y="12" width="4" height="2.5" rx="1"/><rect class="a" x="10" y="7" width="4" height="2.5" rx="1"/><rect class="a" x="17" y="14.5" width="4" height="2.5" rx="1"/>` },
};
