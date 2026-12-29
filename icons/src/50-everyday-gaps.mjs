// Everyday ideas that people search for and other categories do not cover.
export const category = 'Files';
const kind = (category) => (tags, anim, svg, more) => ({ category, tags, anim, svg, computed: true, ...more });
const F = kind('Files'), I = kind('Interface'), H = kind('Household'), C = kind('Clothing & Fashion');

export default {
  'file-pdf': F('pdf document acrobat export print', 'pop', `<path class="s" d="M7 2.75h7.25L19.5 8v8H5V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><rect class="k" x="2.5" y="11.75" width="19" height="9.5" rx="2.25"/><path class="o" d="M6 19v-5h1.25a1.5 1.5 0 0 1 0 3H6M10.75 14v5h.5a2.5 2.5 0 0 0 0-5zM16 19v-5h2.5M16 16.5h2"/>`),
  newspaper: F('news press article headline media blog', 'pop', `<path class="a" d="M6.25 9h-1a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1"/><path class="s" d="M8.25 4h10.5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6.25V6a2 2 0 0 1 2-2z"/><rect x="9.5" y="7.25" width="4" height="4" rx=".75"/><path d="M16.75 7.25h.75M16.75 11.25h.75M9.5 14h8M9.5 17h4.5"/>`),
  backspace: I('delete erase key keyboard remove', 'nudge-left', `<path class="s" d="M9.2 5h9.55a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9.2a2.5 2.5 0 0 1-1.95-.95L3.2 12.95a1.5 1.5 0 0 1 0-1.9l4.05-5.1A2.5 2.5 0 0 1 9.2 5z"/><path d="M11.25 9.5l5 5M16.25 9.5l-5 5"/>`),
  copyright: I('legal rights license intellectual property', 'pop', `<circle class="s" cx="12" cy="12" r="9.5"/><path d="M15 9.25a4 4 0 1 0 0 5.5"/>`),
  'door-open': H('entrance exit enter leave room open', 'pop', `<path d="M13.5 5h2.75a2 2 0 0 1 2 2v14M2.75 21h18.5"/><path class="s" d="M7.15 4.35l4.95-1.5a1.1 1.1 0 0 1 1.4 1.05V21H5.75V6.25a2 2 0 0 1 1.4-1.9z"/><circle class="f" cx="10.5" cy="12.5" r=".5"/>`),
  pajamas: C('sleepwear nightwear bedtime sleep clothes', 'swing', `<path class="s" d="M8.75 2.75h6.5l4.25 2 1.75 5.5-3 1-1-2.5v3.5H6.75v-3.5l-1 2.5-3-1 1.75-5.5z"/><path d="M8.75 2.75L12 6.5l3.25-3.75"/><path class="s" d="M6.75 14.5h10.5l.75 6.75h-4.25L12 17.25l-1.75 4H6z"/><circle class="f" cx="12" cy="9.25" r=".5"/>`),
};
