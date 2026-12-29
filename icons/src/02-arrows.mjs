export const category = 'Arrows';
export default {
  'arrow-right': { tags: 'next forward direction', anim: 'nudge-right', svg: `<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>` },
  'arrow-left': { tags: 'back previous direction', anim: 'nudge-left', svg: `<path d="M20 12H4"/><path d="m10 6-6 6 6 6"/>` },
  'arrow-up': { tags: 'top increase direction', anim: 'nudge-up', svg: `<path d="M12 20V4"/><path d="m6 10 6-6 6 6"/>` },
  'arrow-down': { tags: 'bottom decrease direction', anim: 'nudge-down', svg: `<path d="M12 4v16"/><path d="m6 14 6 6 6-6"/>` },
  'arrow-up-right': { tags: 'diagonal trend outward', anim: 'nudge-out', svg: `<path d="M6 18 18 6"/><path d="M8.5 6H18v9.5"/>` },
  'arrow-down-left': { tags: 'diagonal inward', anim: 'pop', svg: `<path d="M18 6 6 18"/><path d="M15.5 18H6V8.5"/>` },
  'chevron-right': { tags: 'next forward caret', anim: 'nudge-right', svg: `<path d="m9 5 7 7-7 7"/>` },
  'chevron-left': { tags: 'back previous caret', anim: 'nudge-left', svg: `<path d="m15 5-7 7 7 7"/>` },
  'chevron-up': { tags: 'collapse caret up', anim: 'nudge-up', svg: `<path d="m5 15 7-7 7 7"/>` },
  'chevron-down': { tags: 'expand dropdown caret', anim: 'nudge-down', svg: `<path d="m5 9 7 7 7-7"/>` },
  'chevrons-up-down': { tags: 'select sort expand unfold', anim: 'pop', svg: `<path d="M7.5 9 12 4.5 16.5 9"/><path d="m7.5 15 4.5 4.5 4.5-4.5"/>` },
  'arrow-up-down': { tags: 'sort order swap vertical', anim: 'bounce', svg: `
    <path d="M7.5 20V4"/><path d="m3.5 8 4-4 4 4"/><path d="M16.5 4v16"/><path d="m12.5 16 4 4 4-4"/>` },
  'arrow-left-right': { tags: 'exchange swap transfer', anim: 'pop', svg: `
    <path d="M4 8h16"/><path d="m16 4 4 4-4 4"/><path d="M20 16H4"/><path d="m8 12-4 4 4 4"/>` },
  'corner-down-left': { tags: 'enter return submit', anim: 'nudge-left', svg: `
    <path d="M20 4.5V11a3 3 0 0 1-3 3H4.5"/><path d="M9 9.5 4.5 14 9 18.5"/>` },
  repeat: { tags: 'loop cycle again', anim: 'pop', svg: `
    <path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M20.5 6H7a3.5 3.5 0 0 0-3.5 3.5V11"/>
    <path d="M7 21.5 3.5 18 7 14.5"/><path d="M3.5 18H17a3.5 3.5 0 0 0 3.5-3.5V13"/>` },
  shuffle: { tags: 'random mix', anim: 'pop', svg: `
    <path d="M3.5 6.5h2.9a3 3 0 0 1 2.45 1.27l6.3 8.46a3 3 0 0 0 2.45 1.27h2.9"/>
    <path d="M3.5 17.5h2.9a3 3 0 0 0 2.45-1.27l1.81-2.43"/><path d="m13.34 10.2 1.81-2.43a3 3 0 0 1 2.45-1.27h2.9"/>
    <path class="a" d="m17.5 3.5 3 3-3 3"/><path class="a" d="m17.5 14.5 3 3-3 3"/>` },
  move: { tags: 'drag arrows pan reposition', anim: 'pop', svg: `
    <path d="M12 2.5v19"/><path d="M2.5 12h19"/><path d="M9.5 5 12 2.5 14.5 5"/><path d="m9.5 19 2.5 2.5 2.5-2.5"/><path d="M5 9.5 2.5 12 5 14.5"/><path d="m19 9.5 2.5 2.5-2.5 2.5"/>` },
  navigation: { tags: 'location gps direction compass send', anim: 'nudge-out', svg: `
    <path class="s" d="M20.5 3.5 3.5 10.5l7.5 2.5 2.5 7.5z"/>` },
};
