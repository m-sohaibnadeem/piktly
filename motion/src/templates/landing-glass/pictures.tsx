import { Portrait } from '../../components/portrait/portrait';

/* Four pictures for four tiles. They read how much room their tile has, and grow with it. */

/** A leaf that comes when there is room for it. `at` is where on the stem, and `way` which way it points. */
const Leaf = ({
  x,
  y,
  way,
  after,
  long = 1,
}: {
  x: number;
  y: number;
  way: number;
  after: number;
  long?: number;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${way}) scale(${long})`}>
    <path
      className="pkm-fern-leaf"
      style={{ '--after': after } as React.CSSProperties}
      d="M0 0C14-20 42-24 64 0C42 24 14 20 0 0M0 0H46"
    />
  </g>
);

export const Plant = () => (
  <svg className="pkm-fern" viewBox="0 0 320 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path
      className="pkm-fern-stem"
      pathLength={1}
      d="M160 232C158 190 176 160 164 118C156 88 168 60 160 24"
    />
    <Leaf x={163} y={196} way={-24} after={0.02} long={0.9} />
    <Leaf x={168} y={172} way={-158} after={0.14} />
    <Leaf x={170} y={146} way={-30} after={0.3} long={1.1} />
    <Leaf x={164} y={118} way={-150} after={0.44} long={1.12} />
    <Leaf x={161} y={90} way={-38} after={0.58} />
    <Leaf x={164} y={62} way={-140} after={0.7} long={0.86} />
    <Leaf x={160} y={30} way={-84} after={0.82} long={0.7} />
    <path
      className="pkm-fern-pot"
      d="M118 232H202L194 296C193 300 190 302 186 302H134C130 302 127 300 126 296Z"
    />
    <path d="M112 232H208" />
  </svg>
);

export const Sun = () => (
  <svg className="pkm-fern" viewBox="0 0 320 180" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path className="pkm-fern-far" d="M30 160A130 130 0 0 1 290 160" />
    <g className="pkm-fern-sun">
      <circle cx="30" cy="160" r="11" />
    </g>
    <path className="pkm-fern-shade" d="M146 160H174L176 124H144Z" />
    <path className="pkm-fern-pot" d="M142 132H178L174 160H146Z" />
    <path d="M160 132C160 118 156 108 160 96M160 116C170 112 176 104 178 96C168 96 162 104 160 116M160 122C150 120 143 113 141 104C151 105 158 112 160 122" />
    <path d="M6 160H314" />
  </svg>
);

export const Water = () => (
  <svg className="pkm-fern" viewBox="0 0 320 180" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <clipPath id="pkm-fern-tank">
      <path d="M92 24H228L220 164C219.500 170 216 174 210 174H110C104 174 100.500 170 100 164Z" />
    </clipPath>
    <g clipPath="url(#pkm-fern-tank)">
      <path
        className="pkm-fern-water"
        d="M40 30C60 22 80 22 100 30S140 38 160 30S200 22 220 30S260 38 280 30V200H40Z"
      />
    </g>
    <path d="M92 24L100 164C100.500 170 104 174 110 174H210C216 174 219.500 170 220 164L228 24M206 60H222M204 92H220M202 124H218" />
  </svg>
);

export const People = () => (
  <div className="pkm-fern-people">
    <Portrait name="Noor" look={{ hair: 'long', wear: 'roll', cloth: 'ink' }} size={132} />
    <Portrait name="Aldo" look={{ hair: 'short', beard: true, wear: 'collar', cloth: 'lines' }} size={132} />
    <Portrait name="Ines" look={{ hair: 'bun', glasses: true, cloth: 'lines' }} size={132} />
  </div>
);
