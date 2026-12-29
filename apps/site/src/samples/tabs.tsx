import type { ReactNode } from 'react';
import { Tabs } from '~/components/tabs/tabs';
/* One harbour, 2400 wide. Every tab shows its own quarter, and because the page comes from the side, you turn your head. */
const water = (y: number, high: number, long: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 2400; x += long) d += `q${long / 4} ${-high} ${long / 2} 0t${long / 2} 0`;
  return d;
};
const boat = (x: number, y: number, s = 1, lamp?: boolean) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path data-solid="" d="M-34 0H36C32 12 24 18 14 18H-16C-26 18-32 11-34 0Z" />
    <path d="M0 0V-58" />
    <path data-solid="" d="M5 -54C24 -40 30 -24 31 -9H5Z" />
    <path data-solid="" d="M-5 -44C-16 -32 -22 -20 -24 -9H-5Z" />
    {lamp && <circle data-glow="" cx="0" cy="-62" r="3.5" />}
  </g>
);
const Harbour = () => (
  <>
    <path d="M0 118H40C80 92 118 84 152 84C196 84 214 104 262 118H2400" />
    <path data-solid="" d="M148 90L156 40H176L184 90M152 40H180M158 40V28H174V40M156 28L166 19L176 28Z" />
    <circle data-glow="" cx="166" cy="34" r="4" />
    <path data-far="" d="M186 30L262 14M186 38L268 48" />
    <circle data-glow="" cx="430" cy="118" r="30" clipPath="inset(0 0 30px 0)" />
    <path data-far="" d="M384 104L372 98M394 82L385 73M430 76V63M466 82L475 73M476 104L488 98" />
    <circle data-glow="" cx="900" cy="44" r="24" />
    <path d="M716 56q9 -9 16 0q8 -9 16 0M762 40q7 -7 13 0q7 -7 13 0" />
    {boat(1090, 118, 1.15)}
    <path d="M668 118V98M668 104H740M740 118V98M704 118V98" />
    <circle data-glow="" cx="1500" cy="112" r="34" clipPath="inset(0 0 28px 0)" />
    {boat(1340, 118, 0.8)}
    {boat(1420, 116, 0.55)}
    {boat(1660, 122, 1.05)}
    <path data-glow="" d="M2150 22A28 28 0 1 0 2176 64A23 23 0 0 1 2150 22Z" />
    {[
      [1870, 30],
      [1960, 62],
      [2010, 22],
      [2070, 78],
      [2260, 40],
      [2330, 74],
    ].map(([x, y]) => (
      <circle key={x} data-star="" cx={x} cy={y} r="2" />
    ))}
    {boat(1910, 118, 0.9, true)}
    {boat(2300, 118, 0.7, true)}
    {[132, 146, 162].map((y, i) => (
      <path key={y} data-water="" d={water(y, 5 + i * 3, [60, 80, 120][i])} />
    ))}
  </>
);
const view = (n: number, words: ReactNode) => (
  <div className="harbour">
    <svg viewBox={`${n * 600} 0 600 176`} preserveAspectRatio="none" aria-hidden="true">
      <Harbour />
    </svg>
    <p>{words}</p>
  </div>
);
export default () => (
  <Tabs
    className="day"
    label="A day at the harbour"
    items={[
      { id: 'dawn', label: 'Dawn', panel: view(0, 'One lamp is on, and it is the baker’s.') },
      { id: 'noon', label: 'Noon', panel: view(1, 'The soup is ready when the bell says so.') },
      {
        id: 'dusk',
        label: 'Dusk',
        panel: view(2, 'The boats come home one by one. The dog knows each of them by its sound.'),
      },
      { id: 'night', label: 'Night', panel: view(3, 'Only the water works.') },
    ]}
  />
);
