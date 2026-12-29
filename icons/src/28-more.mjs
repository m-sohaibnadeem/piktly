// Gap-fillers whose primary category lives elsewhere in the taxonomy.
import { rays, polar } from '../helpers.mjs';
export const category = 'Interface';
const dots = (() => { let s = ''; for (let i = 0; i < 8; i++) { const [x, y] = polar(12, 12, 8, -90 + i * 45); s += `<circle class="${i < 3 ? 'f' : 'f g'}" cx="${x}" cy="${y}" r="${i < 3 ? 0.75 : 0.5}"/>`; } return s; })();
export default {
  // Animals
  dog: { category: 'Animals', tags: 'pet puppy animal canine', anim: 'wiggle', svg: `
    <path class="s" d="M12 5c3.5 0 5.5 2.25 5.5 5.5v3.25c0 4-2.5 6.75-5.5 6.75s-5.5-2.75-5.5-6.75V10.5C6.5 7.25 8.5 5 12 5z"/>
    <path class="s" d="M8.25 5.75C5.75 4.5 2.75 6 2.75 9.75V14c0 1.4 1.4 1.75 2.2.75 1-1.25 1.55-2.75 1.55-4.75 0-1.75.6-3.1 1.75-4.25zM15.75 5.75c2.5-1.25 5.5.25 5.5 4V14c0 1.4-1.4 1.75-2.2.75-1-1.25-1.55-2.75-1.55-4.75 0-1.75-.6-3.1-1.75-4.25z"/>
    <circle class="f" cx="9.75" cy="11" r=".5"/><circle class="f" cx="14.25" cy="11" r=".5"/><path class="f" d="M11.25 14h1.5l-.75.75z"/><path class="a" d="M10 16.75c.9.75 2 .5 2-1.5 0 2 1.1 2.25 2 1.5"/>` },
  rabbit: { category: 'Animals', tags: 'bunny easter pet animal', anim: 'bounce', svg: `
    <path class="s" d="M9.5 9.5C8 7.5 7.25 2.5 9 2.5s2.5 4 2.5 6.25"/><path class="s" d="M14.5 9.5c1.5-2 2.25-7 .5-7s-2.5 4-2.5 6.25"/><circle class="s" cx="12" cy="14.5" r="6"/><circle class="f" cx="9.75" cy="13.5" r=".5"/><circle class="f" cx="14.25" cy="13.5" r=".5"/><path class="a" d="M11 16.25h2"/>` },
  turtle: { category: 'Animals', tags: 'tortoise slow animal reptile', anim: 'nudge-right', svg: `
    <path class="s" d="M17.5 15.5v-3.25a2 2 0 0 1 2-2 2 2 0 0 1 2 2c0 1.9-1.25 3.25-4 3.25z"/><path class="s" d="M4.75 15.5h3v2a1.5 1.5 0 0 1-3 0zM12.75 15.5h3v2a1.5 1.5 0 0 1-3 0z"/><path class="s" d="M2.5 15.5a7.75 7.75 0 0 1 15.5 0z"/><path class="a" d="M6.75 15.25 8 12h4.5l1.25 3.25M8 12 6.5 9.75M12.5 12 14 9.75"/>` },
  snail: { category: 'Animals', tags: 'slow garden animal shell', anim: 'nudge-right', svg: `
    <circle class="s" cx="13" cy="11.5" r="6"/><path d="M2.5 19.5h14.5a4 4 0 0 0 4-4V9M21 9l-1.75-3M21 9l.5-3.25"/><path class="a" d="M13 11.5a1.5 1.5 0 0 1 3 0 3 3 0 0 1-6 0"/>` },
  bee: { category: 'Animals', tags: 'insect honey buzz nature', anim: 'float', svg: `
    <path class="s" d="M12 7c2.5 0 4 2.5 4 6s-1.5 7.5-4 7.5-4-4-4-7.5 1.5-6 4-6z"/><path class="a" d="M8.25 12h7.5M8.5 15.5h7"/><path class="t" d="M8.75 9.5C6.5 6.5 3 6 3 8.5s3 3 5.25 3M15.25 9.5C17.5 6.5 21 6 21 8.5s-3 3-5.25 3"/><path d="M10.5 7 9.5 4.5M13.5 7l1-2.5"/>` },
  // Sports
  'soccer-ball': { category: 'Games & Sports', tags: 'football sport ball game', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="m12 8 3.5 2.5-1.35 4h-4.3L8.5 10.5z"/><path d="M12 8V3M15.5 10.5l4.75-1.5M14.15 14.5l2.85 4M9.85 14.5 7 18.5M8.5 10.5 3.75 9"/>` },
  baseball: { category: 'Games & Sports', tags: 'sport ball game softball', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M6 4.6a10 10 0 0 1 0 14.8"/><path class="a" d="M18 4.6a10 10 0 0 0 0 14.8"/><path d="m7.6 7.75 1.4-.5M8.4 12h1.5M7.6 16.25l1.4.5M16.4 7.75 15 7.25M15.6 12h-1.5M16.4 16.25l-1.4.5"/>` },
  whistle: { nudge: [-0.5, -1], category: 'Games & Sports', tags: 'referee coach sport sound', anim: 'shake', svg: `
    <path class="s" d="M9.5 9H21v4l-6 .5A5.5 5.5 0 1 1 9.5 9z"/><path d="M14 9V6.5"/><circle class="a" cx="9.5" cy="14.5" r="1.5"/>` },
  'tennis-ball': { category: 'Games & Sports', tags: 'sport ball game racket', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M5.5 5.1a9.5 9.5 0 0 1 0 13.8"/><path class="a" d="M18.5 18.9a9.5 9.5 0 0 1 0-13.8"/>` },
  // Hands
  hand: { nudge: [1, 0.5], category: 'Hands & Gestures', tags: 'palm stop wave raise hi', anim: 'wiggle', svg: `
    <path class="s" d="M18 11.5V6.75a1.5 1.5 0 0 0-3 0V11V4.25a1.5 1.5 0 0 0-3 0V11V5.75a1.5 1.5 0 0 0-3 0v7.5l-1.85-1.85a1.62 1.62 0 0 0-2.3 2.3L8.5 17.4a7 7 0 0 0 5 2.1h.5a4 4 0 0 0 4-4z"/>` },
  'hand-pointer': { category: 'Hands & Gestures', tags: 'click tap finger touch point', anim: 'nudge-up', svg: `
    <path class="s" d="M9.5 13V4.5a1.5 1.5 0 0 1 3 0V11l3.95.8A2.5 2.5 0 0 1 18.5 14.3l-.3 3.4a3 3 0 0 1-3 2.8H11a3 3 0 0 1-2.4-1.2l-2.85-3.75a1.55 1.55 0 0 1 2.4-1.95z"/><path class="a" d="M5.5 7a6 6 0 0 1 1-2.5M16.5 7a6 6 0 0 0-1-2.5"/>` },
  'hand-heart': { category: 'Hands & Gestures', tags: 'charity care donate love support', anim: 'beat@heart', svg: `
    <path class="s" d="M3 14.5h2.5l3.5-1.5h3.5a1.5 1.5 0 0 1 0 3H10l4.5-.5L18.5 13a1.6 1.6 0 0 1 2 2.5l-4.75 3.75a4 4 0 0 1-2.5.75H3z"/><path class="a" data-part="heart" d="M13.5 10s-3.5-2-3.5-4.25a1.75 1.75 0 0 1 3.5-.75 1.75 1.75 0 0 1 3.5.75c0 2.25-3.5 4.25-3.5 4.25z"/>` },

  // Clothing
  shirt: { category: 'Clothing & Fashion', tags: 'tshirt clothes apparel fashion wear', anim: 'pop', svg: `
    <path class="s" d="M9 3.5c.5 1.25 1.6 2 3 2s2.5-.75 3-2l5.5 2.5-1.5 4.5-2.5-.75V20.5h-9V9.75L5 10.5 3.5 6z"/>` },
  tie: { category: 'Clothing & Fashion', tags: 'necktie suit formal business', anim: 'swing', svg: `
    <path class="s" d="M9.5 3.5h5L13.5 7h-3z"/><path class="s" d="M10.5 7h3L16 17.5l-4 3.5-4-3.5z"/>` },
  'hard-hat': { category: 'Construction', tags: 'helmet safety builder construction worker', anim: 'lift', svg: `
    <path class="s" d="M4.5 15V11a7.5 7.5 0 0 1 15 0v4"/><path d="M2.5 15h15.5c1.5 0 3.5.75 3.5 2.25 0 .75-.5 1.25-1.25 1.25H2.5z"/><path class="a" d="M12 3.5v2"/>` },
  // Energy
  'solar-panel': { category: 'Energy', tags: 'sun renewable power electricity green', anim: 'pop', svg: `
    <path class="s" d="M5 4.5h14l2 10H3z"/><path d="M12 4.5v10"/><path d="M4 9.5h16"/><path d="M12 14.5v6"/><path d="M8.5 20.5h7"/>` },
  'wind-turbine': { category: 'Energy', tags: 'renewable power wind energy green', anim: 'spin@blades', svg: `
    <path d="M12 11.5 11 21h2l-1-9.5"/><path class="s" data-part="blades" d="M12 9.5 12.5 2c.6 0 1.25 4 .25 7.5M13.75 10.75l6.25 4.1c-.3.5-4.1-.95-6.6-3.55M10.25 10.75 3.5 13.75c-.3-.5 2.85-3.1 6.4-3.95"/><circle class="a" cx="12" cy="10.5" r="1.5"/>` },
  'battery-low': { category: 'Energy', tags: 'power charge empty level warning', anim: 'flash', svg: `
    <rect class="s" x="2.5" y="7" width="16.5" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path class="a" d="M6 10.5v3"/>` },
  // Business
  'address-book': { category: 'Business', tags: 'contacts directory people phonebook', anim: 'pop', svg: `
    <rect class="s" x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M2.5 7h3M2.5 12h3M2.5 17h3"/><circle class="a" cx="12" cy="10" r="2.25"/><path class="a" d="M8.5 16.5a3.5 3.5 0 0 1 7 0"/>` },
  signature: { nudge: [0, -1], category: 'Business', tags: 'sign contract autograph agreement', anim: 'draw', svg: `
    <path d="M3 17.5c2.5-3 4.5-9.25 3-10.5-1.25-1-3 3.25-1.5 7.5 1 3 3.5 3 4.5-.5.5 1.75 2 2.5 3 1 .5 1 1.5 1.5 2.5.5"/><path class="a" d="M3 20.5h18"/>` },
  // Time
  'calendar-days': { category: 'Time', tags: 'date schedule month events', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/><circle class="f" cx="8" cy="13.5" r=".5"/><circle class="f" cx="12" cy="13.5" r=".5"/><circle class="f" cx="16" cy="13.5" r=".5"/><circle class="f" cx="8" cy="17" r=".5"/><circle class="f" cx="12" cy="17" r=".5"/><circle class="f" cx="16" cy="17" r=".5"/>` },
  stopwatch: { category: 'Time', tags: 'timer race lap speed', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4"/><path d="M12 2.5V6"/><path class="a" d="M12 13.5 14.5 11"/><path d="m18.5 6.5 1 1"/>` },
  // Social
  reply: { category: 'Social', tags: 'respond answer message back', anim: 'nudge-left', svg: `
    <path d="M9 7 4 12l5 5"/><path class="a" d="M4 12h9.5a6 6 0 0 1 6 6v.5"/>` },
  forward: { category: 'Social', tags: 'share send message next', anim: 'nudge-right', svg: `
    <path d="m15 7 5 5-5 5"/><path class="a" d="M20 12h-9.5a6 6 0 0 0-6 6v.5"/>` },
  repost: { category: 'Social', tags: 'retweet share boost reshare', anim: 'turn', svg: `
    <path d="m17 2.5 3 3-3 3"/><path d="M4 11.5v-2a4 4 0 0 1 4-4h12"/><path d="m7 21.5-3-3 3-3"/><path d="M20 12.5v2a4 4 0 0 1-4 4H4"/>` },
  // Logistics
  boxes: { category: 'Logistics', tags: 'packages stock inventory shipping', anim: 'bounce', svg: `
    <rect class="s" x="3" y="12" width="8.5" height="8.5" rx="1.5"/><rect class="s" x="12.5" y="12" width="8.5" height="8.5" rx="1.5"/><rect class="s" x="7.75" y="3.5" width="8.5" height="8.5" rx="1.5"/><path class="a" d="M6.25 12v2.5M15.75 12v2.5M11 3.5V6"/>` },
  dolly: { category: 'Logistics', tags: 'hand truck moving delivery cart', anim: 'nudge-right', svg: `
    <path d="M3 3.5h2l3 12h12.5"/><circle class="s" cx="9.5" cy="18.5" r="2"/><rect class="s" x="9.5" y="5.5" width="9" height="7" rx="1.25"/><path class="a" d="M12.5 5.5V8"/>` },
  // Photos
  images: { category: 'Photos & Images', tags: 'gallery photos album pictures', anim: 'pop', svg: `
    <path d="M6.5 3.5h11a3 3 0 0 1 3 3v11"/><rect class="s" x="3" y="7" width="14" height="14" rx="2.5"/><circle class="f" cx="7.75" cy="11.25" r="1"/><path class="a" d="m3.5 18 4-4 3.5 3.5 2-2 3.5 3.5"/>` },
  // Writing
  feather: { category: 'Writing', tags: 'quill write pen light', anim: 'float', svg: `
    <path class="s" d="M20 4C11 4 6 9 6 18l3-3h4.5a6 6 0 0 0 4-1.5L14 13l4.5-1.5C19.5 9.5 20 7 20 4z"/><path class="a" d="M16 8 4 20"/>` },
  pen: { nudge: [-0.5, 1], category: 'Writing', tags: 'ballpoint write sign draw', anim: 'wiggle', svg: `
    <path class="s" d="M16.5 3.75a2.12 2.12 0 0 1 3 3L8 18.25l-4 1 1-4z"/><path class="a" d="m14.5 5.75 3 3"/>` },
  // Education
  backpack: { category: 'Education', tags: 'school bag travel student hiking', anim: 'bounce', svg: `
    <path class="s" d="M5 11a7 7 0 0 1 14 0v8a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19z"/><path d="M9 4.5V3.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 3.5v1"/><path class="a" d="M8.5 21.5v-5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v5"/>` },
  library: { category: 'Education', tags: 'books shelf reading study', anim: 'pop', svg: `
    <path d="M4.5 3.5v17"/><path d="M8.5 3.5v17"/><path class="a" d="m12.5 4.5 3.9-1.05 4.15 15.5-3.9 1.05z"/><path d="M3 20.5h9.5"/>` },
  // Spinners
  'loader-dots': { category: 'Spinners', tags: 'loading spinner wait progress busy', anim: 'spin', svg: dots },
  'loader-orbit': { category: 'Spinners', tags: 'loading spinner sync wait busy', anim: 'spin', svg: `
    <circle class="g" cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9"/><path class="a" d="M12 21a9 9 0 0 1-9-9"/>` },
  'loader-sun': { category: 'Spinners', tags: 'loading spinner rays wait busy', anim: 'spin', svg: `
    <path d="${rays(12, 12, 4.5, 9, 4)}"/><path class="g" d="${rays(12, 12, 4.5, 9, 4, 45)}"/>` },
  // Toggles
  'toggle-left': { category: 'Toggles & Controls', tags: 'switch off disable setting', anim: 'slide-back@knob', svg: `
    <rect class="s" x="2" y="6" width="20" height="12" rx="6"/><circle class="a" data-part="knob" cx="8" cy="12" r="3"/>` },
  dial: { category: 'Toggles & Controls', tags: 'knob control volume adjust rotate', anim: 'turn@knob', svg: `
    <circle class="s" cx="12" cy="13" r="6.5"/><path class="a" data-part="knob" d="M12 13 9.5 10.5"/><path d="M12 2.5V4"/><path d="m4.6 5.6 1.05 1.05"/><path d="m19.4 5.6-1.05 1.05"/>` },
  // Maps
  locate: { category: 'Maps & Location', tags: 'gps current position target crosshair', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="7"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5"/><circle class="a" cx="12" cy="12" r="2.5"/>` },
  parking: { category: 'Maps & Location', tags: 'car park p sign garage', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/><path class="a" d="M9.5 17V7.5h3.25a2.75 2.75 0 0 1 0 5.5H9.5"/>` },
};
