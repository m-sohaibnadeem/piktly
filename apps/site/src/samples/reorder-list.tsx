import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { ReorderList } from '~/components/reorder-list/reorder-list';
export default () => {
  const k = useKnobs();
  const [items, set] = useState([
    { id: 'm', label: 'Call the band' },
    { id: 'r', label: 'Book the room' },
    { id: 'i', label: 'Send the invitations' },
    { id: 'g', label: 'Count the guests' },
  ]);
  return <ReorderList label="Things to do" numbered items={items} onReorder={set} {...k} />;
};
