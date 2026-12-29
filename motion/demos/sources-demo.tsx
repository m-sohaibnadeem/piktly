import { useEffect, useRef, useState } from 'react';
import { Cite, Sources, type Source } from '../src/components/sources/sources';

/* Made-up pages on example addresses, so that nothing here is said about a real one. */
const PAGES: Source[] = [
  {
    id: 'a',
    title: 'How sea otters sleep',
    url: 'https://coast.example/otters/sleep',
    site: 'Coast Journal',
    date: 'March 2024',
    quote:
      'Before a nap, an otter rolls over in the kelp until a strand lies across its belly. In open water, pairs were seen holding paws.',
  },
  {
    id: 'b',
    title: 'Fur, not fat: keeping warm in cold water',
    url: 'https://harbour.example/fur',
    site: 'Harbour Museum',
    quote:
      'Unlike seals, they have no thick layer of fat. The air held in their dense fur is what keeps them warm.',
  },
  {
    id: 'c',
    title: 'A day in the life of a hungry animal',
    url: 'https://fieldnotes.example/day',
    site: 'Field Notes',
    date: 'June 2023',
    quote: 'An adult eats about a quarter of its own weight every day.',
  },
  {
    id: 'd',
    title: 'Kelp forests and who looks after them',
    url: 'https://tide.example/kelp',
    site: 'Tide Institute',
    date: '2021',
    gone: true,
  },
  {
    id: 'e',
    title: 'Paws, pockets and favourite stones',
    url: 'https://coast.example/otters/stones',
    site: 'Coast Journal',
  },
];
export function SourcesDemo() {
  const [n, setN] = useState(PAGES.length);
  const [run, setRun] = useState(0);
  const [bad, setBad] = useState(false);
  const live = useRef(false);
  useEffect(() => {
    if (!run) return;
    live.current = true;
    setN(0);
    const t = PAGES.map((_, i) => setTimeout(() => setN(i + 1), 1100 + i * 750));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <main className="steps sourced">
      <p className="mine">Do otters really hold hands?</p>
      <Sources key={run} sources={PAGES.slice(0, n)} finding={n < PAGES.length}>
        <p>
          Yes, sometimes. Sea otters rest on their backs, and to keep from drifting apart they wrap themselves
          in kelp or <strong>hold paws with a partner</strong>.<Cite ids="a" /> It is seen most often between
          a mother and her pup.
        </p>
        <p>
          They can float for hours because their fur holds a layer of air.
          <Cite ids="b" /> That warmth costs a lot of energy, so they eat about a quarter of their weight
          every day,
          <Cite ids={['c', 'b']} /> mostly sea urchins, which keeps the kelp healthy.
          <Cite ids={bad ? 'x' : 'd'} />
        </p>
      </Sources>
      <nav aria-label="Things to try">
        <button type="button" onClick={() => setRun(run + 1)}>
          Find them again
        </button>
        <button type="button" aria-pressed={bad} onClick={() => setBad(!bad)}>
          {bad ? 'One is missing' : 'Lose a source'}
        </button>
      </nav>
      <small className="fine">A sample. The pages and their words are made up.</small>
    </main>
  );
}
