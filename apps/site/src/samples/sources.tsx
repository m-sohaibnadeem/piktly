import { useKnobs } from '@/lib/knobs';
import { Cite, Sources } from '~/components/sources/sources';
export default () => {
  const k = useKnobs();
  return (
    <Sources
      sources={[
        {
          id: 'sleep',
          title: 'How sea otters sleep',
          url: 'https://example.com/sleep',
          quote: 'Pairs were seen holding paws.',
        },
        {
          id: 'fur',
          title: 'Fur, not fat',
          url: 'https://example.com/fur',
          quote: 'The air in their dense fur keeps them warm.',
        },
        {
          id: 'stone',
          title: 'The otter’s stone',
          url: 'https://example.com/stone',
          quote: 'Many keep the same stone for years.',
        },
      ]}
      {...k}
    >
      <p className="say">
        Sea otters sometimes hold paws while they sleep, so that they don’t drift apart.
        <Cite ids="sleep" /> Their fur keeps them warm, because they have no fat.
        <Cite ids="fur" /> And many of them carry one favourite stone.
        <Cite ids="stone" />
      </p>
    </Sources>
  );
};
