import { useKnobs } from '@/lib/knobs';
import { MentionField, type Mention } from '~/components/mentions/mentions';
import { wait } from '@/lib/wait';

const ITEMS: Mention[] = [
  { id: 'mia', name: 'Mia Chen', note: 'Design', group: 'People' },
  { id: 'leo', name: 'Leo Park', note: 'Engineering', group: 'People' },
  { id: 'ada', name: 'Ada Osei', note: 'Print', group: 'People' },
  { id: 'scout', name: 'Scout', note: 'Looks things up', group: 'Agents', kind: 'agent', icon: 'search' },
  { id: 'brief', name: 'Logo brief', group: 'Files', icon: 'page' },
];
export default () => {
  const k = useKnobs();
  return (
    <MentionField
      items={ITEMS}
      onSend={async () => {
        await wait(700);
      }}
      {...k}
    />
  );
};
