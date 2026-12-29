import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { Checklist, type ChecklistItem } from '~/components/checklist/checklist';
export default () => {
  const k = useKnobs();
  const [items, set] = useState<ChecklistItem[]>([
    { id: 'a', label: 'Water the plants' },
    { id: 'b', label: 'Turn on the lights', done: true },
    { id: 'c', label: 'Put out the chairs' },
    { id: 'd', label: 'Unlock the door' },
  ]);
  return (
    <div className="pkm-base pkm-plane todo-paper">
      <Checklist
        title="Before we open"
        sink
        items={items}
        onChange={(_id, _done, next) => set(next)}
        all={(done) => set(items.map((i) => ({ ...i, done })))}
        {...k}
      />
    </div>
  );
};
