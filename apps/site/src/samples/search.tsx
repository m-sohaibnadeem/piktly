import { useKnobs } from '@/lib/knobs';
import { Search } from '~/components/search/search';
const PAGES = [
  ['Getting started', 'Install the package and add your first icon.'],
  ['Sizes', 'Which size to use next to which text.'],
  ['Colours', 'Icons follow the colour of the words around them.'],
  ['Movement', 'When an icon moves, and how to keep it still.'],
  ['Names', 'How an icon is called, and what else it answers to.'],
].map(([title, text], i) => ({ id: String(i), title, text, kind: 'Guide' }));
export default () => {
  const k = useKnobs();
  return (
    <div className="slim" style={{ minHeight: 64 }}>
      <Search items={PAGES} onSelect={() => {}} suggest={['icons', 'colours']} {...k} />
    </div>
  );
};
