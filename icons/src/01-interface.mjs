import { gear, star } from '../helpers.mjs';
export const category = 'Interface';
export default {
  home: { tags: 'house main start dashboard', anim: 'bounce', svg: `
    <path class="s" d="M3.5 10.25 12 3.5l8.5 6.75v8.25a2 2 0 0 1-2 2h-3.75v-4.75a1.5 1.5 0 0 0-1.5-1.5h-2.5a1.5 1.5 0 0 0-1.5 1.5v4.75H5.5a2 2 0 0 1-2-2z"/>` },
  search: { tags: 'find magnify lookup zoom', anim: 'tilt', svg: `
    <circle class="t" cx="10.75" cy="10.75" r="6.75"/><path d="m15.75 15.75 4.75 4.75"/>` },
  menu: { tags: 'hamburger navigation bars', anim: 'pop', svg: `
    <path d="M4 6.5h16"/><path d="M4 12h16"/><path d="M4 17.5h16"/>` },
  x: { tags: 'close cancel remove times', anim: 'turn', svg: `
    <path d="m6.5 6.5 11 11"/><path d="m17.5 6.5-11 11"/>` },
  plus: { tags: 'add new create', anim: 'turn', svg: `<path d="M12 5v14"/><path d="M5 12h14"/>` },
  minus: { tags: 'subtract remove less', anim: 'pop', svg: `<path d="M5 12h14"/>` },
  check: { tags: 'done ok confirm tick success', anim: 'draw', svg: `<path d="m5 12.75 4.5 4.5 9.5-10"/>` },
  settings: { tags: 'gear cog preferences options', anim: 'turn', computed: true, svg: `
    <path class="s" d="${gear(12, 12, 9.5, 7, 6, 0.17, 0.31)}"/><circle cx="12" cy="12" r="3"/>` },
  bell: { tags: 'notification alert alarm', anim: 'wiggle', svg: `
    <path class="s" d="M6 15.5V10a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 2.5V4"/><path d="M10.25 20a1.75 1.75 0 0 0 3.5 0"/>` },
  heart: { tags: 'love like favorite', anim: 'beat', svg: `
    <path class="s" d="M12 20C8 17.5 3.5 14 3.5 9.25A4.75 4.75 0 0 1 8.25 4.5c1.6 0 2.9.8 3.75 2 .85-1.2 2.15-2 3.75-2a4.75 4.75 0 0 1 4.75 4.75C20.5 14 16 17.5 12 20z"/>` },
  user: { tags: 'person account profile avatar', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="7.75" r="4"/><path class="s" d="M4.5 20c0-3.6 3.35-6.25 7.5-6.25s7.5 2.65 7.5 6.25a.75.75 0 0 1-.75.75H5.25A.75.75 0 0 1 4.5 20z"/>` },
  lock: { tags: 'secure private password closed', anim: 'rise@shackle', svg: `
    <rect class="s" x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path data-part="shackle" d="M8 10.5v-3a4 4 0 0 1 8 0v3"/><path d="M12 14.75v2"/>` },
  unlock: { tags: 'open unsecure access', anim: 'rise@shackle', svg: `
    <rect class="s" x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path data-part="shackle" d="M8 10.5v-3a4 4 0 0 1 7.76-1.37"/><path d="M12 14.75v2"/>` },
  eye: { tags: 'view show visible watch', anim: 'blink', svg: `
    <path class="s" d="M2.5 12c2-4.5 5.5-7 9.5-7s7.5 2.5 9.5 7c-2 4.5-5.5 7-9.5 7s-7.5-2.5-9.5-7z"/><circle cx="12" cy="12" r="3"/>` },
  'eye-off': { tags: 'hide hidden invisible', anim: 'pop', svg: `
    <path class="s" d="M2.5 12c2-4.5 5.5-7 9.5-7s7.5 2.5 9.5 7c-2 4.5-5.5 7-9.5 7s-7.5-2.5-9.5-7z"/><circle cx="12" cy="12" r="3"/><path class="x" d="m4 4 16 16"/>` },
  calendar: { tags: 'date schedule event day month', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>
    <circle class="f" cx="8" cy="14" r=".25"/><circle class="f" cx="12" cy="14" r=".25"/><circle class="f" cx="16" cy="14" r=".25"/><circle class="f" cx="8" cy="17" r=".25"/><circle class="f" cx="12" cy="17" r=".25"/>` },
  clock: { tags: 'time watch hour schedule', anim: 'sweep@hand', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path data-part="hand" d="M12 6.75V12l3.5 2.25"/>` },
  filter: { tags: 'funnel sort refine', anim: 'bounce', svg: `<path class="s" d="M4.5 4h15a1 1 0 0 1 .78 1.63L14 13.5v5.75a1.25 1.25 0 0 1-1.25 1.25h-1.5A1.25 1.25 0 0 1 10 19.25V13.5L3.72 5.63A1 1 0 0 1 4.5 4z"/>` },
  sliders: { tags: 'settings adjust controls equalizer', anim: 'pop', svg: `
    <path d="M4 7h8.5"/><path d="M17.5 7H20"/><circle class="s" cx="15" cy="7" r="2.5"/>
    <path d="M4 17h2.5"/><path d="M11.5 17H20"/><circle class="s" cx="9" cy="17" r="2.5"/>` },
  info: { tags: 'information about details help', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M12 11v5.5"/><circle class="f" cx="12" cy="7.75" r=".5"/>` },
  'alert-circle': { tags: 'warning error exclamation', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M12 7.5V13"/><circle class="f" cx="12" cy="16.25" r=".5"/>` },
  'alert-triangle': { tags: 'warning caution danger exclamation', anim: 'shake', svg: `
    <path class="s" d="M10.27 4.5a2 2 0 0 1 3.46 0l7.36 12.75a2 2 0 0 1-1.73 3H4.64a2 2 0 0 1-1.73-3z"/><path d="M12 9.5v4"/><circle class="f" cx="12" cy="16.75" r=".5"/>` },
  'help-circle': { tags: 'question support faq', anim: 'tada', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.45 2.31c-.57.24-.95.8-.95 1.42v.27"/><circle class="f" cx="12" cy="16.75" r=".5"/>` },
  'check-circle': { tags: 'success done complete verified', anim: 'draw', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="m8 12.25 2.75 2.75L16 9.75"/>` },
  'x-circle': { tags: 'close cancel error remove', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>` },
  'plus-circle': { tags: 'add new create', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M12 8v8"/><path d="M8 12h8"/>` },
  'minus-circle': { tags: 'remove subtract', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M8 12h8"/>` },
  loader: { tags: 'loading spinner progress wait busy', anim: 'spin', svg: `
    <circle class="g" cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9"/>` },
  'more-horizontal': { tags: 'ellipsis dots options overflow', anim: 'pop', svg: `
    <circle class="f" cx="5.5" cy="12" r=".75"/><circle class="f" cx="12" cy="12" r=".75"/><circle class="f" cx="18.5" cy="12" r=".75"/>` },
  'more-vertical': { tags: 'ellipsis dots options kebab', anim: 'pop', svg: `
    <circle class="f" cx="12" cy="5.5" r=".75"/><circle class="f" cx="12" cy="12" r=".75"/><circle class="f" cx="12" cy="18.5" r=".75"/>` },
  grid: { tags: 'apps layout tiles dashboard', anim: 'tada', svg: `
    <rect class="s" x="3.5" y="3.5" width="7" height="7" rx="2"/><rect class="s" x="13.5" y="3.5" width="7" height="7" rx="2"/>
    <rect class="s" x="3.5" y="13.5" width="7" height="7" rx="2"/><rect class="s" x="13.5" y="13.5" width="7" height="7" rx="2"/>` },
  list: { tags: 'bullets items rows', anim: 'nudge-right', svg: `
    <path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/>
    <circle class="f" cx="4.5" cy="6" r=".5"/><circle class="f" cx="4.5" cy="12" r=".5"/><circle class="f" cx="4.5" cy="18" r=".5"/>` },
  'log-out': { tags: 'sign out exit leave', anim: 'nudge-right@arrow', svg: `
    <path d="M9.5 20.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5h3.5"/><path class="a" data-part="arrow" d="M15.5 16.5 20 12l-4.5-4.5M20 12H9.5"/>` },
  'log-in': { tags: 'sign in enter login', anim: 'nudge-right@arrow', svg: `
    <path d="M14.5 3.5H18A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5h-3.5"/><path class="a" data-part="arrow" d="M10 16.5l4.5-4.5L10 7.5M14.5 12H4"/>` },
  bookmark: { tags: 'save favorite read later', anim: 'bounce', svg: `
    <path class="s" d="M6 6a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 18 6v14.5l-6-4-6 4z"/>` },
  tag: { tags: 'label price category', anim: 'swing', svg: `
    <path class="s" d="M3.5 5.5v5.17a2 2 0 0 0 .59 1.41l7.83 7.83a2 2 0 0 0 2.83 0l5.17-5.17a2 2 0 0 0 0-2.83L12.09 4.09a2 2 0 0 0-1.42-.59H5.5a2 2 0 0 0-2 2z"/><circle class="f" cx="8" cy="8" r=".75"/>` },
  zap: { tags: 'lightning flash power energy fast', anim: 'flash', svg: `
    <path class="s" d="M13.5 2.5 4.5 13.5H12l-1.5 8 9-11H12z"/>` },
  globe: { tags: 'world earth internet language web', anim: 'tilt', svg: `
    <circle class="t" cx="12" cy="12" r="9.5"/><path d="M12 2.5c-2.5 2.6-3.75 5.75-3.75 9.5s1.25 6.9 3.75 9.5c2.5-2.6 3.75-5.75 3.75-9.5S14.5 5.1 12 2.5z"/><path d="M2.5 12h19"/>` },
  'map-pin': { tags: 'location place marker address', anim: 'bounce', svg: `
    <path class="s" d="M12 21.5s-7-5.75-7-11.75a7 7 0 0 1 14 0c0 6-7 11.75-7 11.75z"/><circle cx="12" cy="9.75" r="2.5"/>` },
  share: { tags: 'network social connect send', anim: 'pop', svg: `
    <circle class="s" cx="18" cy="5.5" r="2.5"/><circle class="s" cx="6" cy="12" r="2.5"/><circle class="s" cx="18" cy="18.5" r="2.5"/>
    <path d="m8.2 10.8 7.6-4.1"/><path d="m8.2 13.2 7.6 4.1"/>` },
  copy: { tags: 'duplicate clipboard clone', anim: 'nudge-out', svg: `
    <rect class="s" x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>` },
  trash: { tags: 'delete remove bin garbage', anim: 'lift@lid', svg: `
    <path data-part="lid" d="M4 6.5h16M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5"/>
    <path class="s" d="M5.75 6.5h12.5l-.9 12.6a2 2 0 0 1-2 1.9H8.65a2 2 0 0 1-2-1.9z"/><path d="M10 10.5v6"/><path d="M14 10.5v6"/>` },
  edit: { tags: 'pencil write compose modify', anim: 'wiggle', svg: `
    <path class="s" d="M15.5 4.5a2.12 2.12 0 0 1 3 0l1 1a2.12 2.12 0 0 1 0 3L9 19l-5 1 1-5z"/><path d="m13.5 6.5 4 4"/>` },
  download: { tags: 'save get import arrow down', anim: 'nudge-down@arrow', svg: `
    <path data-part="arrow" d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5"/><path d="M3.5 15.5V18a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5v-2.5"/>` },
  upload: { tags: 'send export arrow up', anim: 'nudge-up@arrow', svg: `
    <path data-part="arrow" d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M3.5 15.5V18a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5v-2.5"/>` },
  'external-link': { tags: 'open new window link out', anim: 'nudge-out@arrow', svg: `
    <path d="M19.5 13.5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V7A2.5 2.5 0 0 1 6 4.5h4.5"/><path data-part="arrow" d="M14.5 3.5h6v6M20.5 3.5l-9 9"/>` },
  refresh: { tags: 'reload rotate sync repeat', anim: 'turn', computed: true, svg: `
    <path d="M18.93 8.75A8 8 0 1 1 12 4.75"/><path d="M9.88 2.63 12 4.75 9.88 6.87"/>` },
  undo: { tags: 'back revert history', anim: 'nudge-left', svg: `
    <path d="M8 4.5 4 8.5l4 4"/><path d="M4 8.5h10.5a5.5 5.5 0 0 1 0 11H10"/>` },
  redo: { tags: 'forward repeat history', anim: 'nudge-right', svg: `
    <path d="m16 4.5 4 4-4 4"/><path d="M20 8.5H9.5a5.5 5.5 0 0 0 0 11H14"/>` },
  maximize: { tags: 'expand fullscreen enlarge', anim: 'pop', svg: `
    <path d="M14.5 3.5h6v6"/><path d="m20.5 3.5-6.5 6.5"/><path d="M9.5 20.5h-6v-6"/><path d="M3.5 20.5 10 14"/>` },
  minimize: { tags: 'shrink collapse exit fullscreen', anim: 'pop', svg: `
    <path d="M14.5 4.5v5h5"/><path d="m20.5 3.5-6 6"/><path d="M9.5 19.5v-5h-5"/><path d="m3.5 20.5 6-6"/>` },
  star: { tags: 'favorite rating bookmark best', anim: 'spin', computed: true, svg: `<path class="s" d="${star(12, 12.6, 9.5, 4.6)}"/>` },
  'bell-ring': { tags: 'notification alarm ringing alert', anim: 'shake', svg: `
    <path class="s" d="M6 15.5V10a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 2.5V4"/><path d="M10.25 20a1.75 1.75 0 0 0 3.5 0"/><path class="a" d="M3 9.5a9 9 0 0 1 2-5"/><path class="a" d="M21 9.5a9 9 0 0 0-2-5"/>` },
  'calendar-check': { tags: 'date schedule done event booked', anim: 'draw', svg: `
    <rect class="s" x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/><path class="a" d="m9 15.25 2 2 4-4"/>` },
  'alarm-clock': { tags: 'wake time morning reminder', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="13" r="7.5"/><path class="a" d="M12 9.5V13l2.5 1.5"/><path d="M3.5 6.5l3-3"/><path d="m20.5 6.5-3-3"/><path d="m6.5 19.5-1.5 1.5"/><path d="m17.5 19.5 1.5 1.5"/>` },
  hourglass: { tags: 'time wait loading timer', anim: 'turn', svg: `
    <path d="M6 3h12"/><path d="M6 21h12"/><path class="s" d="M7.5 3v2.5c0 2.5 4.5 4 4.5 6.5s-4.5 4-4.5 6.5V21h9v-2.5c0-2.5-4.5-4-4.5-6.5s4.5-4 4.5-6.5V3z"/><path class="a" d="M9.5 19h5c0-1-1.25-2-2.5-2.5-1.25.5-2.5 1.5-2.5 2.5z"/>` },
  timer: { tags: 'stopwatch time countdown speed', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="13.25" r="7.25"/><path d="M9.75 3h4.5"/><path d="M12 3v3"/><path class="a" d="m12 13.25 3-3"/><path d="m18 6.5 1.5-1.5"/>` },
  'zoom-in': { tags: 'magnify enlarge plus bigger', anim: 'pop', svg: `
    <circle class="t" cx="10.75" cy="10.75" r="6.75"/><path d="m15.75 15.75 4.75 4.75"/><path class="a" d="M10.75 8v5.5M8 10.75h5.5"/>` },
  'zoom-out': { tags: 'magnify reduce minus smaller', anim: 'pop', svg: `
    <circle class="t" cx="10.75" cy="10.75" r="6.75"/><path d="m15.75 15.75 4.75 4.75"/><path class="a" d="M8 10.75h5.5"/>` },
  pin: { tags: 'pushpin attach save stick', anim: 'nudge-down', svg: `
    <path class="s" d="M10 3.5h4v5l3.5 4V14h-11v-1.5l3.5-4z"/><path d="M8.5 3.5h7"/><path d="M12 14v7"/>` },
  sidebar: { tags: 'layout panel navigation drawer', anim: 'slide', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/><path class="a" d="M5.5 8h1M5.5 11h1"/>` },
  'toggle-right': { tags: 'switch on enable setting', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="6.5" width="19" height="11" rx="5.5"/><circle class="a" cx="16" cy="12" r="3"/>` },
  command: { tags: 'keyboard shortcut mac cmd', anim: 'pop', svg: `
    <path d="M9 9H6.5A2.5 2.5 0 1 1 9 6.5v11A2.5 2.5 0 1 1 6.5 15h11a2.5 2.5 0 1 1-2.5 2.5v-11A2.5 2.5 0 1 1 17.5 9z"/>` },
  hash: { tags: 'hashtag number channel tag', anim: 'pop', svg: `<path d="M4 9h16M4 15h16M10 3.5 8 20.5M16 3.5l-2 17"/>` },
  history: { tags: 'recent time past log undo', anim: 'turn-back', svg: `
    <path d="M3.5 12a8.5 8.5 0 1 0 2.49-6.01L3.5 8.5"/><path d="M3.5 4v4.5H8"/><path class="a" d="M12 7.5V12l3 2"/>` },
  infinity: { tags: 'loop forever unlimited endless', anim: 'draw', svg: `
    <path d="M12 12c-2-2.5-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1.5 5.5-4s3.5-4 5.5-4a4 4 0 0 1 0 8c-2 0-3.5-1.5-5.5-4z"/>` },
  'qr-code': { tags: 'scan barcode code link', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="3.5" width="6" height="6" rx="1.5"/><rect class="s" x="14.5" y="3.5" width="6" height="6" rx="1.5"/><rect class="s" x="3.5" y="14.5" width="6" height="6" rx="1.5"/>
    <path class="a" d="M14.5 14.5H17M20.5 14.5v3M14.5 17.5v3h3M12 3.5V6M3.5 12H6M9.5 12H12v2.5"/><circle class="f" cx="20.5" cy="20.5" r=".25"/>` },
  dashboard: { tags: 'layout panels overview widgets', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="3.5" width="7" height="9" rx="1.5"/><rect class="s" x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect class="s" x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect class="s" x="3.5" y="15.5" width="7" height="5" rx="1.5"/>` },
  scan: { tags: 'qr camera capture focus', anim: 'flash', svg: `
    <path d="M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2"/><path class="a" d="M7 12h10"/>` },
};
