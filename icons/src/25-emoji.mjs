export const category = 'Emoji';
const face = '<circle class="s" cx="12" cy="12" r="9.5"/>';
const eyes = '<circle class="f" cx="9" cy="9.75" r=".5"/><circle class="f" cx="15" cy="9.75" r=".5"/>';
export default {
  laugh: { tags: 'happy joy lol face emoji', anim: 'tada', svg: `${face}<path class="a" d="M7.75 13.5h8.5a4.25 4.25 0 0 1-8.5 0z"/><path d="M8 9.25 9.5 10 8 10.75"/><path d="M16 9.25 14.5 10l1.5.75"/>` },
  wink: { tags: 'playful joke flirt face emoji', anim: 'pop', svg: `${face}<path class="a" d="M8.5 14.5c.75 1.25 2 2 3.5 2s2.75-.75 3.5-2"/><circle class="f" cx="9" cy="9.75" r=".5"/><path d="M13.75 10h2.5"/>` },
  surprised: { tags: 'shock wow amazed face emoji', anim: 'pop', svg: `${face}${eyes}<circle class="a" cx="12" cy="15" r="2"/>` },
  angry: { tags: 'mad upset rage face emoji', anim: 'shake', svg: `${face}<path class="a" d="M8.5 16.5c.75-1.25 2-2 3.5-2s2.75.75 3.5 2"/><path d="m7.5 8 2.5 1.25"/><path d="m16.5 8-2.5 1.25"/><circle class="f" cx="9" cy="11" r=".5"/><circle class="f" cx="15" cy="11" r=".5"/>` },
  cool: { tags: 'sunglasses chill awesome face emoji', anim: 'pop', svg: `${face}<path class="a" d="M5 9h14M6 9h4.5v1.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM13.5 9H18v1.5a2 2 0 0 1-2 2h-.5a2 2 0 0 1-2-2z"/><path d="M9.5 16c.75.5 1.5.75 2.5.75s1.75-.25 2.5-.75"/>` },
  'heart-eyes': { tags: 'love crush adore face emoji', anim: 'beat', svg: `${face}<path class="a" d="M8.75 15c.75 1 1.9 1.5 3.25 1.5s2.5-.5 3.25-1.5z"/><path class="a" d="M9 11.25 7.5 9.75a.9.9 0 0 1 1.5-1 .9.9 0 0 1 1.5 1zM15 11.25l-1.5-1.5a.9.9 0 0 1 1.5-1 .9.9 0 0 1 1.5 1z"/>` },
  sleepy: { tags: 'tired sleep zzz face emoji', anim: 'float', svg: `${face}<path d="M7.75 10.25c.5.5 1.5.5 2 0"/><path d="M14.25 10.25c.5.5 1.5.5 2 0"/><path class="a" d="M10.5 15.5h3"/>` },
};
