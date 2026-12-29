import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MotionConfig, animate, motion, useAnimate, useMotionValue, useTransform } from 'motion/react';
import { GlobeIcon, MicrophoneIcon, NotebookIcon, PaperclipIcon } from '@piktly/react';
import {
  PromptBox,
  type Effort,
  type Listen,
  type Model,
  type Sent,
} from '../src/components/prompt-box/prompt-box';
import type { InkShape } from '../src/foundation/ink';
import { glide, settle } from '../src/foundation/springs';

const TOOLS = [
  {
    id: 'web',
    label: 'Search the web',
    short: 'Search',
    icon: <GlobeIcon size={18} weight={1.75} animate="hover" />,
  },
  {
    id: 'notes',
    label: 'Look in my notes',
    short: 'Notes',
    icon: <NotebookIcon size={18} weight={1.75} animate="hover" />,
  },
];
const MODELS: Model[] = [
  { id: 'swift', name: 'Swift', note: 'Quick answers, steady pace', fixed: true },
  { id: 'sage', name: 'Sage', note: 'Everyday work' },
  { id: 'atlas', name: 'Atlas', note: 'Long and difficult problems' },
];
const EFFORTS: Effort[] = [
  { id: 'low', name: 'Low', note: 'straight to the point' },
  { id: 'medium', name: 'Medium', note: 'a good balance' },
  { id: 'high', name: 'High', note: 'checks its work' },
  { id: 'max', name: 'Max', note: 'takes its time' },
];
/** A pretend voice: it says one sentence, a word at a time. No microphone is used. */
const SAID = ['Find me', 'a quiet place', 'for a long lunch', 'somewhere near', 'the river'];
const listen: Listen = (heard) => {
  const t0 = performance.now();
  let n = 0;
  const timer = setInterval(() => {
    if (++n <= SAID.length) heard(SAID.slice(0, n).join(' '));
  }, 780);
  return {
    stop: () => clearInterval(timer),
    level: () => {
      const t = (performance.now() - t0) / 1000;
      const talking = t > 0.3 && t < 4.1 && t % 0.78 > 0.1;
      return talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1)) : 0;
    },
  };
};
const IDLE = [
  'Ask anything',
  'Plan a slow Sunday',
  'Make this paragraph kinder',
  'What did I miss this week?',
];
const PLAIN =
  'Start with the morning light. Take the first tram up to Graça while the streets are still quiet, then walk down through Alfama and let yourself get lost for an hour.\n\nLunch is the main event: a small place with paper tablecloths and one dish on the board. Keep the afternoon loose, and be at the river by seven, when the whole city turns gold.';
const WEB =
  'I checked a few recent guides, and they agree on one thing: go early. The viewpoints are nearly empty before nine and packed by eleven.\n\nThe tram runs from early morning, but the queue at the first stop gets long. Get on two stops later and you will usually find a seat.';
const FILE = (n: string) =>
  `I went through ${n}. The structure is clear and the opening is strong, so I would keep both.\n\nTwo things to look at: the middle repeats the first point in different words, and the ending stops a little suddenly. One closing line would fix that.`;

const STATES: { name: string; shape: InkShape; label: string }[] = [
  { name: 'Thinking', shape: 'loop', label: 'Thinking' },
  { name: 'Searching', shape: 'search', label: 'Searching the web' },
  { name: 'Reading', shape: 'page', label: 'Reading 4 pages' },
  { name: 'Writing', shape: 'pencil', label: 'Writing' },
];

type Turn = {
  id: number;
  me: string;
  files: { name: string; url?: string }[];
  origin: DOMRect;
  answer: string;
  by: string;
  done: boolean;
};
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((ok, no) => {
    const t = setTimeout(ok, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      no(signal.reason);
    });
  });

function Mine({ turn }: { turn: Turn }) {
  const [ref, go] = useAnimate<HTMLDivElement>();
  const words = useRef<HTMLSpanElement>(null);
  const [flying, setFlying] = useState(true);
  /* The words leave the box from exactly where they were typed. */
  useLayoutEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !turn.me) {
      setFlying(false);
      return;
    }
    scrollTo(0, document.documentElement.scrollHeight); // measure where it will rest
    const w = words.current!.getBoundingClientRect();
    const dx = turn.origin.left - w.left;
    const dy = turn.origin.top - w.top;
    go(
      ref.current,
      { x: [dx, 0], y: [dy, 0] },
      { x: { ...settle, stiffness: 210, damping: 27 }, y: { ...settle, stiffness: 170, damping: 25 } },
    ).then(() => setFlying(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mine" data-flying={flying || undefined}>
      {turn.files.length > 0 && (
        <div className="sent">
          {turn.files.map((f, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, scale: 0.7, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ ...glide, delay: 0.05 * i }}
            >
              {f.url ? <img src={f.url} alt={f.name} /> : f.name}
            </motion.span>
          ))}
        </div>
      )}
      {turn.me && (
        <div ref={ref} className="bubble">
          <motion.i
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...settle, delay: 0.06 }}
          />
          <span ref={words}>{turn.me}</span>
        </div>
      )}
    </div>
  );
}

export function PromptDemo() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [activity, setActivity] = useState<{ shape: InkShape; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [states, setStates] = useState(false);
  const run = useRef<AbortController | null>(null);
  const dock = useRef<HTMLDivElement>(null);
  const started = turns.length > 0;
  /* The box floats above the middle. */
  const up = useMotionValue(1);
  const tall = useMotionValue(60);
  const y = useTransform(() => {
    const h = tall.get();
    const room = (x: number) =>
      Math.max(0, Math.min(innerHeight * 0.24, innerHeight - x - 68 - (innerWidth < 380 ? 116 : 76)));
    return (
      -up.get() *
      Math.min(room(h), room(60) + (room(400) - room(60)) * Math.min(1, Math.max(0, (h - 60) / 340)))
    );
  });
  useEffect(() => {
    if (!started) return;
    const a = animate(
      up,
      0,
      matchMedia('(prefers-reduced-motion: reduce)').matches
        ? { duration: 0 }
        : { ...settle, stiffness: 180, damping: 26 },
    );
    return () => a.stop();
  }, [started, up]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => tall.set(e.contentRect.height));
    ro.observe(dock.current!.querySelector('.pkm-prompt')!);
    return () => ro.disconnect();
  }, [tall]);

  const send = useCallback(
    async (m: Sent) => {
      setError(null);
      const c = new AbortController();
      run.current = c;
      const id = Date.now();
      const files = m.files.map((f) => ({
        name: f.name,
        url: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined,
      }));
      const hard = m.effort ? EFFORTS.findIndex((e) => e.id === m.effort) : -1;
      const by = MODELS.find((x) => x.id === m.model)!.name + (hard < 0 ? '' : ` · ${EFFORTS[hard].name}`);
      setTurns((t) => [...t, { id, me: m.text, files, origin: m.origin, by, answer: '', done: false }]);
      const say = async (shape: InkShape, label: string, ms: number) => {
        setActivity({ shape, label });
        await wait(ms, c.signal);
      };
      try {
        if (offline) {
          await say('loop', 'Connecting', 1500);
          setTurns((t) => t.filter((x) => x.id !== id));
          setActivity(null);
          setError('You are offline. Your message is safe.');
          setOffline(false);
          return;
        }
        await say('loop', 'Thinking', [900, 1500, 2300, 2800, 3000][hard + 1]);
        if (hard > 1) await say('loop', 'Looking at it from another side', 2400);
        if (hard > 2) await say('loop', 'Checking every step', 2600);
        if (m.tools.includes('notes')) await say('search', 'Looking in your notes', 2300);
        if (m.tools.includes('web')) {
          await say('search', 'Searching the web', 2600);
          await say('page', 'Reading 4 pages', 2300);
        }
        if (files.length)
          await say(
            'page',
            files.length > 1 ? `Reading ${files.length} files` : `Reading ${files[0].name}`,
            2500,
          );
        setActivity({ shape: 'pencil', label: 'Writing' });
        await wait(700, c.signal);
        const words = (
          files.length
            ? FILE(files.length > 1 ? 'your files' : files[0].name)
            : m.tools.includes('web')
              ? WEB
              : PLAIN
        ).split(/(?<=\s)/);
        for (let i = 1; i <= words.length; i++) {
          setTurns((t) => t.map((x) => (x.id === id ? { ...x, answer: words.slice(0, i).join('') } : x)));
          await wait(/[.:]\s*$/.test(words[i - 1]) ? 190 : 34 + (i % 5) * 9, c.signal);
        }
      } catch {
        /* stopped */
      }
      setActivity(null);
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, done: true } : x)));
    },
    [offline],
  );

  /* Follow the answer, unless the reader scrolled away. */
  const follow = useRef(true);
  useEffect(() => {
    const f = () => {
      follow.current = innerHeight + scrollY > document.documentElement.scrollHeight - 80;
    };
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, []);
  const count = turns.length;
  useLayoutEffect(() => {
    if (count) {
      follow.current = true;
      scrollTo(0, document.documentElement.scrollHeight);
    }
  }, [count]);
  useEffect(() => {
    if (follow.current && started) scrollTo({ top: document.documentElement.scrollHeight });
  });

  const drop = async () => {
    const c = document.createElement('canvas');
    c.width = c.height = 320;
    const g = c.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#f7b267');
    sky.addColorStop(0.55, '#f4845f');
    sky.addColorStop(1, '#7a3b5d');
    g.fillStyle = sky;
    g.fillRect(0, 0, 320, 320);
    g.fillStyle = '#ffe8c2';
    g.beginPath();
    g.arc(206, 138, 36, 0, 7);
    g.fill();
    for (const [col, y, a] of [
      ['#a34a5e', 190, 26],
      ['#6b2f52', 226, 20],
      ['#34203c', 266, 14],
    ] as const) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 320);
      for (let x = 0; x <= 320; x += 4) g.lineTo(x, y + Math.sin(x / 38 + y) * a);
      g.lineTo(320, 320);
      g.fill();
    }
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'evening.png', { type: 'image/png' }));
    dt.items.add(new File([new Uint8Array(184_000)], 'lisbon-notes.pdf', { type: 'application/pdf' }));
    const input = dock.current!.querySelector<HTMLInputElement>('input[type=file]')!;
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const type = (v: string) => {
    const el = dock.current!.querySelector('textarea')!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const play = async () => {
    setPlaying(true);
    const s = new AbortController().signal;
    const q = (x: string) => dock.current!.querySelector<HTMLElement>(x)!;
    await wait(250, s);
    q('.pkm-plus').click();
    await wait(850, s);
    q('.pkm-tray button:nth-of-type(2)').click();
    await wait(750, s);
    q('.pkm-model').click();
    await wait(800, s);
    const r = q('.pkm-effort input') as HTMLInputElement;
    for (const v of ['2', '3']) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(r, v);
      r.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(750, s);
    }
    await wait(300, s);
    q('.pkm-model').click();
    await wait(350, s);
    const line = 'Plan a slow Sunday in Lisbon';
    for (let i = 1; i <= line.length; i++) {
      type(line.slice(0, i));
      await wait(38 + (i % 4) * 14, s);
    }
    await wait(600, s);
    q('.pkm-send').click();
    setPlaying(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main data-started={started || undefined}>
        <section aria-label="Conversation">
          {turns.map((t) => (
            <article key={t.id}>
              <Mine turn={t} />
              {t.answer && (
                <div className="answer">
                  {t.answer.split('\n\n').map((p, i) => (
                    <p key={i}>
                      {p.split(/(?<=\s)/).map((w, j) => (
                        <span key={j}>{w}</span>
                      ))}
                    </p>
                  ))}
                  {t.done && <small>{t.by}</small>}
                </div>
              )}
            </article>
          ))}
        </section>
        <motion.div className="dock" ref={dock} style={{ y }}>
          <motion.h1
            initial={false}
            animate={{ opacity: started ? 0 : 1, y: started ? -30 : 0 }}
            transition={{ duration: 0.12 }}
            aria-hidden={started}
          >
            What’s on your mind?
          </motion.h1>
          <PromptBox
            tools={TOOLS}
            models={MODELS}
            defaultModel="sage"
            efforts={EFFORTS}
            defaultEffort="medium"
            voice={{ icon: <MicrophoneIcon size={18} weight={1.75} />, listen }}
            attachIcon={<PaperclipIcon size={18} weight={1.75} animate="hover" />}
            placeholder={activity ? 'Add something while you wait' : started ? 'Ask a follow-up' : IDLE}
            activity={activity}
            error={error}
            onSend={send}
            onStop={() => {
              run.current?.abort();
              setActivity(null);
            }}
            onDismiss={() => setError(null)}
          />
          <nav aria-label="Things to try">
            {states ? (
              <>
                {STATES.map((x) => (
                  <button
                    key={x.name}
                    type="button"
                    aria-pressed={activity?.label === x.label}
                    onClick={() => {
                      setError(null);
                      setActivity({ shape: x.shape, label: x.label });
                    }}
                  >
                    {x.name}
                  </button>
                ))}
                <button type="button" onClick={() => setActivity(null)} disabled={!activity}>
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivity(null);
                    setError('Something went wrong. Try again.');
                  }}
                >
                  Error
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStates(false);
                    setActivity(null);
                    setError(null);
                  }}
                >
                  Back
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={play} disabled={playing || !!activity}>
                  Play it for me
                </button>
                <button type="button" onClick={() => setStates(true)} disabled={playing || !!activity}>
                  States
                </button>
                <button type="button" onClick={drop}>
                  Add files
                </button>
                <button
                  type="button"
                  onClick={() =>
                    type(
                      'I have one free Sunday in Lisbon and I want it to feel slow.\n\nNo museums, no lists of ten things. Good coffee, a long lunch, and somewhere to sit when the sun goes down.',
                    )
                  }
                  disabled={playing}
                >
                  Long text
                </button>
                <button type="button" aria-pressed={offline} onClick={() => setOffline(!offline)}>
                  <i className="dot" data-on={!offline || undefined} />
                  {offline ? 'Offline' : 'Online'}
                </button>
              </>
            )}
          </nav>
        </motion.div>
        <small className="note" hidden={started}>
          Sample models, answers and voice. Nothing is connected, your microphone stays off, and your files
          stay in this tab.
        </small>
      </main>
    </MotionConfig>
  );
}
