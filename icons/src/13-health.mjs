import { rotate, rect } from '../helpers.mjs';
export const category = 'Medical & Health';
const heart = 'M12 20C8 17.5 3.5 14 3.5 9.25A4.75 4.75 0 0 1 8.25 4.5c1.6 0 2.9.8 3.75 2 .85-1.2 2.15-2 3.75-2a4.75 4.75 0 0 1 4.75 4.75C20.5 14 16 17.5 12 20z';
const ellipse = 'M3 12a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0z';
export default {
  'heart-pulse': { tags: 'health heartbeat cardio vital', anim: 'beat', svg: `
    <path class="s" d="${heart}"/><path class="a" d="M6.5 12.5H9l1.5-2.5 2.5 5 1.5-2.5H17"/>` },
  pill: { tags: 'medicine capsule drug pharmacy', anim: 'tilt', computed: true, svg: `
    <path class="s" d="${rotate(rect(3.5, 8.5, 17, 7, 3.5), -45)}"/><path class="t" d="${rotate('M12 8.5h5a3.5 3.5 0 0 1 0 7h-5z', -45)}"/><path d="${rotate('M12 8.5v7', -45)}"/>` },
  stethoscope: { tags: 'doctor medical health checkup', anim: 'swing', svg: `
    <path d="M6 3.5H5a1 1 0 0 0-1 1v5a5 5 0 0 0 10 0v-5a1 1 0 0 0-1-1h-1"/><path d="M9 14.5v1a5 5 0 0 0 10 0v-2"/><circle class="s" cx="19" cy="11.5" r="2"/>` },
  syringe: { tags: 'vaccine injection needle medical', anim: 'nudge-left', computed: true, svg: `
    <path class="s" d="${rotate(rect(7, 9.5, 9, 5, 1), -45)}"/><path d="${rotate('M7 12H3M16 12h3.5M19.5 9.5v5M16 8.5v7', -45)}"/><path class="a" d="${rotate('M10 9.5v2M13 9.5v2', -45)}"/>` },
  bandage: { tags: 'plaster first aid injury heal', anim: 'tilt', computed: true, svg: `
    <path class="s" d="${rotate(rect(3, 8, 18, 8, 4), -45)}"/><path d="${rotate('M9.5 8v8M14.5 8v8', -45)}"/>
    ` },
  activity: { tags: 'pulse heartbeat health monitor', anim: 'draw', svg: `<path d="M2.5 12h4L9 5l5 14 2.5-7h5"/>` },
  dna: { tags: 'genetics biology science helix', anim: 'turn', svg: `
    <path d="M7 3c0 4.5 10 4.5 10 9s-10 4.5-10 9"/><path d="M17 3c0 4.5-10 4.5-10 9s10 4.5 10 9"/><path class="a" d="M9.5 5h5M8.5 12h7M9.5 19h5"/>` },
  flask: { tags: 'chemistry lab science experiment beaker', anim: 'wiggle', svg: `
    <path class="s" d="M9.5 3.5V9l-5 9a1.75 1.75 0 0 0 1.53 2.5h11.94a1.75 1.75 0 0 0 1.53-2.5l-5-9V3.5"/><path d="M8 3.5h8"/><path class="a" d="M6.5 14.5h11"/>` },
  atom: { tags: 'science physics react nuclear', anim: 'spin', computed: true, svg: `
    <path d="${ellipse}"/><path d="${rotate(ellipse, 60)}"/><path d="${rotate(ellipse, -60)}"/><circle class="f" cx="12" cy="12" r=".75"/>` },
  'test-tube': { nudge: [-1.5, 1.5], tags: 'lab science chemistry sample', anim: 'wiggle', computed: true, svg: `
    <path class="s" d="${rotate('M9.5 3v14a2.5 2.5 0 0 0 5 0V3z', 30)}"/><path d="${rotate('M8 3h8', 30)}"/><path class="a" d="${rotate('M9.5 12h5', 30)}"/>` },
  'first-aid': { tags: 'medical kit emergency health', anim: 'bounce', svg: `
    <rect class="s" x="3" y="6.5" width="18" height="13.5" rx="2.5"/><path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5"/><path class="a" d="M12 10.25v6M9 13.25h6"/>` },
  tooth: { tags: 'dental dentist teeth health', anim: 'wiggle', svg: `
    <path class="s" d="M12 5.5c-1.5-1-3-1.5-4.5-1.5C5 4 3.5 6 3.5 8.5c0 2.5 1 4 1.5 6 .5 2.5 1 5.5 2.5 5.5s1.75-2 2-3.5c.25-1.5 1-2.5 2.5-2.5s2.25 1 2.5 2.5c.25 1.5.5 3.5 2 3.5s2-3 2.5-5.5c.5-2 1.5-3.5 1.5-6 0-2.5-1.5-4.5-4-4.5-1.5 0-3 .5-4.5 1.5z"/>` },
};
