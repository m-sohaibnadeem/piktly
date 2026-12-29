import { rotate } from '../helpers.mjs';
export const category = 'Travel & Places';
const plane = 'M12 2.5c.9 0 1.5 1 1.5 2.5v4.5l7 4v2l-7-2v4.25l2 1.5V21l-3.5-1-3.5 1v-1.75l2-1.5V13.5l-7 2v-2l7-4V5c0-1.5.6-2.5 1.5-2.5z';
export default {
  plane: { tags: 'flight airplane travel trip airport', anim: 'nudge-right', computed: true, svg: `<path class="s" d="${rotate(plane, 45)}"/>` },
  car: { tags: 'vehicle auto drive transport', anim: 'bounce', svg: `
    <path d="M5 11 6.6 6.2a2 2 0 0 1 1.9-1.45h7a2 2 0 0 1 1.9 1.45L19 11"/><path class="s" d="M3.5 13a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v4.5h-17z"/>
    <path d="M5.5 17.5v1.75a.75.75 0 0 0 .75.75h1.5a.75.75 0 0 0 .75-.75V17.5"/><path d="M15.5 17.5v1.75a.75.75 0 0 0 .75.75h1.5a.75.75 0 0 0 .75-.75V17.5"/>
    <circle class="f" cx="7" cy="14.25" r=".5"/><circle class="f" cx="17" cy="14.25" r=".5"/>` },
  bus: { tags: 'transit public transport coach', anim: 'bounce', svg: `
    <rect class="s" x="4.5" y="3" width="15" height="15.5" rx="2.5"/><path d="M4.5 8h15"/><path d="M4.5 13h15"/><path class="a" d="M9 5.5h6"/>
    <path d="M7 18.5v2"/><path d="M17 18.5v2"/><path d="M2.5 8.5v2.5"/><path d="M21.5 8.5v2.5"/><circle class="f" cx="7.5" cy="15.75" r=".5"/><circle class="f" cx="16.5" cy="15.75" r=".5"/>` },
  train: { tags: 'rail metro subway transit', anim: 'nudge-right', svg: `
    <rect class="s" x="5" y="3" width="14" height="14" rx="3.5"/><path d="M5 10.5h14"/><path d="M12 3v7.5"/>
    <circle class="f" cx="8.5" cy="14" r=".5"/><circle class="f" cx="15.5" cy="14" r=".5"/><path d="m8.5 17-2 3.5"/><path d="m15.5 17 2 3.5"/>` },
  bike: { tags: 'bicycle cycle ride sport', anim: 'nudge-right', svg: `
    <circle class="t" cx="6" cy="14.5" r="3.25"/><circle class="t" cx="18" cy="14.5" r="3.25"/>
    <path d="M6 14.5h5.5l4-6 2.5 6"/><path d="M6 14.5 9 8.5h6.5"/><path d="M11.5 14.5 9 8.5"/><path d="m9 8.5-.5-2"/><path class="a" d="M7.25 6.5h2.5"/><path d="m15.5 8.5-.75-2.5h2"/>` },
  sailboat: { tags: 'ship boat sea sail ocean', anim: 'swing', svg: `
    <path class="s" d="M3 16.5h18l-1.8 3.15a1.5 1.5 0 0 1-1.3.85H6.1a1.5 1.5 0 0 1-1.3-.85z"/><path d="M12 16.5V3"/>
    <path class="a" d="M12 3.5 18.5 14H12z"/><path class="a" d="M10 6.5 5.5 14H10z"/>` },
  anchor: { tags: 'ship marine port harbor', anim: 'swing', svg: `
    <circle class="s" cx="12" cy="5" r="2"/><path d="M12 7v13.5"/><path d="M8.5 10h7"/><path d="M4.5 13.5a7.5 7.5 0 0 0 15 0"/>
    <path class="a" d="M2.75 15.25 4.5 13.5l1.75 1.75"/><path class="a" d="M17.75 15.25 19.5 13.5l1.75 1.75"/>` },
  map: { tags: 'location route atlas guide', anim: 'pop', svg: `
    <path class="s" d="M3 6.25V19.5L9 17l6 2.5 6-2.5V3.75l-6 2.5-6-2.5z"/><path d="M9 3.75V17"/><path d="M15 6.25V19.5"/>` },
  signpost: { tags: 'direction way guide road', anim: 'swing', svg: `
    <path d="M12 3v18"/><path class="s" d="M12 5h6.5l2 2-2 2H12z"/><path class="s" d="M12 11H5.5l-2 2 2 2H12z"/><path d="M8.5 21h7"/>` },
  building: { tags: 'office company city work', anim: 'rise', svg: `
    <path class="s" d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M3 21h18"/><path d="M9 21v-3.5h3V21"/>
    <circle class="f" cx="8.5" cy="7" r=".25"/><circle class="f" cx="12.5" cy="7" r=".25"/><circle class="f" cx="8.5" cy="10.5" r=".25"/><circle class="f" cx="12.5" cy="10.5" r=".25"/><circle class="f" cx="8.5" cy="14" r=".25"/><circle class="f" cx="12.5" cy="14" r=".25"/>` },
  bed: { tags: 'hotel sleep rest room', anim: 'float', svg: `
    <path d="M3 4.5v16"/><path d="M3 16.5h18"/><path class="s" d="M11 16.5v-5h7a3 3 0 0 1 3 3v2z"/><path d="M21 16.5v4"/><circle class="a" cx="7" cy="12.75" r="2"/>` },
  luggage: { tags: 'suitcase travel baggage trip', anim: 'bounce', svg: `
    <rect class="s" x="5" y="6.5" width="14" height="13" rx="2.5"/><path d="M9 6.5V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path class="a" d="M9 10v6"/><path class="a" d="M15 10v6"/><path d="M8 19.5V21"/><path d="M16 19.5V21"/>` },
  ticket: { tags: 'event pass admission coupon', anim: 'tilt', svg: `
    <path class="s" d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v2.25a2.25 2.25 0 0 0 0 4.5v2.25a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-2.25a2.25 2.25 0 0 0 0-4.5z"/>
    <path class="a" d="M14.5 8.5v1M14.5 11.5v1M14.5 14.5v1"/>` },
  tent: { tags: 'camp camping outdoor adventure', anim: 'pop', svg: `
    <path class="s" d="M3 20 12 5.5 21 20z"/><path d="M10.5 3.5 12 5.5l1.5-2"/><path class="a" d="M9.25 20 12 15l2.75 5"/>` },
  mountain: { tags: 'peak hike nature outdoor summit', anim: 'rise', svg: `
    <path class="s" d="M2.5 18.5 9.5 6l4 7.1 2.5-3.6 5.5 9z"/><path class="a" d="m7.6 9.4 1.15.85.75-.75.75.75 1.15-.85"/><circle class="a" cx="17.5" cy="5" r="1.5"/>` },
  fuel: { tags: 'gas petrol station pump', anim: 'pop', svg: `
    <path class="s" d="M4 20.5v-15a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"/><path d="M3 20.5h12"/><rect class="a" x="6.5" y="6.5" width="5" height="4" rx="1"/>
    <path d="M14 10.5h1.5A1.5 1.5 0 0 1 17 12v5a1.5 1.5 0 0 0 3 0V8.5L17.5 6"/>` },
  'traffic-cone': { tags: 'construction roadwork caution warning', anim: 'wiggle', svg: `
    <path class="s" d="M10.6 3.5h2.8l4.4 16H6.2z"/><path d="M3.5 19.5h17"/><path class="a" d="M8.65 10h6.7"/><path class="a" d="M7.3 15h9.4"/>` },
  route: { tags: 'path directions journey navigation', anim: 'draw', svg: `
    <circle class="s" cx="5.75" cy="18.25" r="2.25"/><circle class="s" cx="18.25" cy="5.75" r="2.25"/>
    <path class="a" d="M8 18.25h8a3.125 3.125 0 0 0 0-6.25H8a3.125 3.125 0 0 1 0-6.25h8"/>` },
};
