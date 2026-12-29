export const category = 'Text Formatting';
export default {
  bold: { tags: 'text strong weight format b', anim: 'pop', svg: `
    <path d="M7 4.5h5.75a3.75 3.75 0 0 1 0 7.5H7z"/><path d="M7 12h6.75a3.75 3.75 0 0 1 0 7.5H7z"/>` },
  italic: { tags: 'text slant emphasis format i', anim: 'tilt', svg: `
    <path d="M10.5 4.5h7.5"/><path d="M6 19.5h7.5"/><path d="m14.25 4.5-4.5 15"/>` },
  underline: { tags: 'text format u line', anim: 'pop', svg: `
    <path d="M7 4.5V11a5 5 0 0 0 10 0V4.5"/><path class="a" d="M5.5 20h13"/>` },
  strikethrough: { tags: 'text format strike delete', anim: 'pop', svg: `
    <path d="M16.25 7.25C15.6 5.6 14 4.5 12 4.5c-2.5 0-4.25 1.4-4.25 3.25 0 1.15.6 2 1.6 2.6"/><path d="M8 16.5c.6 1.75 2.15 3 4.25 3 2.6 0 4.5-1.4 4.5-3.4 0-.6-.15-1.15-.45-1.6"/><path class="a" d="M4.5 12h15"/>` },
  heading: { tags: 'text title h header format', anim: 'pop', svg: `
    <path d="M6 4.5v15"/><path d="M18 4.5v15"/><path class="a" d="M6 12h12"/>` },
  type: { tags: 'text font typography letter', anim: 'pop', svg: `
    <path d="M5 7V5h14v2"/><path d="M12 5v14.5"/><path d="M9.25 19.5h5.5"/>` },
  'align-left': { tags: 'text paragraph alignment', anim: 'slide-back', svg: `
    <path d="M4 6h16"/><path data-part="short" d="M4 10h10"/><path d="M4 14h16"/><path data-part="short" d="M4 18h10"/>` },
  'align-center': { tags: 'text paragraph alignment middle', anim: 'pop', svg: `
    <path d="M4 6h16"/><path d="M7 10h10"/><path d="M4 14h16"/><path d="M7 18h10"/>` },
  'align-right': { tags: 'text paragraph alignment', anim: 'slide', svg: `
    <path d="M4 6h16"/><path d="M10 10h10"/><path d="M4 14h16"/><path d="M10 18h10"/>` },
  'align-justify': { tags: 'text paragraph alignment block', anim: 'pop', svg: `
    <path d="M4 6h16"/><path d="M4 10h16"/><path d="M4 14h16"/><path d="M4 18h16"/>` },
  'list-ordered': { tags: 'numbers numbered steps ol', anim: 'pop', svg: `
    <path d="M10.5 6.5h9.5"/><path d="M10.5 12h9.5"/><path d="M10.5 17.5h9.5"/><path class="a" d="M4.25 5 5.5 4.25V9"/><path class="a" d="M4 13.25a1.4 1.4 0 1 1 2.5.85L4 17.25h2.75"/>` },
  'list-checks': { tags: 'todo tasks checklist done', anim: 'draw', svg: `
    <path d="M11.5 7h8.5"/><path d="M11.5 17h8.5"/><path class="a" d="m4 7 1.75 1.75L9 5.5"/><path class="a" d="m4 17 1.75 1.75L9 15.5"/>` },
  indent: { tags: 'text tab increase move right', anim: 'nudge-right@arrow', svg: `
    <path d="M4 5h16"/><path d="M11.5 10h8.5"/><path d="M11.5 14h8.5"/><path d="M4 19h16"/><path class="a" data-part="arrow" d="m4.5 9.5 3 2.5-3 2.5"/>` },
  outdent: { tags: 'text tab decrease move left', anim: 'nudge-left@arrow', svg: `
    <path d="M4 5h16"/><path d="M11.5 10h8.5"/><path d="M11.5 14h8.5"/><path d="M4 19h16"/><path class="a" data-part="arrow" d="m7.5 9.5-3 2.5 3 2.5"/>` },
  pilcrow: { tags: 'paragraph mark text format', anim: 'pop', svg: `
    <path class="s" d="M13 4.5h-2.75a4.25 4.25 0 0 0 0 8.5H13z"/><path d="M13 4.5v15M17 4.5v15M13 4.5h6"/>` },
  highlighter: { nudge: [-1.5, -1], tags: 'marker highlight text pen', anim: 'wiggle', svg: `
    <path class="s" d="m9.5 14.5 3 3 7.75-7.75a2.12 2.12 0 0 0 0-3l0 0a2.12 2.12 0 0 0-3 0z"/><path d="m9.5 14.5-2.5 2.75V19h2.25l3.25-1.5"/><path class="a" d="M14.5 20.5h6"/>` },
  'case-sensitive': { tags: 'text size letters aa match case', anim: 'pop', svg: `
    <path d="m2.75 18.5 4.75-12 4.75 12"/><path d="M4.5 14.25h6"/><circle class="a" cx="17.75" cy="15.75" r="2.75"/><path class="a" d="M20.5 13v5.5"/>` },
  'text-cursor': { tags: 'ibeam caret input select', anim: 'flash', svg: `
    <path d="M9 4.5h1.25A1.75 1.75 0 0 1 12 6.25v11.5a1.75 1.75 0 0 1-1.75 1.75H9"/><path d="M15 4.5h-1.25A1.75 1.75 0 0 0 12 6.25"/><path d="M15 19.5h-1.25A1.75 1.75 0 0 1 12 17.75"/><path class="a" d="M9.75 12h4.5"/>` },
  'text-wrap': { tags: 'wrap lines paragraph return', anim: 'pop', svg: `
    <path d="M4 6h16"/><path d="M4 18h5"/><path class="a" d="M4 12h12.25a2.75 2.75 0 0 1 0 5.5H13"/><path class="a" d="m15 15.5-2 2 2 2"/>` },

};
