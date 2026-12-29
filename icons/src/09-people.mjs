import { scallop } from '../helpers.mjs';
export const category = 'People & Status';
const head = (cx) => `<circle class="s" cx="${cx}" cy="7.75" r="4"/>`;
export default {
  users: { tags: 'team group people members', anim: 'bounce', svg: `
    <circle class="s" cx="9" cy="7.5" r="3.5"/><path class="s" d="M2.5 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/>
    <path class="a" d="M15.5 4.3a3.5 3.5 0 0 1 0 6.4"/><path class="a" d="M18 14.25c2.1.75 3.5 2.6 3.5 5.25"/>` },
  'user-plus': { tags: 'add invite person member', anim: 'pop', svg: `
    ${head(9.5)}<path class="s" d="M2.5 20c0-3.6 3.13-6.25 7-6.25s7 2.65 7 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/><path class="a" d="M19 8v6"/><path class="a" d="M16 11h6"/>` },
  'user-check': { tags: 'verified approved person', anim: 'draw', svg: `
    ${head(9.5)}<path class="s" d="M2.5 20c0-3.6 3.13-6.25 7-6.25s7 2.65 7 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/><path class="a" d="m15.5 11 2 2 4-4"/>` },
  smile: { tags: 'happy face emoji good', anim: 'tada', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle class="f" cx="9" cy="9.5" r=".5"/><circle class="f" cx="15" cy="9.5" r=".5"/>` },
  frown: { tags: 'sad face emoji bad', anim: 'shake', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M8.5 16.5a4.5 4.5 0 0 1 7 0"/><circle class="f" cx="9" cy="9.5" r=".5"/><circle class="f" cx="15" cy="9.5" r=".5"/>` },
  'thumbs-up': { tags: 'like approve good yes', anim: 'bounce', svg: `<rect class="s" x="2.5" y="10" width="3" height="10.5" rx="1"/><path class="s" d="M7.5 10.5 11 4a1.75 1.75 0 0 1 3.15 1.45L13.5 9.5h5a2 2 0 0 1 1.96 2.39l-1.4 7a2 2 0 0 1-1.96 1.61H7.5z"/>` },
  'thumbs-down': { tags: 'dislike reject bad no', anim: 'nudge-down', svg: `<rect class="s" x="2.5" y="3.5" width="3" height="10.5" rx="1"/><path class="s" d="M7.5 13.5 11 20a1.75 1.75 0 0 0 3.15-1.45L13.5 14.5h5a2 2 0 0 0 1.96-2.39l-1.4-7a2 2 0 0 0-1.96-1.61H7.5z"/>` },
  award: { tags: 'medal badge achievement prize', anim: 'swing', svg: `
    <circle class="s" cx="12" cy="9" r="6"/><path d="m8.5 13.9-1 7.6 4.5-2.5 4.5 2.5-1-7.6"/>` },
  trophy: { tags: 'winner prize cup champion', anim: 'tada', svg: `<path class="s" d="M7 4h10v5.5a5 5 0 0 1-10 0z"/><path d="M7 6H5a1 1 0 0 0-1 1v1a4 4 0 0 0 3.6 3.98"/><path d="M17 6h2a1 1 0 0 1 1 1v1a4 4 0 0 1-3.6 3.98"/><path d="M12 14.5v4"/><path class="s" d="M8 20.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2z"/>` },
  crown: { tags: 'king premium pro vip royal', anim: 'bounce', svg: `<path class="s" d="m4 8 4 4 4-7 4 7 4-4-1.5 10h-13z"/><path d="M5.5 20.5h13"/>` },
  flag: { tags: 'report mark milestone goal', anim: 'swing', svg: `
    <path d="M4.5 21.5v-18"/><path class="s" d="M4.5 4.5c5-3 9.5 3 14.5 0v9c-5 3-9.5-3-14.5 0z"/>` },
  shield: { tags: 'security protection safe guard', anim: 'pop', svg: `
    <path class="s" d="M12 2.5 19.5 5.5V11c0 4.9-3.2 8.6-7.5 10.5C7.7 19.6 4.5 15.9 4.5 11V5.5z"/>` },
  'shield-check': { tags: 'security verified protected safe', anim: 'draw', svg: `
    <path class="s" d="M12 2.5 19.5 5.5V11c0 4.9-3.2 8.6-7.5 10.5C7.7 19.6 4.5 15.9 4.5 11V5.5z"/><path d="m8.75 12 2.25 2.25 4.25-4.5"/>` },
  key: { tags: 'password access login unlock', anim: 'tilt', svg: `
    <circle class="s" cx="8" cy="16" r="4.5"/><circle class="f" cx="6.75" cy="17.25" r=".25"/><path d="M11.18 12.82 20 4"/><path d="m16.5 7.5 3 3"/><path d="m13.75 10.25 2.25 2.25"/>` },
  'badge-check': { tags: 'verified certified approved official', anim: 'tada', computed: true, svg: `
    <path class="s" d="${scallop(12, 12, 9.75, 8.25, 8)}"/><path d="m8.5 12.25 2.5 2.5 4.5-5"/>` },
  'user-minus': { tags: 'remove person member delete', anim: 'pop', svg: `
    ${head(9.5)}<path class="s" d="M2.5 20c0-3.6 3.13-6.25 7-6.25s7 2.65 7 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/><path class="a" d="M16 11h6"/>` },
  'user-x': { tags: 'remove block person ban', anim: 'shake', svg: `
    ${head(9.5)}<path class="s" d="M2.5 20c0-3.6 3.13-6.25 7-6.25s7 2.65 7 6.25a.75.75 0 0 1-.75.75H3.25A.75.75 0 0 1 2.5 20z"/><path class="a" d="m16.5 8.5 4.5 4.5M21 8.5 16.5 13"/>` },
  'id-card': { tags: 'identity badge profile license', anim: 'tilt', svg: `
    <rect class="s" x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16a3 3 0 0 1 6 0"/><path class="a" d="M14 10h4.5M14 13.5h3"/>` },
  'graduation-cap': { tags: 'education school learn degree', anim: 'bounce', svg: `
    <path class="s" d="M2.5 9.5 12 5.25l9.5 4.25L12 13.75z"/><path d="M6.5 11.5V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5"/><path class="a" d="M21.5 9.5v5"/>` },
  briefcase: { tags: 'work job business portfolio', anim: 'bounce', svg: `
    <rect class="s" x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path class="a" d="M3 12.5h18"/><path d="M12 11.5v2"/>` },
  meh: { tags: 'neutral face emoji okay', anim: 'wiggle', svg: `
    <circle class="s" cx="12" cy="12" r="9.5"/><path d="M8.5 15h7"/><circle class="f" cx="9" cy="9.5" r=".5"/><circle class="f" cx="15" cy="9.5" r=".5"/>` },
  glasses: { nudge: [0, -1.5], tags: 'vision read eyewear nerd', anim: 'tilt', svg: `
    <circle class="t" cx="6.5" cy="14" r="3.5"/><circle class="t" cx="17.5" cy="14" r="3.5"/><path d="M10 13.5a2 2 0 0 1 4 0"/><path d="M3 13.5 2.5 12M21 13.5l.5-1.5"/>` },
};
