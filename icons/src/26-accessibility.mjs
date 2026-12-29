export const category = 'Accessibility';
export default {
  accessibility: { tags: 'a11y universal access person', anim: 'pop', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><circle class="f" cx="12" cy="7.25" r=".75"/><path class="a" d="M7.5 10 12 11l4.5-1"/><path class="a" d="M12 11v2.5l-2 3.5"/><path class="a" d="m12 13.5 2 3.5"/>` },
  wheelchair: { tags: 'disability mobility accessible a11y', anim: 'nudge-right', svg: `
    <circle class="f" cx="11" cy="4" r=".75"/><path d="M11 7v6h5l2.5 5.5H20"/><path d="M11 9.5h4"/><path class="a" d="M8.25 10.25A5.25 5.25 0 1 0 15.5 17"/>` },
  ear: { tags: 'hearing listen audio sound a11y', anim: 'wiggle', svg: `
    <path class="s w" d="M6.5 9a5.5 5.5 0 0 1 11 0c0 3.5-3 4.5-3 7.25a3.25 3.25 0 0 1-6.25 1.25C7.75 15 6.5 12.25 6.5 9z"/><path d="M6.5 9a5.5 5.5 0 0 1 11 0c0 3.5-3 4.5-3 7.25a3.25 3.25 0 0 1-6.25 1.25"/><path class="a" d="M9.5 9.25a2.5 2.5 0 0 1 5 0c0 1.25-1 1.75-1.75 2.5"/>` },
  captions: { tags: 'subtitles cc closed captions video a11y', anim: 'pop', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="14" rx="2.5"/><path class="a" d="M10.5 10.5a2 2 0 1 0 0 3"/><path class="a" d="M17 10.5a2 2 0 1 0 0 3"/>` },
  braille: { tags: 'blind reading touch a11y dots', anim: 'pop', svg: `
    <circle class="f" cx="7.5" cy="6" r=".75"/><circle class="f" cx="7.5" cy="12" r=".75"/><circle class="f" cx="12" cy="12" r=".75"/><circle class="f" cx="7.5" cy="18" r=".75"/><circle class="f" cx="16.5" cy="6" r=".75"/><circle class="f" cx="16.5" cy="18" r=".75"/><circle class="g" cx="12" cy="6" r=".75"/><circle class="g" cx="12" cy="18" r=".75"/><circle class="g" cx="16.5" cy="12" r=".75"/>` },
};
