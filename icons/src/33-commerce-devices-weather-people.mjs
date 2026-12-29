// Money, hardware, sky and people.
import { union, circle, rect, gear } from '../helpers.mjs';
export const category = 'Commerce';
const D = { category: 'Devices' }; const W = { category: 'Weather & Nature' }; const P = { category: 'People & Status' };
const cloudSmall = union(circle(8, 15.5, 3.5), circle(13, 12.5, 5), circle(17.5, 16, 3), rect(8, 14.5, 9.5, 4.5));
const cloudLow = union(circle(7.5, 12, 3.5), circle(12.5, 9, 5), circle(17, 12.5, 3), rect(7.5, 11, 9.5, 4.5));
const BODY = '<path class="s" d="M4.5 20c0-3.6 3.13-6.25 7.5-6.25s7.5 2.65 7.5 6.25a.75.75 0 0 1-.75.75h-13.5A.75.75 0 0 1 4.5 20z"/>';
const PB = '<path class="s" d="M2.5 20c0-3.6 3.13-6.25 7-6.25s7 2.65 7 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/>';
const H = '<circle class="s" cx="9.5" cy="7.75" r="4"/>';

export default {
  'shopping-basket': { tags: 'groceries cart buy market', anim: 'bounce', svg: `
    <path class="s" d="M3 10h18l-1.6 8.4a2.5 2.5 0 0 1-2.45 2.1H7.05a2.5 2.5 0 0 1-2.45-2.1z"/><path d="m8 10 3-6.5M16 10l-3-6.5"/><path class="a" d="M9 13.5v3.5M12 13.5v3.5M15 13.5v3.5"/>` },
  'cash-register': { tags: 'pos till checkout store', anim: 'bounce', svg: `
    <path class="s" d="M5 11h14l1.5 7.5H3.5z"/><rect x="3.5" y="18.5" width="17" height="2.5" rx="1"/><rect class="a" x="6" y="3" width="8" height="4" rx="1"/><path d="M10 7v4"/><circle class="f" cx="8" cy="14.75" r=".5"/><circle class="f" cx="12" cy="14.75" r=".5"/><circle class="f" cx="16" cy="14.75" r=".5"/>` },
  'piggy-bank': { tags: 'savings money budget deposit', anim: 'wiggle', svg: `
    <path class="s" d="M5 10.5C6 7.75 8.75 6 12 6c1.5 0 2.9.35 4.1 1L19 5.5v3.4c.8.8 1.3 1.6 1.6 2.6H21.5v3.5h-1.3a6.5 6.5 0 0 1-2.2 2.6V20.5h-3v-1.9a8.5 8.5 0 0 1-3.5 0v1.9h-3v-3a6.5 6.5 0 0 1-3-5.5c0-.5 0-1 .1-1.5z"/>
    <path d="M5 10.5c-1.75 0-2.5-1-2.5-2"/><circle class="f" cx="16" cy="10.5" r=".5"/><path class="a" d="M10 9h3"/>` },
  'hand-coins': { tags: 'pay donate give money tip', anim: 'bounce', svg: `
    <path class="s" d="M2.5 14h2.75l3.5-1.5h3.75a1.5 1.5 0 0 1 0 3H9.5l3.5.25 5.25-2.5a1.6 1.6 0 0 1 1.9 2.45L15.5 20H7.5l-2.25-1.5H2.5z"/><circle class="a" cx="10" cy="6" r="2.75"/><circle class="a" cx="16.5" cy="8" r="2.25"/>` },
  coupon: { tags: 'voucher discount promo deal', anim: 'wiggle', svg: `
    <path class="s" d="M3 7.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V10a2 2 0 0 0 0 4v2.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V14a2 2 0 0 0 0-4z"/><path class="a" d="m9.5 14.5 5-5"/><circle class="f" cx="9.75" cy="9.75" r=".75"/><circle class="f" cx="14.25" cy="14.25" r=".75"/>` },
  'dollar-sign': { tags: 'usd money currency price cost', anim: 'turn', svg: `
    <path d="M12 2.5v19"/><path d="M17 6.5c-.75-1.5-2.75-2.5-5-2.5-2.75 0-5 1.5-5 3.75S9 11 12 12s5 2 5 4.25S14.75 20 12 20c-2.25 0-4.25-1-5-2.5"/>` },
  euro: { tags: 'eur money currency europe', anim: 'pop', svg: `
    <path d="M18.5 5.75A7.5 7.5 0 0 0 7 12a7.5 7.5 0 0 0 11.5 6.25"/><path class="a" d="M3.5 10H13M3.5 14H13"/>` },
  'pound-sterling': { tags: 'gbp money currency uk british', anim: 'pop', svg: `
    <path d="M17 6a4 4 0 0 0-7.5 2v5.5c0 3-1.5 5.5-3.5 7h12"/><path class="a" d="M6 12.5h8"/>` },
  yen: { tags: 'jpy money currency japan yuan', anim: 'pop', svg: `
    <path d="m5.5 3.5 6.5 8.5 6.5-8.5M12 12v8.5"/><path class="a" d="M7.5 13h9M7.5 16.5h9"/>` },
  rupee: { tags: 'inr money currency india', anim: 'pop', svg: `
    <path class="a" d="M6 4h12M6 8.5h12"/><path d="M9 4c3 0 5 1.75 5 4.5S12 13 9 13H6.5l8 7.5"/>` },
  contactless: { nudge: [-1.5, 0], tags: 'tap pay nfc payment wireless', anim: 'pop', svg: `
    <path d="M7 9.5a4 4 0 0 1 0 5"/><path d="M10.5 7a8 8 0 0 1 0 10"/><path class="a" d="M14 4.5a12 12 0 0 1 0 15"/><path class="a" d="M17.5 3a15 15 0 0 1 0 18"/>` },

  // devices
  usb: { ...D, tags: 'port connector plug cable', anim: 'nudge-down', svg: `
    <path class="s" d="M7.5 9h9v8a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3z"/><path d="M9 9V3.5h6V9"/><path class="a" d="M11 6h0M13 6h0"/><path d="M12 20v1.5"/>` },
  'memory-stick': { ...D, tags: 'ram memory module hardware', anim: 'pop', svg: `
    <path class="s" d="M3 7.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 7.5V15H3z"/><path d="M3 15v3.5M21 15v3.5M6.5 15v2.5M9.5 15v2.5M12 15v2.5M14.5 15v2.5M17.5 15v2.5"/><path class="a" d="M7 9.5h4v2H7zM13 9.5h4v2h-4z"/>` },
  'remote-control': { ...D, tags: 'tv controller clicker channel', anim: 'tilt', svg: `
    <rect class="s" x="7" y="2.5" width="10" height="19" rx="3"/><circle class="a" cx="12" cy="7.5" r="2"/><circle class="f" cx="10" cy="13" r=".5"/><circle class="f" cx="14" cy="13" r=".5"/><circle class="f" cx="10" cy="16.5" r=".5"/><circle class="f" cx="14" cy="16.5" r=".5"/>` },
  drone: { ...D, tags: 'quadcopter uav aerial flying', anim: 'float', svg: `
    <rect class="s" x="9" y="9" width="6" height="6" rx="1.5"/><path d="m9 9-3-3M15 9l3-3M9 15l-3 3M15 15l3 3"/>
    <circle class="a" cx="5.5" cy="5.5" r="2.75"/><circle class="a" cx="18.5" cy="5.5" r="2.75"/><circle class="a" cx="5.5" cy="18.5" r="2.75"/><circle class="a" cx="18.5" cy="18.5" r="2.75"/>` },
  ethernet: { ...D, tags: 'lan network port cable rj45', anim: 'pop', svg: `
    <path class="s" d="M3.5 6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2.5v2.5h-8V17H5.5a2 2 0 0 1-2-2z"/><path class="a" d="M8 8v3M10.67 8v3M13.33 8v3M16 8v3"/>` },
  cable: { ...D, tags: 'wire cord connector plug', anim: 'swing', svg: `
    <rect class="s" x="3.5" y="3.5" width="5" height="5.5" rx="1.5"/><path d="M5 3.5v-1M7 3.5v-1"/><path d="M6 9v5.5a3 3 0 0 0 6 0v-5a3 3 0 0 1 6 0v5.5"/><rect class="a" x="15.5" y="15" width="5" height="5.5" rx="1.5"/><path d="M18 20.5v1"/>` },
  nfc: { ...D, tags: 'near field tap contactless wireless', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="18" height="18" rx="3"/><path class="a" d="M8 16V8l8 8V8"/>` },
  signal: { ...D, tags: 'cellular bars reception strength network', anim: 'rise', svg: `
    <path class="s" d="M4 20.5v-3M9.33 20.5v-6.5M14.67 20.5V10"/><path class="a" d="M20 20.5v-17"/>` },
  'vr-headset': { ...D, tags: 'virtual reality goggles metaverse', anim: 'tilt', svg: `
    <path class="s" d="M5 7h14a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-3.25L14 14.5h-4L8.25 17H5a2.5 2.5 0 0 1-2.5-2.5v-5A2.5 2.5 0 0 1 5 7z"/><circle class="a" cx="8" cy="12" r="1.75"/><circle class="a" cx="16" cy="12" r="1.75"/>` },
  earbuds: { nudge: [0, -1.75], ...D, tags: 'earphones airpods wireless audio', anim: 'bounce', svg: `
    <path class="s" d="M8.5 7a3.5 3.5 0 0 0-5 3.25V11a3 3 0 0 0 3 3h.5V20a1.5 1.5 0 0 0 3 0V9.5A3.5 3.5 0 0 0 8.5 7z"/><path class="s a" d="M15.5 7a3.5 3.5 0 0 1 5 3.25V11a3 3 0 0 1-3 3H17V20a1.5 1.5 0 0 1-3 0V9.5A3.5 3.5 0 0 1 15.5 7z"/>` },
  scanner: { ...D, tags: 'scan document copy flatbed', anim: 'sweep', svg: `
    <rect class="s" x="2.5" y="11" width="19" height="8.5" rx="2.5"/><path d="M4.5 11 17 4.5"/><path class="a" d="M2.5 14.75h19"/><circle class="f" cx="17.5" cy="17" r=".5"/>` },
  'circuit-board': { ...D, tags: 'pcb electronics hardware chip', anim: 'pop', svg: `
    <rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/><path d="M7 7.5h3.5l2 2.5H17M7 16.5h4l2-2.5h4"/><circle class="a" cx="7" cy="12" r="1.25"/><circle class="f" cx="17" cy="10" r=".5"/><circle class="f" cx="17" cy="14" r=".5"/>` },
  satellite: { ...D, tags: 'orbit space gps communication', anim: 'float', svg: `
    <path class="s" d="M12 8.25 15.75 12 12 15.75 8.25 12z"/><path d="m7.25 7.25 2.9 2.9M16.75 16.75l-2.9-2.9"/>
    <path class="a" d="M2.75 7.75 6.75 3.75l2.5 2.5-4 4zM21.25 16.25l-4 4-2.5-2.5 4-4z"/><path d="M5 20.5a2.5 2.5 0 0 0-1.5-1.5"/><path d="M8.5 20.5A6 6 0 0 0 3.5 15.5"/>` },

  // weather
  'cloud-sun': { ...W, tags: 'partly cloudy weather day', anim: 'float', computed: true, svg: `
    <path class="a" d="M8.5 3v1.5M3 8.5h1.5M4.6 4.6l1.05 1.05M12.4 4.6l-1.05 1.05"/><path class="a" d="M5.6 11.5a3.5 3.5 0 0 1 6.4-3.4"/><path class="s" d="${cloudSmall}"/>` },
  'cloud-moon': { ...W, tags: 'night cloudy weather evening', anim: 'float', computed: true, svg: `
    <path class="s" d="M21.5 8.25A5.25 5.25 0 1 1 15 2.5a4.25 4.25 0 0 0 6.5 5.75z"/><path class="k s" d="${union(circle(6.25, 16.5, 3.25), circle(10.75, 13.75, 4.5), circle(15, 16.75, 3), rect(6.25, 15.5, 8.75, 4.25))}"/>` },
  'cloud-drizzle': { ...W, tags: 'light rain shower weather', anim: 'float', computed: true, svg: `
    <path class="s" d="${cloudLow}"/><path class="a" d="m8.25 18.25-.5 1.25M12.25 18.25l-.5 1.25M16.25 18.25l-.5 1.25M10.25 20.75l-.5 1.25M14.25 20.75l-.5 1.25"/>` },
  'cloud-fog': { ...W, tags: 'mist haze weather smog', anim: 'float', computed: true, svg: `
    <path class="s" d="${cloudLow}"/><path class="a" d="M4 18.5h16M7 21.5h10"/>` },
  'cloud-hail': { ...W, tags: 'ice storm weather sleet', anim: 'float', computed: true, svg: `
    <path class="s" d="${cloudLow}"/><circle class="a" cx="8" cy="19" r="1"/><circle class="a" cx="12" cy="20.5" r="1"/><circle class="a" cx="16" cy="19" r="1"/>` },
  tornado: { ...W, tags: 'twister storm hurricane wind', anim: 'wiggle', svg: `
    <path class="s" d="M3 4h18"/><path d="M5 8h13M7.5 12h9M9 16h5.5M11 20h2"/>` },
  sunset: { ...W, tags: 'evening dusk sundown', anim: 'nudge-down@sun', svg: `
    <path class="s" data-part="sun" d="M7.5 14.5a4.5 4.5 0 0 1 9 0z"/><path d="M3 14.5h18"/><path d="M7 18h10"/><path class="a" d="M12 3.5v4M10 5.5l2 2 2-2"/><path d="m5.6 9.1 1.4 1.4M18.4 9.1 17 10.5"/>` },
  'moon-star': { ...W, tags: 'night sleep dark dream', anim: 'tilt', svg: `
    <path class="s" d="M19.5 14.75A8 8 0 1 1 9.25 4.5a6.25 6.25 0 0 0 10.25 10.25z"/><path class="a" d="M17.5 2.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5z"/>` },
  cloudy: { ...W, tags: 'overcast clouds weather grey', anim: 'float', computed: true, svg: `
    <path class="a" d="M7.5 9.75A4.5 4.5 0 0 1 15.9 6.5a3.25 3.25 0 0 1 4.6 3.4"/><path class="s" d="${cloudSmall}"/>` },

  // people
  'user-circle': { ...P, tags: 'account profile avatar person', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><circle class="a" cx="12" cy="10" r="3"/><path class="a" d="M6.25 19.5a6.5 6.5 0 0 1 11.5 0"/>` },
  'user-square': { ...P, tags: 'account profile avatar contact', anim: 'pop', svg: `
    <rect class="s" x="3.5" y="3.5" width="17" height="17" rx="2"/><circle class="a" cx="12" cy="10" r="3"/><path class="a" d="M7 20.5a5.5 5.5 0 0 1 10 0"/>` },
  'user-cog': { ...P, tags: 'account settings preferences profile', anim: 'turn@cog', computed: true, svg: `
    ${H}${PB}<path class="k s" data-part="cog" d="${gear(17.75, 17.25, 4.5, 3.25, 6, 0.17, 0.31)}"/><circle class="o f" data-part="cog" cx="17.75" cy="17.25" r=".5"/>` },
  'user-search': { ...P, tags: 'find people lookup member', anim: 'tilt', svg: `
    ${H}${PB}<circle class="k t" cx="16.75" cy="16.5" r="3"/><path class="k" d="m19 18.75 2.5 2.5"/>` },
  'user-lock': { ...P, tags: 'private account locked secure', anim: 'shake', svg: `
    ${H}${PB}<rect class="k s" x="14" y="16" width="7.5" height="5.25" rx="1.25"/><path class="k" d="M15.75 16v-1a2 2 0 0 1 4 0v1"/>` },
  baby: { ...P, tags: 'infant child toddler newborn', anim: 'wiggle', svg: `
    <circle class="s" cx="12" cy="12" r="9"/><path class="a" d="M9.5 15.5a3.5 3.5 0 0 0 5 0"/><circle class="f" cx="9" cy="11" r=".75"/><circle class="f" cx="15" cy="11" r=".75"/><path d="M12 3a2 2 0 0 0 1.5 3.25"/>` },
  'person-standing': { ...P, tags: 'human figure man woman pedestrian', anim: 'bounce', svg: `
    <circle class="s" cx="12" cy="4.5" r="2.25"/><path class="s" d="M10 9h4a2.5 2.5 0 0 1 2.5 2.5v3.25a1 1 0 0 1-2 0V20.5a1.25 1.25 0 0 1-2.5 0 1.25 1.25 0 0 1-2.5 0V14.75a1 1 0 0 1-2 0V11.5A2.5 2.5 0 0 1 10 9z"/><path class="a" d="M12 16v4.5"/>` },
  handshake: { nudge: [0, -2.25], ...P, tags: 'deal agreement partnership trust', anim: 'shake', svg: `
    <path d="M2.5 7.5h2.75v9H2.5M21.5 7.5h-2.75v9h2.75"/>
    <path class="s" d="M5.25 9 9 7.5l3 1 3-1L18.75 9v6.5l-5.25 4a2.5 2.5 0 0 1-3 0l-5.25-4z"/>
    <path class="a" d="M12 8.5 9.25 11.25a1.25 1.25 0 0 0 1.75 1.75L13 11l3.25 3.25M10.5 15.75l1.25 1.25M12.5 14l1.25 1.25"/>` },
  'id-badge': { ...P, tags: 'employee pass identity lanyard', anim: 'swing', svg: `
    <rect class="s" x="4.5" y="4.5" width="15" height="17" rx="2.5"/><path d="M10 2.5h4v4h-4z"/><circle class="a" cx="12" cy="11.5" r="2.25"/><path class="a" d="M8.5 18a3.5 3.5 0 0 1 7 0"/>` },
};
