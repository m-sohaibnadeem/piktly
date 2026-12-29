import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { Signature } from '~/components/signature/signature';
export default () => {
  const k = useKnobs();
  const [name, set] = useState('Mara Lindt');
  const [ok, sign] = useState(true);
  return (
    <div className="slim gap">
      <input
        className="line"
        aria-label="Your name"
        value={name}
        maxLength={24}
        onChange={(e) => set(e.target.value)}
      />
      <Signature name={name} signed={ok && !!name.trim()} height={110} {...k} />
      <button type="button" className="pkm-pill" onClick={() => sign(!ok)}>
        {ok ? 'Take it back' : 'Sign'}
      </button>
    </div>
  );
};
