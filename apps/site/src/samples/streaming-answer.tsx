import { useEffect, useState } from 'react';
import { StreamingAnswer } from '~/components/streaming-answer/streaming-answer';
const TEXT =
  'Take the **11:39 train**. It is direct, and you arrive in time for a late lunch.\n\n- **Saturday:** gardens in the afternoon, then dinner at 20:00\n- **Sunday:** two bookshops and one small museum\n\nThe rooms above a bakery are the quieter of the two places to stay.';
export default () => {
  const [n, set] = useState(0);
  const [round, again] = useState(0);
  const done = n >= TEXT.length;
  useEffect(() => {
    set(0);
    const t = setInterval(() => set((x) => Math.min(TEXT.length, x + 3 + Math.floor(Math.random() * 8))), 60);
    return () => clearInterval(t);
  }, [round]);
  return (
    <div className="tall">
      <StreamingAnswer key={round} text={TEXT.slice(0, n)} status={done ? 'done' : 'streaming'} />
      {done && (
        <button
          type="button"
          className="pkm-pill again"
          data-small
          data-quiet
          onClick={() => again((x) => x + 1)}
        >
          Write it again
        </button>
      )}
    </div>
  );
};
