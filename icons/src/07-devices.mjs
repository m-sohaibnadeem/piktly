import { polar } from '../helpers.mjs';
export const category = 'Devices';
const arc = (r) => { const [x1, y1] = polar(12, 18, r, 225); const [x2, y2] = polar(12, 18, r, 315); return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`; };
export default {
  smartphone: { tags: 'mobile phone cell device', anim: 'wiggle', svg: `<rect class="s" x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>` },
  tablet: { tags: 'ipad device screen', anim: 'pop', svg: `<rect class="s" x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/>` },
  laptop: { tags: 'computer notebook device', anim: 'pop', svg: `<path class="s" d="M4.5 15V6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V15"/><path class="s" d="M4.5 15h15l1.6 3.05a1 1 0 0 1-.9 1.45H3.8a1 1 0 0 1-.9-1.45z"/>` },
  monitor: { tags: 'desktop screen display computer', anim: 'pop', svg: `<rect class="s" x="2.5" y="3.5" width="19" height="13" rx="2.5"/><path d="M12 16.5v4"/><path d="M8 20.5h8"/>` },
  watch: { tags: 'smartwatch time wearable', anim: 'wiggle', svg: `
    <rect class="s" x="6" y="6" width="12" height="12" rx="3"/><path d="m8.5 6 .6-2.6a1 1 0 0 1 .97-.9h3.86a1 1 0 0 1 .97.9L15.5 6"/><path d="m8.5 18 .6 2.6a1 1 0 0 0 .97.9h3.86a1 1 0 0 0 .97-.9L15.5 18"/><path d="M12 9.5V12l1.5 1"/>` },
  keyboard: { tags: 'type input keys', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M8 15h8"/>
    <circle class="f" cx="6" cy="9.25" r=".25"/><circle class="f" cx="9.33" cy="9.25" r=".25"/><circle class="f" cx="12.67" cy="9.25" r=".25"/><circle class="f" cx="16" cy="9.25" r=".25"/><circle class="f" cx="18" cy="12" r=".25"/><circle class="f" cx="6" cy="12" r=".25"/><circle class="f" cx="10" cy="12" r=".25"/><circle class="f" cx="14" cy="12" r=".25"/>` },
  mouse: { tags: 'pointer click device', anim: 'bounce', svg: `<rect class="s" x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 6.5v3"/>` },
  wifi: { tags: 'wireless internet network signal', anim: 'flash', computed: true, svg: `
    <path d="${arc(13.5)}"/><path d="${arc(9)}"/><path d="${arc(4.5)}"/><circle class="f" cx="12" cy="18" r=".5"/>` },
  bluetooth: { tags: 'wireless connect pair', anim: 'pop', svg: `<path d="m7 7 10 10-5 4.5v-19l5 4.5L7 17"/>` },
  battery: { tags: 'power charge energy level', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="7" width="16" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path class="a" d="M6.25 10.5v3M9.5 10.5v3"/>` },
  'battery-charging': { tags: 'power charging energy plug', anim: 'flash', svg: `
    <rect class="s" x="2.5" y="7" width="16" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="m11.5 9.25-2.5 3h3l-2.5 3"/>` },
  cpu: { tags: 'chip processor hardware', anim: 'pop', svg: `<rect class="s" x="5.5" y="5.5" width="13" height="13" rx="2.5"/><rect class="a" x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9.5 2.75V5.5M14.5 2.75V5.5M9.5 18.5v2.75M14.5 18.5v2.75M2.75 9.5H5.5M2.75 14.5H5.5M18.5 9.5h2.75M18.5 14.5h2.75"/>` },
  server: { tags: 'hosting rack backend storage', anim: 'pop', svg: `
    <rect class="s" x="3" y="3.5" width="18" height="7" rx="2"/><rect class="s" x="3" y="13.5" width="18" height="7" rx="2"/>
    <circle class="f" cx="7" cy="7" r=".5"/><circle class="f" cx="7" cy="17" r=".5"/><path d="M12 7h5"/><path d="M12 17h5"/>` },
  database: { tags: 'storage data sql records', anim: 'bounce', svg: `
    <path class="s" d="M4 5.75c0-1.66 3.58-3 8-3s8 1.34 8 3v12.5c0 1.66-3.58 3-8 3s-8-1.34-8-3z"/><path d="M4 5.75c0 1.66 3.58 3 8 3s8-1.34 8-3"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>` },
  plug: { tags: 'power electric connect socket', anim: 'nudge-up', svg: `
    <path d="M9 2.5V7"/><path d="M15 2.5V7"/><path class="s" d="M6 7h12v3.5a6 6 0 0 1-12 0z"/><path d="M12 16.5v5"/>` },
  power: { tags: 'on off shutdown start', anim: 'pop', svg: `<path d="M12 2.5V11"/><path d="M17.66 6.34a8 8 0 1 1-11.32 0"/>` },
  'hard-drive': { tags: 'storage disk hdd data', anim: 'pop', svg: `
    <path d="M3 14 5.4 6.4A2 2 0 0 1 7.3 5h9.4a2 2 0 0 1 1.9 1.4L21 14"/><rect class="s" x="3" y="14" width="18" height="6" rx="2"/><circle class="f" cx="17.5" cy="17" r=".5"/><circle class="f" cx="15" cy="17" r=".5"/>` },
  router: { tags: 'wifi network internet modem', anim: 'flash', svg: `
    <rect class="s" x="3" y="13" width="18" height="7" rx="2"/><path d="M7 13 5.5 5"/><path d="m17 13 1.5-8"/><circle class="f" cx="7" cy="16.5" r=".5"/><circle class="f" cx="10" cy="16.5" r=".5"/><path class="a" d="M13.5 16.5h4"/>` },
  speaker: { tags: 'audio sound music hifi', anim: 'beat', svg: `
    <rect class="s" x="5" y="3" width="14" height="18" rx="2.5"/><circle class="a" cx="12" cy="14.5" r="3.5"/><circle cx="12" cy="7.5" r="1"/>` },
  bot: { tags: 'robot ai assistant automation', anim: 'wiggle', svg: `
    <rect class="s" x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4.5"/><circle class="f" cx="12" cy="3.75" r=".5"/><path class="a" d="M9 12.5v2M15 12.5v2"/><path d="M2.25 12.5V16M21.75 12.5V16"/>` },
  'sd-card': { tags: 'memory storage card camera', anim: 'pop', svg: `
    <path class="s" d="M7.5 3h8L19 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-13A2.5 2.5 0 0 1 7.5 3z"/><path class="a" d="M9 6.5V9M12 6.5V9M15 6.5V9"/>` },
  gauge: { tags: 'speed meter performance dashboard', anim: 'turn', svg: `
    <path class="s" d="M5.75 19.5a9 9 0 1 1 12.5 0z"/><path class="a" d="m12 13 3.5-4"/><circle class="f" cx="12" cy="13" r=".75"/><path d="M6.5 13H7M17 13h.5M12 7.5V8"/>` },
};
