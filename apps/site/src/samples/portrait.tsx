import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { Portrait } from '~/components/portrait/portrait';
const WHO = ['Mara Lindt', 'Theo Okafor', 'June Park', 'Noor Haddad'];
export default () => {
  const k = useKnobs();
  const [who, set] = useState(1);
  return (
    <div className="faces">
      {WHO.map((n, i) => (
        <button key={n} type="button" aria-pressed={who === i} onClick={() => set(who === i ? -1 : i)}>
          <Portrait name={n} talking={who === i} size="100%" {...k} />
          <span>{n.split(' ')[0]}</span>
        </button>
      ))}
    </div>
  );
};
