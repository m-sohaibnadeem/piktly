import { useRef, useState } from 'react';
import { EmailSignUp } from '../src/components/email-sign-up/email-sign-up';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export function JoinDemo() {
  const [mode, setMode] = useState<'ok' | 'fail' | 'known'>('ok');
  const now = useRef(mode);
  now.current = mode;
  const [start, setStart] = useState({ n: 0, email: '' });
  const again = (email: string) => {
    setMode('ok');
    setStart((s) => ({ n: s.n + 1, email }));
  };
  const pick = (m: 'fail' | 'known') => setMode(mode === m ? 'ok' : m);
  const join = async () => {
    await wait(1500);
    const m = now.current;
    if (m !== 'ok') {
      setMode('ok');
      throw new Error(
        m === 'known'
          ? 'You are already on the list.'
          : 'The connection was lost. Your address is still here.',
      );
    }
  };
  return (
    <main className="steps letters">
      <EmailSignUp
        title="One good letter a month"
        text="New work from the studio, and what went wrong on the way."
        key={start.n}
        defaultEmail={start.email}
        onJoin={join}
        onAgain={() => wait(900)}
        wait={12}
        note="No adverts. You can leave with one click."
      />
      <nav aria-label="Things to try">
        <button type="button" onClick={() => again('')}>
          Start again
        </button>
        <button type="button" onClick={() => again('mia@gmial.com')}>
          With a slip
        </button>
        <button type="button" aria-pressed={mode === 'fail'} onClick={() => pick('fail')}>
          {mode === 'fail' ? 'It will fail' : 'Make it fail'}
        </button>
        <button type="button" aria-pressed={mode === 'known'} onClick={() => pick('known')}>
          Already on the list
        </button>
      </nav>
      <small className="fine">A sample. Your address goes nowhere.</small>
    </main>
  );
}
