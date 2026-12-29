// Security, places, home, music, celebrations, faces, science, clothing and tools.
import { polar, rotate } from '../helpers.mjs';
export const category = 'Security';
const B = { category: 'Buildings' }; const HH = { category: 'Household' }; const MU = { category: 'Music & Audio' };
const CE = { category: 'Holidays & Celebration' }; const EM = { category: 'Emoji' }; const AC = { category: 'Accessibility' };
const SC = { category: 'Science & Space' }; const CL = { category: 'Clothing & Fashion' };
const SHIELD = 'M12 2.5 19.5 5.5V11c0 4.9-3.2 8.6-7.5 10.5C7.7 19.6 4.5 15.9 4.5 11V5.5z';
const face = '<circle class="s" cx="12" cy="12" r="9.5"/>';
const eyes = '<circle class="f" cx="9" cy="9.75" r=".5"/><circle class="f" cx="15" cy="9.75" r=".5"/>';
const P = (cx, cy, r, a) => polar(cx, cy, r, a).map((v) => +v.toFixed(2)).join(' ');

export default {
  'key-round': { tags: 'password access passkey login', anim: 'tilt', svg: `
    <circle class="s" cx="15.5" cy="8.5" r="5.5"/><circle class="f" cx="17" cy="7" r=".75"/><path d="M11.6 12.4 3.5 20.5M7 17l2.5 2.5M9.25 14.75l1.5 1.5"/>` },
  'lock-keyhole': { tags: 'secure private padlock locked', anim: 'rise@shackle', svg: `
    <rect class="s" x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path data-part="shackle" d="M8 10.5v-3a4 4 0 0 1 8 0v3"/><circle class="a" cx="12" cy="14.5" r="1.25"/><path class="a" d="M12 15.75v1.75"/>` },
  'shield-half': { tags: 'security protection partial guard', anim: 'pop', svg: `
    <path class="s" d="${SHIELD}"/><path class="a t" d="M12 2.5v19c-4.3-1.9-7.5-5.6-7.5-10.5V5.5z"/>` },
  skull: { tags: 'danger death poison pirate halloween', anim: 'shake', svg: `
    <path class="s" d="M12 2.5a8 8 0 0 0-8 8c0 2.5 1 4.5 3 5.75v2.75a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5v-2.75c2-1.25 3-3.25 3-5.75a8 8 0 0 0-8-8z"/><circle class="a" cx="9" cy="11.5" r="1.75"/><circle class="a" cx="15" cy="11.5" r="1.75"/><path d="M10.5 20.5v-2M13.5 20.5v-2"/>` },
  incognito: { tags: 'private browsing spy anonymous hidden', anim: 'pop', svg: `
    <path class="s" d="M5 10.5 6.75 4.5a1.5 1.5 0 0 1 2.1-.95L12 5l3.15-1.45a1.5 1.5 0 0 1 2.1.95L19 10.5z"/><path d="M2.5 10.5h19"/><circle class="a" cx="7.5" cy="16.5" r="2.75"/><circle class="a" cx="16.5" cy="16.5" r="2.75"/><path d="M10.25 16.5a2 2 0 0 1 3.5 0"/>` },
  'scan-eye': { tags: 'biometric iris face id recognition', anim: 'blink@eye', svg: `
    <path d="M3.5 8V6a2.5 2.5 0 0 1 2.5-2.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2"/><path class="s" data-part="eye" d="M6.5 12c1.5-2.5 3.25-3.75 5.5-3.75S16 9.5 17.5 12c-1.5 2.5-3.25 3.75-5.5 3.75S8 14.5 6.5 12z"/><circle class="a" data-part="eye" cx="12" cy="12" r="1.5"/>` },

  // buildings
  lighthouse: { ...B, tags: 'beacon coast harbor sea light', anim: 'flash@beam', svg: `
    <path class="s" d="M9.5 9h5l1.5 11.5H8z"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9M12 3.5v-1M6 20.5h12M8.75 14.5h6.5"/><path class="a" data-part="beam" d="M2.5 5.5 9 7M21.5 5.5 15 7"/>` },
  stadium: { ...B, tags: 'arena sports venue concert', anim: 'pop', svg: `
    <path class="s" d="M2.5 9.5c0-1.5 4.25-2.5 9.5-2.5s9.5 1 9.5 2.5v8c0 1.5-4.25 2.5-9.5 2.5s-9.5-1-9.5-2.5z"/><path class="a" d="M2.5 9.5c0 1.5 4.25 2.5 9.5 2.5s9.5-1 9.5-2.5"/><path d="M7 11.5v8M12 12v8M17 11.5v8M7 7.25V3.5l3 1.25-3 1.25"/>` },
  barn: { ...B, tags: 'farm ranch countryside agriculture', anim: 'pop', svg: `
    <path class="s" d="M3.5 10.5 7 4.5h10l3.5 6v10h-17z"/><rect x="8" y="13" width="8" height="7.5"/><path class="a" d="m8 13 8 7.5M16 13l-8 7.5M10.5 8.5h3"/>` },
  skyscraper: { ...B, tags: 'tower city office high rise', anim: 'rise', svg: `
    <path class="s" d="M7 21.5V6l5-3.5L17 6v15.5"/><path d="M3.5 21.5h17"/><path class="a" d="M10 9h4M10 12.5h4M10 16h4"/>` },
  igloo: { nudge: [0, -2], ...B, tags: 'ice house snow arctic winter', anim: 'pop', svg: `
    <path class="s" d="M2.5 20v-2.5a9.5 9.5 0 0 1 19 0V20z"/><path class="a" d="M8.75 20v-2.75a3.25 3.25 0 0 1 6.5 0V20"/><path d="M3.25 14.25h5M15.75 14.25h5M6.25 10.75h11.5M9.5 10.75V13M14.5 10.75V13"/>` },
  windmill: { ...B, tags: 'mill farm wind energy', anim: 'turn@blades', svg: `
    <path class="s" d="M10 10.5h4l1.5 10h-7z"/><path class="a" data-part="blades" d="M12 8.5 6 2.5M12 8.5l6-6M12 8.5l-6 6M12 8.5l6 6"/><circle class="f" cx="12" cy="8.5" r=".75"/><path d="M6.5 20.5h11"/>` },

  // household
  toilet: { ...HH, tags: 'bathroom wc restroom lavatory', anim: 'pop', svg: `
    <path class="s" d="M5.5 10.5h13a6.5 6.5 0 0 1-4 6v4h-5v-4a6.5 6.5 0 0 1-4-6z"/><path d="M8 10.5V4a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 4v6.5"/><path class="a" d="M10.5 5.5h3"/>` },
  shower: { nudge: [2.5, -0.25], ...HH, tags: 'bathroom wash water clean', anim: 'shake@drops', svg: `
    <path d="M4.5 21.5V6a3 3 0 0 1 6 0"/><path class="s" d="M7 8.5a3.5 3.5 0 0 1 7 0z"/><path class="a" data-part="drops" d="M8 12v1M10.5 12.5v1M13 12v1M9 16v1M11.75 16.5v1M14.5 15.75v1"/>` },
  microwave: { ...HH, tags: 'oven kitchen heat appliance', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="13" rx="2.5"/><rect class="a" x="5" y="7.5" width="10" height="8" rx="1"/><path d="M18 8v1.5M18 12v3.5M5 18v1.5M19 18v1.5"/>` },
  kettle: { ...HH, tags: 'tea boil water kitchen', anim: 'float@steam', svg: `
    <path class="s" d="M4 14.5a7 7 0 0 1 14 0v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path class="s" d="M17.5 12l3.75-1.75-1.25 5-2 1.5z"/><path d="M6 9C6.25 5.75 8.25 4 11 4s4.75 1.75 5 5"/><path class="a" d="M4 16h14"/><path class="a" data-part="steam" d="M20.5 3.5c-.5.6-.5 1.15 0 1.75s.5 1.15 0 1.75"/>` },
  toaster: { ...HH, tags: 'bread breakfast kitchen appliance', anim: 'nudge-up@toast', svg: `
    <path class="s" data-part="toast" d="M7.5 9.5V7.25A2.25 2.25 0 0 1 8.25 3h7.5a2.25 2.25 0 0 1 .75 4.25V9.5z"/><rect class="s" x="3" y="9.5" width="18" height="10.5" rx="3"/><path class="a" d="M17.25 13v3.5M6.5 16.5h6"/><path d="M6 20v1M18 20v1"/>` },
  broom: { ...HH, tags: 'sweep clean chores dust', anim: 'swing', svg: `
    <path d="m20.5 3.5-7.75 7.75"/><path class="s" d="m10.5 9 4.5 4.5-1 5.25c-.2 1.1-1.1 1.8-2.25 1.65C7.5 20 4 16.5 3.6 12.25 3.45 11.1 4.15 10.2 5.25 10z"/><path class="a" d="m8.25 12.5-2 2M11.5 15.75l-2 2"/>` },
  'potted-plant': { ...HH, tags: 'plant pot house garden decor', anim: 'swing', svg: `
    <path class="s" d="M6 14h12l-1.5 7h-9z"/><path d="M12 14V8"/><path class="a" d="M12 9c-3.5 0-5.5-2-6-5 3.5 0 5.5 2 6 5zM12 11.5c.25-3 2.25-5.5 6-6-.25 3.5-2.25 5.5-6 6z"/>` },
  'light-switch': { ...HH, tags: 'power toggle on off electricity', anim: 'pop', svg: `
    <rect class="s" x="5" y="2.5" width="14" height="19" rx="2.5"/><rect class="a" x="9.5" y="7" width="5" height="10" rx="1.5"/><path class="a" d="M9.5 12h5"/>` },

  // music
  trumpet: { ...MU, tags: 'brass horn jazz instrument', anim: 'tilt', svg: `
    <path class="s" d="M21.5 6.5v11c-2 0-4.5-1.5-6-3.5h-8v-4h8c1.5-2 4-3.5 6-3.5z"/><path d="M2.5 10.5v3M2.5 12h5M7.5 14v2.5a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V14"/><path class="a" d="M10 10V7.5M12.5 10V7.5"/>` },
  metronome: { ...MU, tags: 'tempo beat rhythm timing', anim: 'swing@arm', svg: `
    <path class="s" d="M9.5 3h5l4.5 17.5H5z"/><path d="M6.25 15.5h11.5"/><path class="a" data-part="arm" d="m12 15.5 4.5-9"/><circle class="a" data-part="arm" cx="14.75" cy="10" r="1"/>` },
  boombox: { ...MU, tags: 'stereo radio ghetto blaster speaker', anim: 'beat', svg: `
    <rect class="s" x="2.5" y="7.5" width="19" height="13" rx="2.5"/><path d="M7 7.5V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 17 5v2.5"/><circle class="a" cx="7.5" cy="14.5" r="2.75"/><circle class="a" cx="16.5" cy="14.5" r="2.75"/><path d="M10.75 10.5h2.5"/>` },
  'tuning-fork': { ...MU, tags: 'pitch tune frequency music', anim: 'shake', svg: `
    <path d="M9 2.5v8a3 3 0 0 0 6 0v-8"/><path d="M12 13.5v8"/><path class="a" d="M5.5 4.5c-1 1.25-1 3 0 4.25M18.5 4.5c1 1.25 1 3 0 4.25"/>` },

  // celebration
  candle: { ...CE, tags: 'light flame memorial birthday', anim: 'float@flame', svg: `
    <rect class="s" x="8.5" y="10.5" width="7" height="11" rx="1.25"/><path class="a" data-part="flame" d="M12 2.5c1.25 1.5 2 2.5 2 3.75a2 2 0 0 1-4 0c0-1.25.75-2.25 2-3.75z"/><path d="M12 8.25v2.25"/>` },
  snowman: { ...CE, tags: 'winter christmas snow holiday', anim: 'wiggle', svg: `
    <circle class="s" cx="12" cy="7" r="3.5"/><circle class="s" cx="12" cy="16" r="5.5"/><path class="a" d="M6.5 12.5 3 10.5M17.5 12.5l3.5-2"/><circle class="f" cx="12" cy="14.25" r=".5"/><circle class="f" cx="12" cy="17" r=".5"/><circle class="f" cx="10.75" cy="6.5" r=".4"/><circle class="f" cx="13.25" cy="6.5" r=".4"/>` },
  ornament: { ...CE, tags: 'bauble christmas tree decoration', anim: 'swing', svg: `
    <circle class="s" cx="12" cy="14" r="7.5"/><rect x="10" y="4.5" width="4" height="2.5" rx=".75"/><path d="M12 4.5V2.5"/><path class="a" d="M4.75 12.5c2.5 1.5 4.75 1.5 7.25 0s4.75-1.5 7.25 0M5 16.5c2.25 1.25 4.5 1.25 7 0s4.75-1.25 7 0"/>` },
  'theater-masks': { ...CE, tags: 'drama comedy tragedy acting stage', anim: 'tilt', svg: `
    <path class="s" d="M11.5 3c3 1 6.5 1 9.5 0v7c0 3.25-2 5.5-4.75 5.5S11.5 13.25 11.5 10z"/><path class="k s" d="M3 8c3 1 6.5 1 9.5 0v7c0 3.25-2 5.5-4.75 5.5S3 18.25 3 15z"/><circle class="o f" cx="6" cy="12.75" r=".25"/><circle class="o f" cx="9.5" cy="12.75" r=".25"/><path class="o a" d="M5.75 16a2.25 2.25 0 0 0 4 0"/><circle class="f" cx="18.25" cy="7.5" r=".25"/><path class="a" d="M16.25 12a2 2 0 0 1 2.5-.5"/>` },
  cheers: { ...CE, tags: 'toast celebrate champagne glasses', anim: 'shake', svg: `
    <path class="s" d="m4 5.5 5-1.5 1.5 5.5a3 3 0 0 1-5 1.5z"/><path class="s" d="m20 5.5-5-1.5-1.5 5.5a3 3 0 0 0 5 1.5z"/><path d="m8 11.5 1.75 6.5M6.25 19l4.5-1.25M16 11.5 14.25 18M17.75 19l-4.5-1.25"/><path class="a" d="M12 2.5V4M9.75 2.25l.5 1M14.25 2.25l-.5 1"/>` },

  // emoji
  crying: { ...EM, tags: 'tear sad cry upset face emoji', anim: 'shake', svg: `${face}${eyes}<path class="a" d="M8.5 16.5c.75-1.25 2-2 3.5-2s2.75.75 3.5 2"/><path class="a" d="M16 12.5c.75 1 1.25 1.75 1.25 2.25a1.25 1.25 0 0 1-2.5 0c0-.5.5-1.25 1.25-2.25z"/>` },
  kiss: { ...EM, tags: 'love smooch kissing face emoji', anim: 'beat', svg: `${face}${eyes}<path class="a" d="M11 13c1.5 0 2 .75 1.25 1.5.75.75.25 1.5-1.25 1.5"/>` },
  tongue: { ...EM, tags: 'silly playful joke face emoji', anim: 'wiggle', svg: `${face}${eyes}<path d="M8 13.5h8"/><path class="a" d="M10 13.5v1.5a2 2 0 0 0 4 0v-1.5"/>` },
  grimace: { ...EM, tags: 'awkward cringe nervous face emoji', anim: 'shake', svg: `
    ${face}${eyes}<path class="a" d="M8.25 13.25h7.5a1.75 1.75 0 0 1 0 3.5h-7.5a1.75 1.75 0 0 1 0-3.5zM12 13.25v3.5"/>` },
  dizzy: { ...EM, tags: 'confused dazed spinning face emoji', anim: 'turn', svg: `${face}<path d="m7.75 8.5 2.5 2.5M10.25 8.5l-2.5 2.5M13.75 8.5l2.5 2.5M16.25 8.5l-2.5 2.5"/><circle class="a" cx="12" cy="15.5" r="1.75"/>` },

  // accessibility
  cane: { ...AC, tags: 'blind walking stick visually impaired', anim: 'swing', svg: `
    <path d="M8 6a3 3 0 0 1 6 0v12"/><path class="a" d="M14 18v3.5"/>` },
  'hearing-aid': { nudge: [-1.75, 0.25], ...AC, tags: 'deaf hearing ear accessibility', anim: 'pop', svg: `
    <path class="s w" d="M6 9a6 6 0 0 1 12 0c0 3-2 4-3 5.5S14 18 11.5 19.5c-1.5.9-3.5.4-4-1.5C7 15.5 6 12.5 6 9z"/><path d="M6 9a6 6 0 0 1 12 0c0 3-2 4-3 5.5S14 18 11.5 19.5c-1.5.9-3.5.4-4-1.5"/><path class="a" d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1-.5 1.75-1.25 2.25"/><path class="a" d="M18.5 15.5a3.5 3.5 0 0 1-1.5 3.75M21.5 16.5a6.5 6.5 0 0 1-2.75 5"/>` },

  // science
  molecule: { ...SC, tags: 'chemistry atoms bond compound', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="3"/><circle class="a" cx="5" cy="5.5" r="2"/><circle class="a" cx="19" cy="6.5" r="2"/><circle class="a" cx="7" cy="19.5" r="2"/><path d="m6.5 7 3.25 3M17.25 7.75l-3 2.5M8 17.75l2.25-3.25"/>` },
  prism: { ...SC, tags: 'light spectrum optics rainbow refraction', anim: 'pop', svg: `
    <path class="s" d="M12 3.5 20 18H4z"/><path d="M2 12.5h6.5"/><path class="a" d="m15.5 11 6.5-2.5M16 12.5l6 .5M16.5 14l5 3"/>` },
  galaxy: { ...SC, tags: 'space milky way stars universe spiral', anim: 'turn', svg: `
    <path d="M14.5 12c0 1.5-1.2 2.5-2.75 2.5C9.5 14.5 8 12.9 8 10.75 8 7 11 4.25 15 4.25c2.5 0 4.5.75 6 2.25"/><path class="a" d="M9.5 12c0-1.5 1.2-2.5 2.75-2.5 2.25 0 3.75 1.6 3.75 3.75 0 3.75-3 6.5-7 6.5-2.5 0-4.5-.75-6-2.25"/><circle class="f" cx="12" cy="12" r=".25"/><circle class="f" cx="4.5" cy="7.5" r=".25"/><circle class="f" cx="19.5" cy="16.5" r=".25"/>` },
  orbit: { ...SC, tags: 'planet satellite space rotation', anim: 'spin', svg: `
    <circle class="s" cx="12" cy="12" r="3.5"/><path d="M19.4 8.5A8.5 8.5 0 1 1 15.5 4.25"/><circle class="a" cx="18.5" cy="5.5" r="1.75"/>` },

  // clothing
  cap: { nudge: [-0.75, 1.5], ...CL, tags: 'baseball hat headwear sport', anim: 'tilt', svg: `
    <path class="s" d="M4 15V12a8 8 0 0 1 16 0v3z"/><path class="a" d="M4 15h11.5c2.5 0 4.25.9 5.5 2.5H6.5A2.5 2.5 0 0 1 4 15z"/><path d="M12 4v-.5M12 4c-1.5 2-2 5-2 8"/>` },
  scarf: { ...CL, tags: 'winter neck warm knit', anim: 'swing', svg: `
    <path class="s" d="M13 10h5v8.5h-5zM6.5 10H11v5.5H6.5z"/><rect class="s" x="3.5" y="4" width="17" height="6" rx="2.5"/><path class="a" d="M13.75 18.5V21M15.5 18.5V21M17.25 18.5V21M7.5 15.5V18M10 15.5V18M8 4l3 6"/>` },
  shorts: { ...CL, tags: 'pants summer clothing trunks', anim: 'bounce', svg: `
    <path class="s" d="M5 3.5h14l1.5 15h-6.5L12 10l-2 8.5H3.5z"/><path class="a" d="M5 7h14"/>` },
  'high-heel': { ...CL, tags: 'shoe stiletto fashion pump', anim: 'tilt', svg: `
    <path class="s" d="M4 4.75c1.75 5 5.75 9.25 10.75 10.75l3 .9c2 .6 3.25 1.6 3.5 3.1H15.5c-3.75 0-6.5-2.25-8.75-5.75C4.75 10.75 3.5 7.75 4 4.75z"/><path class="a" d="M4.75 10.5 5.5 19.5"/>` },

  // tools, energy, education
  recycle: { category: 'Weather & Nature', tags: 'reuse eco sustainable environment green', anim: 'spin', computed: true, svg: `
    <path d="${[0, 120, 240].map((a) => `M${P(12, 12, 8, a - 78)}A8 8 0 0 1 ${P(12, 12, 8, a + 8)}`).join('')}"/><path class="a" d="${[0, 120, 240].map((a) => { const e = polar(12, 12, 8, a + 8); return `M${P(e[0], e[1], 3, a + 278 - 42)}L${e.join(' ')}L${P(e[0], e[1], 3, a + 278 + 42)}`; }).join('')}"/>` },
  screwdriver: { category: 'Household', tags: 'tool repair fix screw build', anim: 'turn', computed: true, svg: `
    <path class="s" d="${rotate('M10.75 1.75h2.5a1.75 1.75 0 0 1 1.75 1.75v5a2.5 2.5 0 0 1-2.5 2.5h-1A2.5 2.5 0 0 1 9 8.5v-5a1.75 1.75 0 0 1 1.75-1.75z', 45)}"/><path d="${rotate('M12 11V19', 45)}"/><path class="a" d="${rotate('M10.5 22h3L13 19h-2z', 45)}"/>` },
  saw: { category: 'Household', tags: 'tool cut wood carpentry', anim: 'nudge-right', svg: `
    <path class="s" d="M4.5 6.5H8V17H6a3.5 3.5 0 0 1-3.5-3.5v-5a2 2 0 0 1 2-2z"/><path class="s" d="M8 7.5l13.5 3V15L20 17l-1.5-2-1.5 2-1.5-2-1.5 2-1.5-2-1.5 2-1.5-2H8z"/><path class="a" d="M5.25 10v3"/>` },
  toolbox: { category: 'Household', tags: 'tools kit repair maintenance', anim: 'bounce', svg: `
    <rect class="s" x="2.5" y="7.5" width="19" height="13" rx="2.5"/><path d="M8.5 7.5V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2.5M2.5 13h19"/><rect class="a" x="10" y="11.5" width="4" height="3" rx=".75"/>` },
  'brick-wall': { category: 'Buildings', tags: 'bricks construction firewall masonry', anim: 'pop', svg: `
    <rect class="s" x="3" y="4" width="18" height="16" rx="2"/><path class="a" d="M3 9.5h18M3 14.5h18M9 4v5.5M15 4v5.5M12 9.5v5M6 14.5V20M18 14.5V20"/>` },
  ladder: { category: 'Household', tags: 'climb steps reach construction', anim: 'rise', svg: `
    <path class="s" d="M7 2.5v19M17 2.5v19"/><path class="a" d="M7 6.5h10M7 11h10M7 15.5h10M7 20h10"/>` },
  abacus: { category: 'Mathematics', tags: 'count calculate beads education', anim: 'nudge-right', svg: `
    <path class="s" d="M3.5 2.5v19M20.5 2.5v19"/><path d="M3.5 7h17M3.5 12h17M3.5 17h17"/><path class="a" d="M6.5 6v2M9 6v2M14 11v2M16.5 11v2M8 16v2M10.5 16v2M13 16v2"/>` },
  chalkboard: { category: 'Interface', tags: 'blackboard teach class lesson school', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="m7 16.5-2 5M17 16.5l2 5M12 16.5v2"/><path class="a" d="M6 8h5M6 11.5h8"/>` },
};
