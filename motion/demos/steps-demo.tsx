import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AgentSteps } from '../src/components/agent-steps/agent-steps';
import { useSteps, type Part, type ToolLook } from '../src/components/agent-steps/map-steps';
import { StepCount, StepEdit, StepFinds } from '../src/components/agent-steps/parts';
import { StreamingAnswer } from '../src/components/streaming-answer/streaming-answer';
import { settle } from '../src/foundation/springs';

/* The agent only sends parts, exactly as the AI SDK does. Nobody writes the steps. */
type Desk = {
  wait: (ms: number) => Promise<void>;
  think: (text: string) => Promise<void>;
  say: (text: string) => Promise<void>;
  call: (
    name: string,
    input: any,
    ms: number,
    end?: { output?: any; error?: string; during?: any[]; ask?: string },
  ) => Promise<boolean>;
  answer: (text: string) => Promise<void>;
};
type Job = {
  name: string;
  ask: string;
  title: string;
  result: string;
  tools?: Record<string, ToolLook>;
  go: (d: Desk, fail: () => boolean, from?: string) => Promise<void>;
};

const LINES: Record<string, number> = { 'cart.ts': 212, 'price.ts': 88, 'checkout.tsx': 304 };
const EDIT = [
  { old: 'for (const item of cart) await getPrice(item)', now: 'const prices = await getPrices(cart)' },
  { old: 'return slowTotal(cart)', now: 'return total(cart, prices)' },
];
type Tests = { n: number; of: number; why?: string };
type Out = Partial<Tests & { lines: number; added: number; removed: number }> | undefined;
const checkout: Job = {
  name: 'Fix a page',
  ask: 'Checkout is slow. Find out why and fix it.',
  title: 'Fixing the slow checkout',
  result: 'Fixed the slow checkout',
  /* Optional: say it in your own words, and show your own things. */
  tools: {
    search_code: {
      doing: 'Looking for the slow part',
      done: (_, o: string[]) => `Found it in ${o.length} files`,
      show: (c) => (
        <StepFinds
          items={((c.output ?? []) as string[]).map((f) => ({ name: f, note: `${LINES[f]} lines` }))}
        />
      ),
    },
    read_file: {
      many: (calls) => [
        'Reading the code',
        `Read ${calls.reduce((a, c) => a + ((c.output as Out)?.lines ?? 0), 0)} lines`,
      ],
    },
    edit_file: {
      doing: 'Rewriting the price check',
      done: 'Rewrote the price check',
      show: ({ output }) => {
        const o = output as Out;
        return (
          <StepEdit
            file="price.ts"
            added={o?.added ?? 0}
            removed={o?.removed ?? 6}
            lines={EDIT.slice(0, (o?.n ?? 1) > 2 ? 2 : 1).map((l, i) => ({
              old: l.old,
              now: (o?.n ?? 1) > 1 + i * 2 ? l.now : undefined,
            }))}
          />
        );
      },
    },
    run_tests: {
      doing: 'Running the tests',
      done: (_, o: Tests) => `All ${o.of} tests pass`,
      failed: (o: Tests) => (o.why ? 'One test failed' : undefined),
      show: ({ output, preliminary }) => {
        const o = output as Out;
        return (
          <>
            <StepCount
              value={o?.n ?? 0}
              of={o?.of ?? 48}
              what="tests"
              tone={o?.why ? 'failed' : o && !preliminary ? 'done' : 'going'}
            />
            {o?.why && <p className="why">{o.why}</p>}
          </>
        );
      },
    },
    open_pull_request: {
      doing: 'Sharing it',
      done: 'Shared with your team',
      ask: {
        question: 'Share it with your team?',
        why: 'This opens a pull request, so everyone on the project can see the change.',
        yes: 'Share it',
        no: 'Keep it here',
      },
    },
  },
  async go(d, fail, from) {
    if (!from) {
      await d.think(
        '**Making a plan** The page waits a long time before it shows a total. I will look at how the prices are fetched, change that, and then run the tests.',
      );
      const files = Object.keys(LINES);
      await d.call('search_code', { query: 'getPrice' }, 1100, {
        during: [files.slice(0, 1), files.slice(0, 2)],
        output: files,
      });
      await Promise.all(
        files.map((f, i) =>
          d.call('read_file', { path: 'src/' + f }, [2300, 1000, 3100][i], { output: { lines: LINES[f] } }),
        ),
      );
      await d.call('edit_file', { path: 'src/price.ts' }, 900, {
        during: [
          { n: 1, added: 0, removed: 14 },
          { n: 2, added: 6, removed: 23 },
          { n: 3, added: 9, removed: 31 },
          { n: 4, added: 18, removed: 42 },
        ],
        output: { n: 4, added: 18, removed: 42 },
      });
    }
    const bad = fail();
    const until = bad ? 31 : 48;
    const during = [];
    for (let n = 0; n < until; n = Math.min(until, n + 1 + (n % 3))) during.push({ n, of: 48 });
    if (
      !(await d.call('run_tests', { all: true }, 130, {
        during,
        output: {
          n: until,
          of: 48,
          why: bad ? '“Empty cart costs nothing” expected 0 and got nothing at all.' : undefined,
        },
      })) ||
      bad
    )
      return;
    const shared = await d.call('open_pull_request', { title: 'Ask for all prices at once' }, 1500, {
      ask: '',
      output: { ok: true },
    });
    await d.answer(
      `Checkout asked for the price of every item **one by one**. Now it asks once for the whole cart, so a cart of 20 opens in 0.3 seconds instead of 4.\n\n${shared ? 'Your team can see the change and comment on it.' : 'The change is only on your computer for now.'}`,
    );
  },
};
const trip: Job = {
  name: 'Plan a trip',
  ask: 'A quiet weekend in Porto for two, by train.',
  title: 'Planning a weekend in Porto',
  result: 'Planned a weekend in Porto', // no tool settings at all
  async go(d) {
    await d.think(
      '**Planning the weekend** Two people, no car, and they want it quiet. So: a hotel away from the river front, a late train, and one good dinner.',
    );
    await Promise.all([
      d.call('get_weather', { city: 'Porto' }, 1500, { output: { sky: 'sun' } }),
      d.call('mcp__rail__search_trains', { to: 'Porto Campanhã' }, 2600, {
        output: {
          results: [{ title: '09:39 direct' }, { title: '11:39 direct' }, { title: '14:09 one change' }],
        },
      }),
    ]);
    await d.say('Sunny on both days, so I will look for places outside.');
    await Promise.all(
      ['Gardens', 'Bookshops', 'Small museums'].map((query, i) =>
        d.call('mcp__maps__search_places', { query }, 1300 + i * 800, {
          output: Array.from({ length: [6, 4, 9][i] }, (_, n) => ({ title: `${query} ${n + 1}` })),
        }),
      ),
    );
    await d.call('findHotel', { location: 'Cedofeita' }, 1600, {
      error: 'The hotel list took too long to answer.',
    });
    await d.wait(900);
    await d.call('findHotel', { location: 'Cedofeita' }, 1500, {
      output: [{ name: 'A house with a garden' }, { name: 'Rooms above a bakery' }],
    });
    const booked = await d.call('reserve_table', { name: 'Dinner for two, 20:00' }, 1500, {
      ask: 'It is free to cancel until Friday evening.',
      output: { ok: true },
    });
    await d.answer(
      `Take the **11:39 train**. It is direct, and you arrive in time for a late lunch.\n\n- **Saturday:** gardens in the afternoon, ${booked ? 'then dinner at 20:00, which is booked' : 'then dinner wherever you like, as nothing is booked'}\n- **Sunday:** two bookshops and one small museum, all within walking distance\n\nThe rooms above a bakery are the quieter of the two places to stay.`,
    );
  },
};
const plan = (items: [string, string, string?][]) => ({
  todos: items.map(([content, status, activeForm]) => ({
    content,
    status: { x: 'completed', '>': 'in_progress', '-': 'pending' }[status],
    activeForm,
  })),
});
const site: Job = {
  name: 'Follow a plan',
  ask: 'Get the website ready for launch.',
  title: 'Getting the website ready',
  result: 'The website is ready',
  async go(d) {
    const A = 'Check every page';
    const B = 'Fix the broken links';
    const C = 'Make the pictures smaller';
    const D = 'Write the launch post';
    const E = 'Fix the sign-up form';
    const p = (i: [string, string, string?][]) => d.call('todo_write', plan(i), 250, { output: {} });
    await p([
      [A, '>', 'Checking every page'],
      [B, '-'],
      [C, '-'],
      [D, '-'],
    ]);
    for (const page of ['Home', 'Prices', 'Sign up'])
      await d.call('open_page', { title: page }, 750, { output: {} });
    await d.say(
      'The sign-up form does not work. That is more urgent than the links, so I am changing the plan.',
    );
    await p([
      [A, 'x'],
      [E, '>', 'Fixing the sign-up form'],
      [C, '-'],
      [B, '-'],
      [D, '-'],
    ]);
    await d.call('read_file', { path: 'form.tsx' }, 900, { output: {} });
    await d.call('edit_file', { path: 'form.tsx' }, 1300, { output: {} });
    await d.call('run_tests', { name: 'sign-up' }, 1400, { output: {} });
    await p([
      [A, 'x'],
      [E, 'x'],
      [C, '>', 'Making the pictures smaller'],
      [B, '-'],
      [D, '-'],
    ]);
    await Promise.all(
      ['hero.jpg', 'team.jpg', 'office.jpg', 'map.png'].map((f, i) =>
        d.call('compress_image', { file: f }, 700 + i * 500, { output: {} }),
      ),
    );
    await p([
      [A, 'x'],
      [E, 'x'],
      [C, 'x'],
      [B, '>', 'Fixing the broken links'],
      [D, '-'],
    ]);
    await d.call('scan_links', {}, 1200, { output: { results: ['/about', '/jobs'] } });
    await d.call('edit_file', { path: 'menu.tsx' }, 1200, { output: {} });
    await p(
      [
        [A, 'x'],
        [E, 'x'],
        [C, 'x'],
        [B, 'x'],
        [D, 'cancelled'],
      ].map(([a, b]) => [a, b === 'cancelled' ? '-' : b] as [string, string]),
    );
    await d.answer(
      'The website is ready, and **sign-up works again**. That was the one thing that would have hurt at launch.\n\nI fixed two broken links and made four pictures smaller. I did not write the launch post, because I would like to know who it is for first.',
    );
  },
};
const research: Job = {
  name: 'A long job',
  ask: 'Which plants survive on a dark, windy balcony?',
  title: 'Looking into balcony plants',
  result: 'Looked into balcony plants',
  async go(d) {
    const Q = [
      'shade plants',
      'wind and leaves',
      'pots that stay put',
      'ferns in winter',
      'ivy on railings',
      'watering in wind',
    ];
    for (const [i, q] of Q.entries()) {
      await d.call('web_search', { query: q }, 650, {
        output: Array.from({ length: 5 + i }, (_, n) => ({ title: `${q} ${n + 1}` })),
      });
      await d.call('read_page', { title: `About ${q}` }, 600, { output: {} });
      if (i === 2) await d.think('**Comparing what they say** Most agree on ferns. They disagree about ivy.');
    }
    await d.answer(
      '**Ferns, ivy and hostas.** All three live well without direct sun, and ivy does not mind the wind.\n\nUse heavy, wide pots. On a windy balcony, falling over and drying out harm plants more than the dark does.',
    );
  },
};
const JOBS = [checkout, trip, site, research];

export function StepsDemo() {
  const [n, setN] = useState(0);
  const job = JOBS[n];
  const [parts, setParts] = useState<Part[]>([]);
  const [busy, setBusy] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [fail, setFail] = useState(false);
  const [raw, setRaw] = useState(false);
  const [round, setRound] = useState(0);
  const run = useRef<AbortController | null>(null);
  const failing = useRef(false);
  failing.current = fail;
  const reply = useRef(new Map<string, (yes: boolean) => void>());
  const go = useCallback(async (which: number, from?: string) => {
    run.current?.abort();
    const c = new AbortController();
    run.current = c;
    const s = c.signal;
    reply.current.clear();
    setStopped(false);
    setBusy(true);
    if (!from) {
      setParts([]);
      setRound((r) => r + 1);
    }
    let ids = 0;
    const put = (id: string, p: Part & { id?: string }) => {
      if (!s.aborted)
        setParts((x) => {
          const i = x.findIndex((y) => (y.toolCallId ?? (y as { id?: string }).id) === id);
          return i < 0 ? [...x, p] : x.with(i, p);
        });
    };
    const wait = (ms: number) =>
      new Promise<void>((ok, no) => {
        if (s.aborted) return no(s.reason);
        const t = setTimeout(ok, ms);
        s.addEventListener(
          'abort',
          () => {
            clearTimeout(t);
            no(s.reason);
          },
          { once: true },
        );
      });
    const type = async (kind: string, text: string, gap: number) => {
      const id = `${kind}${Date.now()}${ids++}`;
      for (let i = 0; i < text.length;) {
        i = Math.min(text.length, i + 4 + Math.floor(Math.random() * 9));
        put(id, { type: kind, id, text: text.slice(0, i), state: i < text.length ? 'streaming' : 'done' });
        await wait(gap);
      }
    };
    const d: Desk = {
      wait,
      think: (t) => type('reasoning', t, 95),
      say: async (t) => {
        await type('text', t, 30);
      },
      answer: (t) => type('text', t, 34),
      async call(name, input, ms, end = {}) {
        const id = `call-${Date.now()}-${ids++}`;
        const p = { type: `tool-${name}`, toolCallId: id, input };
        put(id, { ...p, state: 'input-available' });
        let ok = true;
        const approval = { id };
        if (end.ask !== undefined) {
          put(id, {
            ...p,
            state: 'approval-requested',
            approval: { ...approval, requestReason: end.ask || undefined },
          });
          ok = await new Promise<boolean>((yes, no) => {
            s.addEventListener('abort', () => no(s.reason), { once: true });
            reply.current.set(id, yes);
          });
          if (!ok) {
            put(id, { ...p, state: 'output-denied', approval: { ...approval, approved: false } });
            await wait(500);
            return false;
          }
          put(id, { ...p, state: 'approval-responded', approval: { ...approval, approved: true } });
        }
        for (const output of end.during ?? []) {
          await wait(ms);
          put(id, { ...p, state: 'output-available', preliminary: true, output });
        }
        await wait(ms);
        put(
          id,
          end.error
            ? { ...p, state: 'output-error', errorText: end.error }
            : { ...p, state: 'output-available', output: end.output },
        );
        await wait(120);
        return !end.error;
      },
    };
    try {
      if (!from) await wait(350);
      await JOBS[which].go(
        d,
        () => {
          const f = failing.current;
          if (f) setFail(false);
          return f;
        },
        from,
      );
      setBusy(false);
    } catch {
      /* stopped, or another one began */
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      if (!run.current) go(0);
    }, 200);
    return () => {
      clearTimeout(t);
      run.current?.abort();
      run.current = null;
    };
  }, [go]);
  const { steps, answer, writing } = useSteps(parts, {
    running: busy,
    stopped,
    tools: job.tools,
    onAnswer: (id, yes) => reply.current.get(id)?.(yes),
  });
  const pick = (i: number) => {
    setN(i);
    setFail(false);
    go(i);
  };

  return (
    <main className="steps">
      <nav className="jobs" aria-label="Sample jobs">
        {JOBS.map((j, i) => (
          <button key={j.name} type="button" aria-pressed={i === n} onClick={() => pick(i)}>
            {j.name}
          </button>
        ))}
      </nav>
      <div className="mine">
        <div className="bubble">
          <i />
          <span>{job.ask}</span>
        </div>
      </div>
      <AgentSteps
        key={n}
        steps={steps}
        title={job.title}
        result={job.result}
        running={busy}
        stopped={stopped}
        writing={writing}
        onStop={() => {
          run.current?.abort();
          setStopped(true);
          setBusy(false);
        }}
        onRetry={() => go(n, 'last')}
      />
      <motion.div layout="position" transition={settle}>
        {answer && (
          <div className="reply">
            <StreamingAnswer
              key={round}
              text={answer}
              status={busy ? 'streaming' : stopped ? 'stopped' : 'done'}
            />
          </div>
        )}
        <nav aria-label="Things to try">
          <button type="button" onClick={() => go(n)}>
            Start again
          </button>
          {n === 0 && (
            <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
              {fail ? 'A test will fail' : 'Make a test fail'}
            </button>
          )}
          <button type="button" aria-expanded={raw} onClick={() => setRaw(!raw)}>
            {raw ? 'Hide what it sends' : 'See what it sends'}
          </button>
        </nav>
        {raw && (
          <ol className="raw" aria-label="Parts sent by the agent">
            {parts.map((p, i) => (
              <li key={i}>
                <b>{p.type}</b>
                <span>{p.toolCallId ? JSON.stringify(p.input) : p.text}</span>
                <i>{p.preliminary ? 'preliminary' : p.state}</i>
              </li>
            ))}
          </ol>
        )}
        <small className="fine">A sample job. Nothing is read, changed or booked.</small>
      </motion.div>
    </main>
  );
}
