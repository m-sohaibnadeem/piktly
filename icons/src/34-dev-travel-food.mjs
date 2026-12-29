// Code and craft, getting around, food and drink.
export const category = 'Creative & Dev';
const T = { category: 'Travel & Places' }; const FD = { category: 'Food & Drink' };

export default {
  'git-compare': { tags: 'diff version control changes', anim: 'pop', svg: `
    <circle class="s" cx="6" cy="6" r="2.5"/><circle class="s" cx="18" cy="18" r="2.5"/><path d="M6 8.5V15a3 3 0 0 0 3 3h3.5"/><path d="M18 15.5V9a3 3 0 0 0-3-3h-3.5"/><path class="a" d="m10.5 15.5 2.5 2.5-2.5 2.5M13.5 3.5 11 6l2.5 2.5"/>` },
  'git-fork': { tags: 'version control copy repository', anim: 'pop', svg: `
    <circle class="s" cx="6.5" cy="5.5" r="2.5"/><circle class="s" cx="17.5" cy="5.5" r="2.5"/><circle class="s" cx="12" cy="18.5" r="2.5"/><path d="M6.5 8v1a3 3 0 0 0 3 3h5a3 3 0 0 0 3-3V8M12 12v4"/>` },
  webhook: { tags: 'api callback integration event', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="5.75" r="2.25"/><circle class="s" cx="5.5" cy="17.5" r="2.25"/><circle class="s" cx="18.5" cy="17.5" r="2.25"/>
    <path class="a" d="M10.6 7.5c-2.25 2-3.6 4.75-4.3 7.75M7.75 17.5h8.5M17.7 15.25c-.7-3-2.05-5.75-4.3-7.75"/>` },
  binary: { tags: 'code bits data zeros ones', anim: 'pop', svg: `
    <rect x="4" y="3" width="5" height="7.5" rx="2.5"/><path d="M15 3.5 17 3v7.5M15 10.5h4"/><rect class="a" x="15" y="13.5" width="5" height="7.5" rx="2.5"/><path class="a" d="m4 14 2-.5V21M4 21h4"/>` },
  brackets: { tags: 'code array square syntax', anim: 'pop', svg: `
    <path d="M8.5 3.5H6v17h2.5"/><path class="a" d="M15.5 3.5H18v17h-2.5"/>` },
  component: { tags: 'design system module figma', anim: 'turn', svg: `
    <path class="s" d="m12 2.75 3 3-3 3-3-3zM12 15.25l3 3-3 3-3-3zM5.75 9l3 3-3 3-3-3zM18.25 9l3 3-3 3-3-3z"/>` },
  'vector-square': { tags: 'path bezier anchor shape design', anim: 'pop', svg: `
    <path d="M6.5 4.5h11M6.5 19.5h11M4.5 6.5v11M19.5 6.5v11"/><rect class="s" x="2.5" y="2.5" width="4" height="4" rx="1"/><rect class="s" x="17.5" y="2.5" width="4" height="4" rx="1"/><rect class="s" x="2.5" y="17.5" width="4" height="4" rx="1"/><rect class="s" x="17.5" y="17.5" width="4" height="4" rx="1"/>` },
  spline: { tags: 'curve bezier path pen', anim: 'draw', svg: `
    <circle class="s" cx="5" cy="19" r="2.25"/><circle class="s" cx="19" cy="5" r="2.25"/><path class="a" d="M5 16.75C5 10 10 6 16.75 5"/><path d="M5 5h9M19 10v9"/>` },
  contrast: { tags: 'brightness half dark light theme', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a t" d="M12 2.5a9.5 9.5 0 0 1 0 19z"/>` },
  'swatch-book': { tags: 'colors palette pantone samples', anim: 'tilt', svg: `
    <rect class="s" x="3" y="3" width="7" height="18" rx="2"/><path d="M10 8.5 13.5 5l4.95 4.95-8.45 8.45"/><path d="M10 21h9a2 2 0 0 0 2-2v-5h-5.5"/><circle class="a" cx="6.5" cy="17" r="1.25"/>` },
  'drafting-compass': { tags: 'geometry design architecture draw', anim: 'swing', svg: `
    <circle class="s" cx="12" cy="5" r="2"/><path d="m11 6.75-5.5 14M13 6.75l5.5 14"/><path class="a" d="M5.5 14.5a10 10 0 0 0 13 0"/><path d="M12 3V2"/>` },
  'spray-can': { nudge: [-1.5, -0.25], tags: 'paint graffiti aerosol art', anim: 'shake', svg: `
    <rect class="s" x="6" y="10" width="9" height="11.5" rx="2"/><path d="M8 10V7.5h5V10M9.5 7.5V5h2v2.5"/><path class="a" d="M15 4h0M18 3h0M18 6h0M21 4.5h0M15.5 7h0M20.5 8h0"/>` },
  'paint-bucket': { tags: 'fill color pour tool', anim: 'tilt', svg: `
    <path class="s" d="M3.5 11 11 3.5l7.5 7.5-6.25 6.25a2 2 0 0 1-2.83 0L4.25 12.07A2 2 0 0 1 3.5 11z"/><path d="M3.5 11h15M8.5 6 6 3.5"/><path class="a" d="M20.5 15.5s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/>` },
  stamp: { tags: 'approve seal mark rubber', anim: 'bounce', svg: `
    <path class="s" d="M9 3.5h6a1 1 0 0 1 1 1c0 2-1.5 3-1.5 5.5V12h4a2 2 0 0 1 2 2v2.5h-17V14a2 2 0 0 1 2-2h4V10c0-2.5-1.5-3.5-1.5-5.5a1 1 0 0 1 1-1z"/><path class="a" d="M5 20.5h14"/>` },

  // travel
  tram: { ...T, tags: 'streetcar trolley transit city', anim: 'nudge-right', svg: `
    <rect class="s" x="5" y="6" width="14" height="12" rx="3"/><path d="M5 11.5h14M9 2.5h6M12 2.5V6"/><circle class="f" cx="8.5" cy="14.75" r=".5"/><circle class="f" cx="15.5" cy="14.75" r=".5"/><path d="m8 18-2 3.5M16 18l2 3.5"/>` },
  ship: { ...T, tags: 'cruise boat ferry ocean', anim: 'swing', svg: `
    <path class="s" d="M3 13.5h18l-2.5 5H5.5z"/><path d="M5.5 13.5V9.5h13v4M8.5 9.5V6.5h7v3M12 3.5v3"/><path class="a" d="M3 21.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>` },
  helicopter: { ...T, tags: 'chopper aircraft rescue flight', anim: 'float', svg: `
    <path class="s" d="M8 7.5h3.5c3 0 4.75 1.25 5.5 3.5h4.5v3h-5c-.75 2-2.5 3-5 3H8A4.75 4.75 0 0 1 8 7.5z"/><path d="M11 7.5v-3M4 4.5h14M21.5 9v5M5.5 20.5h11M8.5 17v3.5M13.5 17v3.5"/><path class="a" d="M3.5 12.5H8A1.5 1.5 0 0 0 9.5 11V7.5"/>` },
  taxi: { ...T, tags: 'cab ride car uber', anim: 'bounce', svg: `
    <path d="M5 11 6.6 6.2a2 2 0 0 1 1.9-1.45h7a2 2 0 0 1 1.9 1.45L19 11"/><path class="s" d="M3.5 13a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v4.5h-17z"/>
    <path d="M5.5 17.5v1.75a.75.75 0 0 0 .75.75h1.5a.75.75 0 0 0 .75-.75V17.5M15.5 17.5v1.75a.75.75 0 0 0 .75.75h1.5a.75.75 0 0 0 .75-.75V17.5"/><path class="a" d="M10 2.5h4v2.25h-4z"/><circle class="f" cx="7" cy="14.25" r=".5"/><circle class="f" cx="17" cy="14.25" r=".5"/>` },
  scooter: { ...T, tags: 'kick scooter ride commute', anim: 'nudge-right', svg: `
    <circle class="s" cx="5.5" cy="18" r="2.5"/><circle class="s" cx="18.5" cy="18" r="2.5"/><path d="M8 18h8M18.5 15.5 15.5 4h-3"/><path class="a" d="M14.5 4h2.5"/>` },
  motorcycle: { ...T, tags: 'motorbike ride bike vehicle', anim: 'nudge-right', svg: `
    <circle class="s" cx="5.75" cy="16.75" r="3.25"/><circle class="s" cx="18.25" cy="16.75" r="3.25"/><path class="s" d="M4.5 9.75H10l1.75-1.5h3.5l1 3-2.5 4.25h-3.25l-2-3H6c-1.25 0-2-1.25-1.5-2.75z"/><path d="M18.25 16.75 14.75 6.5H12.5M5.75 16.75l3-3.5"/><path class="a" d="M17.25 8.25h1.75"/>` },
  caravan: { ...T, tags: 'camper rv trailer holiday', anim: 'nudge-right', svg: `
    <path class="s" d="M5.5 5.5h10a5 5 0 0 1 5 5V17H3.5V7.5a2 2 0 0 1 2-2z"/><rect class="a" x="6.5" y="8.5" width="4.5" height="3.5" rx=".75"/><path d="M14 17v-7h3.5v7M20.5 17h1.5"/><circle class="s" cx="8" cy="18.5" r="2"/>` },
  passport: { ...T, tags: 'travel id document border', anim: 'tilt', svg: `
    <rect class="s" x="4.5" y="2.5" width="15" height="19" rx="2.5"/><circle class="a" cx="12" cy="10" r="3.5"/><path class="a" d="M8.5 10h7M12 6.5c-1 1-1.5 2.25-1.5 3.5s.5 2.5 1.5 3.5c1-1 1.5-2.25 1.5-3.5s-.5-2.5-1.5-3.5z"/><path d="M9 17.5h6"/>` },
  milestone: { ...T, tags: 'signpost direction road goal', anim: 'nudge-right', svg: `
    <path class="s" d="M4 5.5h13l3 3.25-3 3.25H4z"/><path d="M12 12v9M12 3v2.5"/><path class="a" d="M8 21h8"/>` },
  'ev-charger': { ...T, tags: 'electric car charging station plug', anim: 'flash', svg: `
    <path class="s" d="M4 20.5V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15.5"/><path d="M2.5 20.5h13M14 9h1.5a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-2.5-2.5"/><path class="a" d="M9.5 7 7.5 10.5h3l-2 3.5"/>` },
  bridge: { ...T, tags: 'crossing river road landmark', anim: 'pop', svg: `
    <path d="M2.5 16.5h19M7 4.5v16M17 4.5v16M12 12v4.5"/><path class="a" d="M7 5.5c1.5 4.5 3 6.5 5 6.5s3.5-2 5-6.5M2.5 12.5c2-1 3.5-3.25 4.5-7M21.5 12.5c-2-1-3.5-3.25-4.5-7"/>` },
  'palm-tree': { ...T, tags: 'beach tropical vacation island', anim: 'swing', svg: `
    <path d="M12 9.25c.75 2.75.5 5.5-.75 8"/><path class="s" d="M12 9.25C9.5 6.75 6 6.75 3.25 9.5c2-.25 3.5 0 4.5.85 1.2-.95 2.75-1.25 4.25-1.1zM12 9.25c2.5-2.5 6-2.5 8.75.25-2-.25-3.5 0-4.5.85-1.2-.95-2.75-1.25-4.25-1.1zM12 9.25C11.75 6 9.75 3.5 6.5 3c1.4 1 2 1.9 2.1 3.1 1.5.65 2.65 1.65 3.4 3.15zM12 9.25C12.25 6 14.25 3.5 17.5 3c-1.4 1-2 1.9-2.1 3.1-1.5.65-2.65 1.65-3.4 3.15z"/><path class="a" d="M3.5 20.75c2-2.25 5-3.5 8.5-3.5s6.5 1.25 8.5 3.5z"/>` },
  'ferris-wheel': { ...T, tags: 'fair amusement park carnival ride', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7.05 5.05l9.9 9.9M16.95 5.05l-9.9 9.9"/><path class="a" d="m8 21.5 4-11.5 4 11.5M6 21.5h12"/>` },

  // food & drink
  tea: { nudge: [0, -2.75], ...FD, tags: 'cup drink hot chai', anim: 'float@bag', svg: `
    <path class="s" d="M4 9.5h12V16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><rect class="a" data-part="bag" x="8.25" y="12.5" width="3" height="3.5" rx=".75"/><path class="a" data-part="bag" d="M9.75 9.5v3"/>` },
  soda: { ...FD, tags: 'drink cup straw cola soft', anim: 'bounce', svg: `
    <path class="s" d="M5.5 8h13l-1.4 11.6a2 2 0 0 1-2 1.9H8.9a2 2 0 0 1-2-1.9z"/><path d="M4.5 8h15"/><path class="a" d="m12 8 1.5-5.5h3"/><path d="M6.5 12.5h11"/>` },
  croissant: { ...FD, tags: 'pastry bakery breakfast french', anim: 'wiggle', svg: `
    <path class="s" d="M2.75 16.5C2.75 9.5 7 5 12 5s9.25 4.5 9.25 11.5c0 1.5-1.75 2-2.75 1-1.5-1.5-2.25-4.25-6.5-4.25s-5 2.75-6.5 4.25c-1 1-2.75.5-2.75-1z"/><path class="a" d="m9.25 5.5 1 7.75M14.75 5.5l-1 7.75M5 9.25l3 5.25M19 9.25l-3 5.25"/>` },
  sandwich: { ...FD, tags: 'lunch bread toast snack', anim: 'bounce', svg: `
    <path class="s" d="M3.5 10a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v.5h-17z"/><path class="a" d="M3 13.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/><path class="s" d="M3.5 16.5h17V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>` },
  soup: { ...FD, tags: 'bowl ramen hot meal', anim: 'float@steam', svg: `
    <path class="s" d="M3 11.5h18a8 8 0 0 1-5 7.4v1.6H8v-1.6a8 8 0 0 1-5-7.4z"/><path class="a" data-part="steam" d="M9 3.5c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25M12 3.5c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25M15 3.5c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25"/>` },
  salad: { ...FD, tags: 'healthy bowl greens vegan', anim: 'bounce', svg: `
    <path class="s" d="M3 12h18a8 8 0 0 1-5 7.4v1.1H8v-1.1A8 8 0 0 1 3 12z"/><path class="a" d="M7 12a3.5 3.5 0 0 1 6-2.5M11.5 12A3.5 3.5 0 0 1 18 9.5M13 9.5c0-2 1-3.5 3-4.5"/>` },
  donut: { ...FD, tags: 'doughnut dessert sweet bakery', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.75"/><path class="a" d="M7 8.5v0M15.5 6.5v0M17.5 13.5v0M9 17v0M14 17.5v0"/>` },
  popcorn: { ...FD, tags: 'movie snack cinema treat', anim: 'bounce', svg: `
    <path class="s" d="M5 9.5h14l-1.75 10.25a1.5 1.5 0 0 1-1.5 1.25H8.25a1.5 1.5 0 0 1-1.5-1.25z"/><path d="m10 9.5.5 11.5M14 9.5l-.5 11.5"/><path class="a" d="M5 9.5a2.5 2.5 0 0 1 2.5-4 2.5 2.5 0 0 1 4.5-1.5 2.5 2.5 0 0 1 4.5 1.5 2.5 2.5 0 0 1 2.5 4"/>` },
  banana: { ...FD, tags: 'fruit potassium yellow', anim: 'swing', svg: `
    <path class="s" d="M4.5 13.5c4 1 9 0 12-4.5.75-1.25 1.25-2.75 1.5-4.5h1.5c.75 5.5-1.5 11-7 13.5-3.25 1.5-6.75.75-8.5-1.5-.75-1 0-3 .5-3z"/><path class="a" d="M17 4.5 16.5 3"/>` },
  grapes: { ...FD, tags: 'fruit wine vine bunch', anim: 'swing', svg: `
    <circle class="s" cx="9" cy="9" r="2.25"/><circle class="s" cx="13.5" cy="9" r="2.25"/><circle class="s" cx="11.25" cy="13" r="2.25"/><circle class="s" cx="15.75" cy="13" r="2.25"/><circle class="s" cx="13.5" cy="17" r="2.25"/><path class="a" d="M11.25 6.75V4.5c0-1 .75-2 2-2"/>` },
  lemon: { ...FD, tags: 'citrus fruit sour lime', anim: 'turn', svg: `
    <path class="s" d="M19.5 4.5c.5 1 .5 1.75.25 2.5 1 3 .25 7-2.75 10s-7 3.75-10 2.75c-.75.25-1.5.25-2.5-.25-.5-1-.5-1.75-.25-2.5-1-3-.25-7 2.75-10s7-3.75 10-2.75c.75-.25 1.5-.25 2.5.25z"/><path class="a" d="M9 15c0-3 3-6 6-6"/>` },
  milk: { ...FD, tags: 'dairy carton drink breakfast', anim: 'bounce', svg: `
    <path class="s" d="M8 6.5h8l2 4v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5v-9z"/><path d="M8 6.5V3h8v3.5M6 10.5h12"/><path class="a" d="M10 15a2 2 0 0 0 4 0"/>` },
  cocktail: { ...FD, tags: 'drink martini bar alcohol', anim: 'tilt', svg: `
    <path class="s" d="M4 4h16l-8 8.5z"/><path d="M12 12.5v8M8 20.5h8"/><path class="a" d="M6.5 7h11"/><circle class="f" cx="16" cy="2.75" r=".75"/>` },
  drumstick: { ...FD, tags: 'chicken meat leg poultry', anim: 'wiggle', svg: `
    <path class="s" d="M19.75 4.25c2.25 2.25 2.25 5.75 0 8-1.9 1.9-4.5 2.4-6.75 2.25L9.5 11c-.15-2.25.35-4.85 2.25-6.75 2.25-2.25 5.75-2.25 8 0z"/><path class="s" d="M10.25 11.75 7.4 14.6a2.1 2.1 0 0 0-3.3 2.5 2.1 2.1 0 0 0 2.8 2.8 2.1 2.1 0 0 0 2.5-3.3l2.85-2.85z"/><path class="a" d="M15.75 6a3 3 0 0 1 2.25 2.25"/>` },
  wheat: { ...FD, tags: 'grain bread farm harvest gluten', anim: 'swing', svg: `
    <path d="M12 21.5V9"/><path class="s" d="M12 2.5c1.75 1.25 2 3.75 0 5.75-2-2-1.75-4.5 0-5.75zM12 12.25c-3 .25-4.75-1.5-4.75-4.5 3 0 4.75 1.5 4.75 4.5zM12 12.25c3 .25 4.75-1.5 4.75-4.5-3 0-4.75 1.5-4.75 4.5zM12 17.75c-3 .25-4.75-1.5-4.75-4.5 3 0 4.75 1.5 4.75 4.5zM12 17.75c3 .25 4.75-1.5 4.75-4.5-3 0-4.75 1.5-4.75 4.5z"/>` },
};
