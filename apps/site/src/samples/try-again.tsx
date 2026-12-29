import { useRef } from 'react';
import { TryAgain } from '~/components/try-again/try-again';
export default () => {
  const n = useRef(0);
  return (
    <div style={{ width: 'min(620px, 100%)' }}>
      <TryAgain
        onTry={async () => {
          await new Promise((r) => setTimeout(r, 1600));
          if (n.current++ % 2 === 0) throw new Error('Still nothing. Is it raining where you are?');
        }}
      />
    </div>
  );
};
