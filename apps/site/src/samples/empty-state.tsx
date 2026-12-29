import { useState } from 'react';
import { EmptyState } from '~/components/empty-state/empty-state';
const row = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 56,
  borderBottom: '1px solid light-dark(rgb(24 34 28 / .16), rgb(255 255 255 / .15))',
};
export default () => {
  const [list, set] = useState<string[]>([]);
  return (
    <div style={{ width: 'min(440px, 100%)' }}>
      <EmptyState
        empty={!list.length}
        title="Nothing in here but the cat"
        text="Letters that you keep will be here, and it will have to find another box."
        action={
          <button
            type="button"
            className="pkm-pill"
            data-strong
            onClick={() =>
              set(['Aunt Vera, on the pears', 'The bank, once more', 'Tomas, with a photograph'])
            }
          >
            Keep three letters
          </button>
        }
      >
        {list.map((one) => (
          <div key={one} style={row}>
            {one}
            <button
              type="button"
              className="pkm-pill"
              data-small
              onClick={() => set(list.filter((x) => x !== one))}
            >
              Let go
            </button>
          </div>
        ))}
      </EmptyState>
    </div>
  );
};
