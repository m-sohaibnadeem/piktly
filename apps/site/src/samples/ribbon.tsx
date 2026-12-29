import { useRef } from 'react';
import { Ribbon } from '~/components/ribbon/ribbon';
const PARTS = [
  [
    'First, the water',
    'It has to be thicker than water. If a drop of ink sinks, it is too thin, and we wait. Nobody has found a way to make this quicker.',
  ],
  [
    'Then, the ink',
    'It falls from a brush, and it does not mix. The first colour that you let fall ends up at the edge, very thin.',
  ],
  [
    'One sheet, once',
    'The paper goes down as you would lay a blanket on somebody who sleeps. You count to three, and lift it.',
  ],
];
export default () => {
  const text = useRef<HTMLDivElement>(null);
  return (
    <div className="with-ribbon">
      <div ref={text}>
        {PARTS.map(([title, words], i) => (
          <section key={title}>
            <h4 id={`sheet-${i}`}>{title}</h4>
            <p>{words}</p>
          </section>
        ))}
      </div>
      <Ribbon of={text} minutes={3} stops={PARTS.map(([label], i) => ({ id: `sheet-${i}`, label }))} />
    </div>
  );
};
