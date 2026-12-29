import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { TreeRings } from '~/components/tree-rings/tree-rings';
const YEARS = [3, 4, 2, 5, 7, 6, 3, 1, 2, 4, 6, 8, 5, 4];
export default () => {
  const k = useKnobs();
  const [i, set] = useState(YEARS.length - 1);
  return (
    <div className="mid gap" style={{ width: 'min(320px, 100%)' }}>
      <TreeRings
        label="Year"
        rings={YEARS.map((size, k) => ({ id: String(k), size, big: k === 4 || k === 11 }))}
        value={i}
        onChange={set}
        name={(k) => String(2012 + k)}
        {...k}
      />
      <span className="quiet">{2012 + i}</span>
    </div>
  );
};
