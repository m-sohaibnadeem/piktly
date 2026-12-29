import { union, subtract, circle } from '../helpers.mjs';
export const category = 'Food & Drink';
export default {
  coffee: { tags: 'cup mug drink cafe tea', anim: 'float@steam', svg: `
    <path class="s" d="M4 9.5h12V16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/>
    <path class="a" data-part="steam" d="M7 3.75c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25M10 3.75c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25M13 3.75c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25"/>` },
  pizza: { tags: 'food slice fast lunch', anim: 'tilt', svg: `
    <path class="s" d="M12 21 3.5 6.5a14 14 0 0 1 17 0z"/><path d="M5.2 9.4a11 11 0 0 1 13.6 0"/><circle class="a" cx="10" cy="12" r="1.25"/><circle class="a" cx="14.5" cy="11.5" r="1"/><circle class="a" cx="12.25" cy="15.75" r="1"/>` },
  burger: { tags: 'hamburger food fast meal', anim: 'bounce', svg: `
    <path class="s" d="M4 10.5a8 7 0 0 1 16 0z"/><rect class="a" x="3" y="12.75" width="18" height="2.5" rx="1.25"/><path class="s" d="M4 17.5h16v.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z"/>
    <circle class="f" cx="9" cy="7" r=".25"/><circle class="f" cx="12" cy="6" r=".25"/><circle class="f" cx="15" cy="7" r=".25"/>` },
  apple: { tags: 'fruit food healthy fresh', anim: 'swing', svg: `
    <path class="s" d="M12 7.5c-1.5-1-5.5-1.5-7 2-1.6 3.7.4 9.5 3.5 11 1.4.7 2.3-.2 3.5-.2s2.1.9 3.5.2c3.1-1.5 5.1-7.3 3.5-11-1.5-3.5-5.5-3-7-2z"/>
    <path d="M12 7.5c0-1.5.5-3 2-4"/><path class="a" d="M13 5.5c.5-1.8 2-2.5 3.75-2.5-.3 1.7-1.7 2.5-3.75 2.5z"/>` },
  cake: { tags: 'birthday party celebrate dessert', anim: 'tada', svg: `
    <path class="s" d="M4 20.5v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7"/><path d="M3 20.5h18"/>
    <path d="M4 15.5c1.33 0 1.33 1.25 2.67 1.25S8 15.5 9.33 15.5s1.34 1.25 2.67 1.25 1.33-1.25 2.67-1.25 1.33 1.25 2.66 1.25S18.67 15.5 20 15.5"/>
    <path d="M8 11.5v-3"/><path d="M12 11.5v-3"/><path d="M16 11.5v-3"/>
    <path class="a" d="M8 4.5c.75.75.75 1.75 0 2.25-.75-.5-.75-1.5 0-2.25zM12 4.5c.75.75.75 1.75 0 2.25-.75-.5-.75-1.5 0-2.25zM16 4.5c.75.75.75 1.75 0 2.25-.75-.5-.75-1.5 0-2.25z"/>` },
  wine: { tags: 'glass drink alcohol bar', anim: 'swing', svg: `
    <path class="s" d="M7.25 3h9.5l.5 5.25a5.25 5.25 0 0 1-10.5 0z"/><path class="a" d="M6.85 7.5h10.3"/><path d="M12 13.5v7"/><path d="M8.5 20.5h7"/>` },
  beer: { tags: 'mug drink pub alcohol', anim: 'tilt', svg: `
    <path class="s" d="M5 8h10v11a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 5 19z"/><path class="a" d="M5 8a2.25 2.25 0 0 1 2.5-3 2.75 2.75 0 0 1 5 0A2.25 2.25 0 0 1 15 8"/>
    <path d="M15 10.5h2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2"/><path d="M8.5 11.5V17"/><path d="M11.5 11.5V17"/>` },
  utensils: { tags: 'restaurant fork knife eat dining', anim: 'wiggle', svg: `
    <path d="M6.5 3v5.5a2.5 2.5 0 0 0 5 0V3"/><path d="M9 3v18"/><path class="s" d="M17.5 13.5V3c-2.2 1.3-3.5 4-3.5 7.5V12a1.5 1.5 0 0 0 1.5 1.5z"/><path d="M17.5 13.5V21"/>` },
  cookie: { tags: 'biscuit snack sweet cache', anim: 'turn', computed: true, svg: `
    <path class="s" d="${subtract(circle(12, 12, 9), circle(20.5, 5.5, 3.75))}"/>
    <circle class="f" cx="8" cy="9" r=".5"/><circle class="f" cx="12.5" cy="10" r=".5"/><circle class="f" cx="13.5" cy="15" r=".5"/><circle class="f" cx="8.5" cy="15.5" r=".5"/><circle class="f" cx="16.75" cy="12.75" r=".5"/>` },
  'ice-cream': { tags: 'dessert cone sweet summer', anim: 'wiggle', svg: `
    <path class="s" d="M6.5 9.5a5.5 5.5 0 0 1 11 0A1.5 1.5 0 0 1 16 11H8a1.5 1.5 0 0 1-1.5-1.5z"/><path d="m8 11 4 9.5 4-9.5"/><path class="a" d="M9.25 14h5.5"/><path class="a" d="M10.5 17h3"/>` },
  egg: { tags: 'breakfast food easter protein', anim: 'wiggle', svg: `
    <path class="s" d="M12 3c3.5 0 7 5.5 7 10.5a7 7 0 0 1-14 0C5 8.5 8.5 3 12 3z"/><path class="a" d="M8.5 14A3.5 3.5 0 0 0 11 17.25"/>` },
  carrot: { tags: 'vegetable food healthy vegan', anim: 'swing', svg: `
    <path class="s" d="M3.5 20.5c3.2-1 9.4-4.3 11.2-6.1a3.5 3.5 0 0 0-5-5C7.9 11.1 4.5 17.3 3.5 20.5z"/><path d="m8 14.75 1.25 1.25"/><path d="m10.25 11.75 1.25 1.25"/>
    <path class="a" d="m14.75 9.25 4.75-4.75M14.5 8.5 14 3.5M15.5 9.5l5 .5"/>` },
  'chef-hat': { tags: 'cook kitchen recipe restaurant', anim: 'bounce', computed: true, svg: `
    <path class="s" d="${union(circle(7.5, 9.5, 3.5), circle(12, 7.5, 4.5), circle(16.5, 9.5, 3.5), 'M7.5 9.5h9v4h-9z')}"/><path class="s" d="M7.5 13.5v6a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-6"/><path class="a" d="M7.5 17h9"/>` },
  cherry: { tags: 'fruit berry sweet food', anim: 'swing', svg: `
    <circle class="s" cx="7.5" cy="16.5" r="3.5"/><circle class="s" cx="16.5" cy="17" r="3.5"/><path d="M7.5 13c.5-4 2.5-7 6-9.5"/><path d="M16.5 13.5c-.5-3-1.5-6-3-10"/>
    <path class="a" d="M13.5 3.5c1.5-.5 4-.5 5.5 1-1.5 1-4 1-5.5-1z"/>` },
};
