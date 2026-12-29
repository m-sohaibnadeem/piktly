export const category = 'Mathematics';
export default {
  percent: { tags: 'discount ratio rate math', anim: 'turn', svg: `
    <path d="M18.5 5.5l-13 13"/><circle class="s" cx="7" cy="7" r="2.5"/><circle class="s" cx="17" cy="17" r="2.5"/>` },
  divide: { tags: 'division math operator', anim: 'pop', svg: `
    <path d="M5 12h14"/><circle class="f" cx="12" cy="6.75" r=".75"/><circle class="f" cx="12" cy="17.25" r=".75"/>` },
  equal: { tags: 'equals math operator same', anim: 'pop', svg: `
    <path d="M5 9h14"/><path d="M5 15h14"/>` },
  'not-equal': { tags: 'unequal math operator different', anim: 'shake', svg: `
    <path d="M5 9h14"/><path d="M5 15h14"/><path class="a" d="m16 4.5-8 15"/>` },
  'plus-minus': { tags: 'tolerance math operator approximately', anim: 'pop', svg: `
    <path d="M12 4v9"/><path d="M7.5 8.5h9"/><path d="M7.5 18.5h9"/>` },
  sigma: { tags: 'sum total math greek', anim: 'pop', svg: `
    <path d="M18 7V4.5H6l6 7.5-6 7.5h12V17"/>` },
  pi: { nudge: [0, -1], tags: 'math greek constant circle', anim: 'pop', svg: `
    <path d="M4.5 6.5h15"/><path d="M9 6.5v13"/><path d="M15 6.5v10.5a2.5 2.5 0 0 0 4 2"/>` },
  'square-root': { tags: 'radical math root', anim: 'draw', svg: `
    <path d="M3 13.5h2.5l3.5 6.5 4.5-15H21"/>` },
  function: { nudge: [-1, -0.5], tags: 'fx formula math equation', anim: 'pop', svg: `
    <path d="M14.5 4.5h-1a3 3 0 0 0-3 3v10a3 3 0 0 1-3 3h-1"/><path d="M7.5 10.5h7"/><path class="a" d="m15 13 5 5.5"/><path class="a" d="m20 13-5 5.5"/>` },
  variable: { tags: 'x math algebra unknown', anim: 'pop', svg: `
    <path d="M7.5 4.5C5.5 6.75 4.5 9.25 4.5 12s1 5.25 3 7.5"/><path d="M16.5 4.5c2 2.25 3 4.75 3 7.5s-1 5.25-3 7.5"/><path class="a" d="m9.5 9 5 6"/><path class="a" d="m14.5 9-5 6"/>` },
};
