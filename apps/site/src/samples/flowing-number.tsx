import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { FlowingNumber } from '~/components/flowing-number/flowing-number';
export default () => {
  const k = useKnobs();
  const [n, set] = useState(1284.5);
  return (
    <div className="gap mid">
      <FlowingNumber value={n} sign="$" decimals={2} size={56} {...k} />
      <div className="row">
        <button type="button" className="pkm-pill" onClick={() => set((x) => Math.max(0, x - 260.25))}>
          Spend
        </button>
        <button type="button" className="pkm-pill" onClick={() => set((x) => x + 418.75)}>
          Earn
        </button>
      </div>
    </div>
  );
};
