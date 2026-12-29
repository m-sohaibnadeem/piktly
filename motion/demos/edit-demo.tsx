import { useRef, useState } from 'react';
import { SuggestedEdit, type EditRequest } from '../src/components/suggested-edit/suggested-edit';

const LETTER =
  'Hi Mia,\n\nI just wanted to let you know that the new desings are basically finished. We have to talk about the prices at some point in time, becuase they are not clear to me at all. Send me a time that works.\n\nSam';
type Rule = [RegExp, string];
const RULES: Record<string, Rule[]> = {
  'Make it shorter': [
    [/\bI just wanted to let you know that the\b/g, 'The'],
    [/\bbasically /g, ''],
    [/\bjust /g, ''],
    [/\bWe have to\b/g, 'Let’s'],
    [/ at some point in time\b,?/g, ''],
    [/\bthey are not clear to me at all\b/g, 'they are unclear'],
    [/\bvery |\breally /g, ''],
    [/\bin order to\b/g, 'to'],
  ],
  'Make it friendlier': [
    [/^Hi (\w+),/g, 'Hello $1,'],
    [/\bI just wanted to let you know that\b/g, 'Good news:'],
    [/\bbasically finished\b/g, 'finished, and I love them'],
    [/\bWe have to talk\b/g, 'Could we talk'],
    [/\bbecuase|\bbecause/g, 'since'],
    [/\bthey are not clear to me at all\./g, 'I would like to understand them better?'],
    [/\bSend me a time that works\./g, 'Any time that suits you is fine.'],
    [/\n(Sam)$/g, '\nWarmly, $1'],
  ],
  'Fix spelling and grammar': [
    [/\bdesings\b/g, 'designs'],
    [/\bbecuase\b/g, 'because'],
    [/\bteh\b/g, 'the'],
    [/\brecieve/g, 'receive'],
    [/\bdont\b/g, 'don’t'],
    [/\bi\b/g, 'I'],
    [/\bat some point in time\b/g, 'at some point'],
  ],
};
const wait = (ms: number, s: AbortSignal) =>
  new Promise<void>((r) => {
    const t = setTimeout(r, ms);
    s.addEventListener('abort', () => {
      clearTimeout(t);
      r();
    });
  });
export function EditDemo() {
  const [n, setN] = useState(0);
  const [fail, setFail] = useState(false);
  const bad = useRef(fail);
  bad.current = fail;
  async function* suggest({ ask, text, signal }: EditRequest) {
    await wait(1100, signal);
    if (bad.current) {
      setFail(false);
      throw new Error('The connection was lost.');
    }
    const rules = RULES[ask];
    if (!rules) throw new Error('This sample only knows the three buttons.');
    let next = text;
    for (const [from, to] of rules) next = next.replace(from, to);
    for (const w of next.match(/\s*\S+/g) ?? []) {
      if (signal.aborted) return;
      yield w;
      await wait(38, signal);
    }
  }
  return (
    <main className="steps edits">
      <SuggestedEdit key={n} defaultValue={LETTER} suggest={suggest} label="Your message" />
      <nav aria-label="Things to try">
        <button type="button" onClick={() => setN(n + 1)}>
          Start again
        </button>
        <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">
        A sample with a few fixed rules, not a real AI. Select some words to change only those.
      </small>
    </main>
  );
}
