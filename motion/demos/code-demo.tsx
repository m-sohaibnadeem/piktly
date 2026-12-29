import { useState } from 'react';
import { OneTimeCode } from '../src/components/one-time-code/one-time-code';

const later = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export function CodeDemo() {
  const [n, setN] = useState(0);
  const [key, setKey] = useState(0);
  return (
    <main className="steps codes" key={key}>
      <OneTimeCode
        hint="It is in your mail"
        wait={12}
        onResend={() => later(700)}
        onComplete={async (code) => {
          await later(1500);
          if (code !== '482913') {
            setN((x) => x + 1);
            throw new Error(n ? 'That isn’t it either' : 'That code isn’t right');
          }
        }}
      />
      <OneTimeCode
        label="Code from your ticket"
        letters
        length={5}
        group={0}
        hint="It is on your ticket"
        words={{ done: 'Come in' }}
        onComplete={async () => {
          await later(900);
        }}
      />
      <small className="fine">
        Nothing is sent. The right code is 482 913, any other is wrong. You can also copy this and paste it:
        “Your code is 482 913, it works for 10 minutes.” On the ticket, anything goes.
      </small>
      <button type="button" className="again" onClick={() => setKey((k) => k + 1)}>
        Start again
      </button>
    </main>
  );
}
