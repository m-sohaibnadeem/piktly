import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { People } from '~/components/people/people';
export default () => {
  const k = useKnobs();
  const [people, set] = useState([
    { id: 'a', name: 'Mara Lind', note: 'Design', here: true },
    { id: 'b', name: 'Aldo Ferri', note: 'Print' },
    { id: 'c', name: 'Zoe Park', note: 'Photos' },
    { id: 'd', name: 'Ben Okoro', note: 'Sound', here: true },
    { id: 'e', name: 'Ines Duarte', note: 'Text' },
  ]);
  return (
    <div className="mid">
      <People people={people} onRemove={(id) => set(people.filter((p) => p.id !== id))} {...k} />
    </div>
  );
};
