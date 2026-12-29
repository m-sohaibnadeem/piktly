import { useState } from 'react';
import { Maze } from '~/components/maze/maze';
const OUT = ['Home', 'Prices', 'Contact'];
export default () => {
  const [out, set] = useState<string | null>(null);
  return (
    <div className="mid gap" style={{ width: '100%' }}>
      <div style={{ width: '100%' }}>
        <Maze
          key={out ?? ''}
          seed="ravel"
          exits={OUT.map((label) => ({ label, href: '#maze' }))}
          onOut={(e) => setTimeout(() => set(e.label), 900)}
        />
      </div>
      <span className="quiet">
        {out ? `You got out at “${out}”.` : 'Pull the point, or press a way out.'}
      </span>
    </div>
  );
};
