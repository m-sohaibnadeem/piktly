import { rotate, rect } from '../helpers.mjs';
export const category = 'Science & Space';
export default {
  planet: { tags: 'saturn space astronomy orbit ring', anim: 'turn', svg: `
    <circle class="s" cx="12" cy="12" r="5.5"/><path class="a" d="${rotate('M7.28 9.18A9.5 3.25 0 1 0 16.72 9.18', -20)}"/>` },
  telescope: { tags: 'astronomy stars observe space', anim: 'tilt', svg: `
    <path class="s" d="m4.1 13.05 12.5-7.22a1 1 0 0 1 1.37.37l1.5 2.6a1 1 0 0 1-.37 1.36L6.6 17.38a1 1 0 0 1-1.37-.37l-1.5-2.6a1 1 0 0 1 .37-1.36z"/><path d="m12.5 14.5-3 6.5"/><path d="m12.5 14.5 3 6.5"/><path class="a" d="m19.25 4.75 1.25-.75"/>` },
  'satellite-dish': { tags: 'antenna signal broadcast space tv', anim: 'wiggle', svg: `
    <path class="s" d="M4 9a11 11 0 0 0 11 11z"/><path d="m9.5 14.5 4.25-4.25"/><circle class="f" cx="14.25" cy="9.75" r=".75"/><path class="a" d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5"/><path class="a" d="M15 6.5A2.5 2.5 0 0 1 17.5 9"/>` },
  microscope: { tags: 'science lab biology research zoom', anim: 'tilt', svg: `
    <path class="s" d="m9 4.75 3-1.75 4.5 7.8-3 1.73z"/><path d="M14.5 12.5a5.5 5.5 0 0 1-4 8"/><path d="M4 20.5h14"/><path d="M8 17.5h4"/><path class="a" d="m10.5 10.5-3 1.75"/>` },
  radiation: { tags: 'nuclear radioactive hazard danger', anim: 'spin@blades', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path class="a" data-part="blades" d="M12 12 9.5 7.67A5 5 0 0 0 7 12zM12 12h5a5 5 0 0 0-2.5-4.33zM12 12l-2.5 4.33a5 5 0 0 0 5 0z"/>` },
  comet: { tags: 'space meteor astronomy shooting star', anim: 'nudge-out', svg: `
    <circle class="s" cx="15.5" cy="8.5" r="4"/><path class="a" d="M12.5 11.5 4 20"/><path class="a" d="M11.5 8.5 6 14"/><path class="a" d="M15.5 12.5 10 18"/>` },
  ufo: { nudge: [0, -1], tags: 'alien space flying saucer sci-fi', anim: 'float', svg: `
    <path class="s" d="M8 9.8a4 4 0 0 1 8 0c-2.5-.4-5.5-.4-8 0z"/><ellipse class="s" cx="12" cy="12.5" rx="9.5" ry="3"/><path class="a" d="m7.5 18-1.5 2.5M12 18.5v2.5M16.5 18l1.5 2.5"/>` },
};
