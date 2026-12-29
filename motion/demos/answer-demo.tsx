import { useCallback, useEffect, useRef, useState } from 'react';
import { StreamingAnswer, type Source } from '../src/components/streaming-answer/streaming-answer';
import { Ink } from '../src/foundation/ink';
import { useFollow } from '../src/foundation/follow';

const SOURCES: Source[] = [
  {
    id: '1',
    title: 'useDeferredValue',
    url: 'https://react.dev/reference/react/useDeferredValue',
    note: 'A React Hook that lets you defer updating a part of the UI.',
  },
  {
    id: '2',
    title: 'AbortController',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
    note: 'Lets you abort one or more web requests as and when desired.',
  },
  {
    id: '3',
    title: 'Interaction to Next Paint (INP)',
    url: 'https://web.dev/articles/inp',
    note: 'Measures how quickly a page responds to the people using it.',
  },
];
const ONE = `Every letter you type makes the page draw **all 4,000 rows again** before the letter itself can appear. The typing is not slow. It is *waiting in line* behind the list.

## Let the typing go first

React can treat the list as less urgent than the box you type in. The letters show up at once, and the list follows a moment later [1]:

\`\`\`tsx
function Search({ items }: Props) {
  const [text, setText] = useState('');
  const query = useDeferredValue(text); // the list may lag, the box may not

  const found = useMemo(
    () => items.filter((item) => item.name.includes(query)),
    [items, query],
  );

  return <Results items={found} />;
}
\`\`\`

If the results come from a server, there is a second trap: an old, slow reply can arrive *after* a newer one and replace it. Cancel the old request when a new one starts [2].

## How to know it worked

Measure how long the page takes to answer a key press, on a real phone and not only on your own computer [3].

| Time to answer | How it feels |
|:--|:--|
| Up to 200 ms | Good |
| 200 to 500 ms | Needs work |
| Over 500 ms | Poor |

In what order I would do it:

1. Put \`useDeferredValue\` in, because it is **one line**
2. Cancel old requests
3. Draw only the rows that are on the screen, if it is still slow`;
const TWO = `**Short version:** the list is redrawn on every key press, and it blocks the letters.

- Wrap the search text in \`useDeferredValue\`, so typing always goes first [1]
- Cancel the previous request when a new one starts [2]
- Aim for an answer within 200 ms on a real phone [3]

Start with the first one. It is a single line, and it is usually enough.`;
const wait = (ms: number, s: AbortSignal) =>
  new Promise<void>((ok, no) => {
    if (s.aborted) return no(s.reason);
    const t = setTimeout(ok, ms);
    s.addEventListener('abort', () => {
      clearTimeout(t);
      no(s.reason);
    });
  });

export function AnswerDemo() {
  const [versions, setVersions] = useState([ONE]);
  const [at, setAt] = useState(0);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'streaming' | 'done' | 'stopped' | 'failed'>('streaming');
  const [rating, setRating] = useState<'good' | 'bad' | null>(null);
  const [slow, setSlow] = useState(false);
  const [found, setFound] = useState(0);
  const run = useRef<AbortController | null>(null);
  const pace = useRef(slow);
  pace.current = slow;
  const cut = useRef(false);
  const [settled, setSettled] = useState(false);
  const { away, resume } = useFollow(!settled);
  const send = useCallback(async (whole: string, from = 0) => {
    run.current?.abort();
    const c = new AbortController();
    run.current = c;
    const s = c.signal;
    cut.current = false;
    setSettled(false);
    setStatus('streaming');
    setText(whole.slice(0, from));
    if (!from) setFound(0);
    try {
      await wait(from ? 500 : 1300, s);
      let i = from;
      setFound(SOURCES.length);
      while (i < whole.length) {
        // pieces of a few letters, in gusts, as they really come
        const gust = 4 + Math.floor(Math.random() * 14);
        for (let g = 0; g < gust && i < whole.length; g++) {
          i += 2 + Math.floor(Math.random() * 6);
          setText(whole.slice(0, i));
          await wait(pace.current ? 60 : 14, s);
          if (cut.current) {
            setStatus('failed');
            return;
          }
        }
        await wait(pace.current ? 500 + Math.random() * 900 : 40 + Math.random() * 160, s);
      }
      setStatus('done');
    } catch {
      /* stopped, or another one began */
    }
  }, []);
  const again = () => {
    resume();
    setRating(null);
    const next = versions.length % 2 ? TWO : ONE;
    setVersions((v) => [...v, next]);
    setAt(versions.length);
    send(next);
  };
  useEffect(() => {
    const t = setTimeout(() => send(ONE), 200);
    return () => {
      clearTimeout(t);
      run.current?.abort();
    };
  }, [send]);
  const live = status === 'streaming';
  return (
    <main className="reading">
      <div className="mine">
        <div className="bubble">
          <i />
          <span>Why is my page so slow when someone types in the search box?</span>
        </div>
      </div>
      <StreamingAnswer
        text={text}
        status={status}
        sources={SOURCES.slice(0, found)}
        error="The connection was lost."
        rating={rating}
        onRate={setRating}
        onAgain={again}
        onWritten={() => setSettled(true)}
        onContinue={() => {
          resume();
          send(versions[at], text.length);
        }}
        version={{
          at: at + 1,
          of: versions.length,
          onGo: (n) => {
            setAt(n - 1);
            setText(versions[n - 1]);
            setStatus('done');
            setRating(null);
          },
        }}
      />
      <div className="bar">
        <button type="button" className="newest" data-on={away || undefined} inert={!away} onClick={resume}>
          <Ink shape={away ? 'down' : null} size={16} weight={1.5} />
          Follow along
        </button>
        <nav aria-label="Things to try">
          {live ? (
            <button
              type="button"
              onClick={() => {
                run.current?.abort();
                setStatus('stopped');
              }}
            >
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setVersions([ONE]);
                setAt(0);
                setRating(null);
                scrollTo({ top: 0 });
                resume();
                send(ONE);
              }}
            >
              Start again
            </button>
          )}
          <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>
            Slow connection
          </button>
          <button
            type="button"
            disabled={!live}
            onClick={() => {
              cut.current = true;
            }}
          >
            Lose connection
          </button>
        </nav>
        <small className="fine">A sample answer. No model is asked.</small>
      </div>
    </main>
  );
}
