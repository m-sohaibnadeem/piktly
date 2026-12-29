import { useRef, useState } from 'react';
import { HoldToDelete } from '../src/components/hold-to-delete/hold-to-delete';

const FILES = [
  { id: 'a', name: 'Summer in Lisbon', note: '248 photos' },
  { id: 'b', name: 'Contract, second draft', note: 'Opened yesterday' },
  { id: 'c', name: 'Old logo ideas', note: '36 drawings' },
  { id: 'd', name: 'Voice notes from the train', note: '12 recordings' },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function HoldDemo() {
  const [n, setN] = useState(0);
  const [files, setFiles] = useState(FILES);
  const [round, setRound] = useState(0);
  const [fail, setFail] = useState(false);
  const [twice, setTwice] = useState(false);
  const [here, setHere] = useState(true);
  const failing = useRef(false);
  failing.current = fail;
  const reset = (i = n) => {
    setN(i);
    setFiles(FILES);
    setHere(true);
    setRound((r) => r + 1);
  };
  const remove = async () => {
    await wait(300);
    if (failing.current) {
      setFail(false);
      throw new Error('sample');
    }
  };
  return (
    <main className="steps">
      <nav className="jobs" aria-label="Samples">
        {['A list', 'A whole workspace', 'Only the bin'].map((x, i) => (
          <button key={x} type="button" aria-pressed={i === n} onClick={() => reset(i)}>
            {x}
          </button>
        ))}
      </nav>
      {n === 1 ? (
        here && (
          <HoldToDelete
            key={round}
            name="Studio Nord"
            warning="Deleting this workspace also deletes everything in it:"
            loses={['24 projects', '1,806 files and drawings', 'The work of 7 people']}
            twice={twice}
            onDelete={remove}
            onUndo={() => wait(150)}
            onGone={() => setHere(false)}
          />
        )
      ) : (
        <div className="files">
          {files.map((f) => (
            <HoldToDelete
              key={f.id + round + n}
              {...f}
              compact={n === 2}
              twice={twice}
              onDelete={remove}
              onUndo={() => {}}
              onGone={() => setFiles((x) => x.filter((y) => y.id !== f.id))}
            />
          ))}
          {!files.length && <p>All gone.</p>}
        </div>
      )}
      {n === 1 && !here && (
        <div className="files">
          <p>All gone.</p>
        </div>
      )}
      <nav aria-label="Things to try">
        <button type="button" onClick={() => reset()}>
          Start again
        </button>
        <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
        <button type="button" aria-pressed={twice} onClick={() => setTwice(!twice)}>
          Press twice instead
        </button>
      </nav>
      <small className="fine">A sample. Nothing is really deleted.</small>
    </main>
  );
}
