import { rotate, rays } from '../helpers.mjs';
export const category = 'Holidays & Celebration';
export default {
  'party-popper': { tags: 'celebrate confetti party congrats', anim: 'tada', svg: `
    <path class="s" d="M8 8.5 3.1 19.4a1.15 1.15 0 0 0 1.5 1.5L15.5 16c.9-.4.35-2.75-1.6-4.75S8.4 7.6 8 8.5z"/><path d="m6.25 13 4.75 4.75"/><path class="a" d="M12 8.5c1.75-1.25 1.75-3 .75-5M15.5 12c1.25-1.75 3-1.75 5-.75M14.75 9.25l3.5-3.5"/><circle class="f" cx="20" cy="4" r=".25"/><circle class="f" cx="8" cy="4" r=".25"/><circle class="f" cx="20" cy="16" r=".25"/><circle class="f" cx="17" cy="3" r=".1"/>` },
  balloon: { tags: 'party birthday celebrate float', anim: 'float', svg: `
    <path class="s" d="M12 15.5c-3.25 0-5.5-3-5.5-6.25a5.5 5.5 0 0 1 11 0c0 3.25-2.25 6.25-5.5 6.25z"/><path d="m11 17.5 1-2 1 2z"/><path class="a" d="M12 17.5c0 1.5-1.5 2-1.5 3.5"/><path d="M9.5 7.5a2.5 2.5 0 0 1 1.75-1.5"/>` },
  'christmas-tree': { tags: 'holiday xmas winter festive', anim: 'wiggle', svg: `
    <path class="s" d="M12 4 7 10h2.5L6 15h3l-4 4.5h14L15 15h3l-3.5-5H17z"/><path d="M12 19.5v2"/><circle class="a f" cx="10.5" cy="12.5" r=".5"/><circle class="a f" cx="13.5" cy="16.5" r=".5"/>` },
  pumpkin: { tags: 'halloween autumn fall harvest', anim: 'bounce', svg: `
    <path class="s" d="M12 7.25C10.5 6 8.5 5.75 6.75 6.5 4 7.75 3 11 3.5 14c.5 3.25 2.75 5.5 5.25 5.5 1.25 0 2.25-.5 3.25-1 1 .5 2 1 3.25 1 2.5 0 4.75-2.25 5.25-5.5.5-3-.5-6.25-3.25-7.5-1.75-.75-3.75-.5-5.25.75z"/>
    <path d="M9.25 6.25c-1.75 3.5-1.75 9.25 0 13"/><path d="M14.75 6.25c1.75 3.5 1.75 9.25 0 13"/><path class="a" d="M12 7.25V5.5c0-1 .5-1.75 1.5-2"/>` },
  candy: { tags: 'sweet halloween treat sugar', anim: 'wiggle', computed: true, svg: `
    <path class="t" d="${rotate('M8.25 10.5 4 7.75c-.5-.3-1 0-1 .6v7.3c0 .6.5.9 1 .6l4.25-2.75', -45)}"/><path class="t" d="${rotate('M15.75 10.5 20 7.75c.5-.3 1 0 1 .6v7.3c0 .6-.5.9-1 .6l-4.25-2.75', -45)}"/>
    <circle class="s" cx="12" cy="12" r="4"/><path class="a" d="${rotate('M10.5 8.3c1.25 2 1.25 5.4 0 7.4M13.5 8.3c1.25 2 1.25 5.4 0 7.4', -45)}"/>` },
  fireworks: { tags: 'celebrate new year party sparkle', anim: 'pop', computed: true, svg: `
    <path d="${rays(12, 9.5, 3, 7, 8, -90)}"/><circle class="f" cx="12" cy="9.5" r=".25"/><path class="a" d="M12 18.5v3M7.5 17.5 5 21M16.5 17.5 19 21"/>` },
};
