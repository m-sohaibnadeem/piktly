import { union, circle, rotate } from '../helpers.mjs';
export const category = 'Animals';
const bone = union(circle(5.5, 9.75, 2.25), circle(5.5, 14.25, 2.25), circle(18.5, 9.75, 2.25), circle(18.5, 14.25, 2.25), 'M5.5 10.25h13v3.5h-13z');
export default {
  paw: { tags: 'pet dog cat animal print', anim: 'bounce', svg: `
    <path class="s" d="M12 11.5c-2.5 0-5.5 3-5.5 5.75 0 1.75 1.25 2.75 2.75 2.75 1 0 1.75-.5 2.75-.5s1.75.5 2.75.5c1.5 0 2.75-1 2.75-2.75C17.5 14.5 14.5 11.5 12 11.5z"/>
    <circle class="s" cx="5.5" cy="10.5" r="1.75"/><circle class="s" cx="9.25" cy="6.25" r="2"/><circle class="s" cx="14.75" cy="6.25" r="2"/><circle class="s" cx="18.5" cy="10.5" r="1.75"/>` },
  cat: { tags: 'pet kitten animal meow', anim: 'wiggle', svg: `
    <path class="s" d="M5 8.5v-5L9 7h6l4-3.5v5c1 1.5 1.5 3 1.5 4.5 0 4.7-3.8 7.5-8.5 7.5S3.5 17.7 3.5 13c0-1.5.5-3 1.5-4.5z"/>
    <circle class="f" cx="9" cy="12.5" r=".5"/><circle class="f" cx="15" cy="12.5" r=".5"/><path class="a" d="M11 15.25h2l-1 1z"/>` },
  fish: { tags: 'sea ocean seafood aquarium', anim: 'swing', svg: `
    <path class="s" d="M21.5 12c-1.75-3.5-5-6-9-6-3 0-5.5 1.5-7.5 3.5L3 7.5v9l2-2c2 2 4.5 3.5 7.5 3.5 4 0 7.25-2.5 9-6z"/><circle class="f" cx="16.75" cy="11" r=".5"/><path class="a" d="M12 9.5c-.75 1.5-.75 3.5 0 5"/>` },
  bird: { tags: 'tweet animal fly nature', anim: 'float', svg: `
    <path class="s" d="M16.5 4.5A3.5 3.5 0 0 1 20 8v1.5c0 5-3.5 8.5-8.5 8.5-3.5 0-6.5-2-8-5l8-1.5c.5-4 2-7 5-7z"/><path d="m20 7 1.5.75L20 8.5"/><circle class="f" cx="16.75" cy="7.5" r=".5"/>
    <path class="a" d="M8 12.5c2 0 4.5-.5 6-2.5"/><path d="M10 18v2.5"/><path d="M13 17.75v2.75"/>` },
  butterfly: { tags: 'insect nature spring wings', anim: 'float', svg: `
    <path class="s" d="M11 8.5C9.5 6 7 4 5 4 3.75 4 3 4.75 3 6.25 3 9.5 6 12 11 12z"/><path class="s" d="M13 8.5c1.5-2.5 4-4.5 6-4.5 1.25 0 2 .75 2 2.25 0 3.25-3 5.75-8 5.75z"/>
    <path class="t" d="M11 13c-4 0-6.5 1.25-6.5 3.75 0 1.75 1.25 2.75 2.75 2.75 2.25 0 3.75-2 3.75-4.5z"/><path class="t" d="M13 13c4 0 6.5 1.25 6.5 3.75 0 1.75-1.25 2.75-2.75 2.75-2.25 0-3.75-2-3.75-4.5z"/>
    <path class="a" d="M12 8v10"/><path d="M12 8 10.75 5M12 8l1.25-3"/>` },
  bone: { tags: 'dog pet treat skeleton', anim: 'tilt', computed: true, svg: `<path class="s" d="${rotate(bone, -45)}"/>` },
};
