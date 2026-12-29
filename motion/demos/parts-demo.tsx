import { useRef, useState } from 'react';
import { ActionButton } from '../src/components/action-button/action-button';
import { FlowingNumber } from '../src/components/flowing-number/flowing-number';
import { StringSlider } from '../src/components/string-slider/string-slider';
import { Tabs } from '../src/components/tabs/tabs';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EVERY = {
  day: { times: 365, max: 40, step: 0.5, start: 4.5 },
  week: { times: 52, max: 250, step: 5, start: 35 },
  month: { times: 12, max: 1000, step: 10, start: 150 },
} as const;
type Every = keyof typeof EVERY;

export function PartsDemo() {
  const [every, setEvery] = useState<Every>('week');
  const [sums, setSums] = useState<Record<Every, number>>({ day: 4.5, week: 35, month: 150 });
  const [live, setLive] = useState(false);
  const [bad, setBad] = useState(false);
  const fail = useRef(bad);
  fail.current = bad;
  const e = EVERY[every];
  const sum = sums[every];
  return (
    <main className="steps parts">
      <div className="jar" onPointerUp={() => setLive(false)}>
        <Tabs
          label="How often"
          items={[
            { id: 'day', label: 'Daily' },
            { id: 'week', label: 'Weekly' },
            { id: 'month', label: 'Monthly' },
          ]}
          value={every}
          onChange={(id) => setEvery(id as Every)}
        />
        <div className="sum">
          <FlowingNumber
            value={sum}
            sign="$"
            decimals={every === 'day' ? 2 : 0}
            size={76}
            live={live}
            enter
          />
          <p>
            <FlowingNumber value={sum * e.times} sign="$" size={16} weight={1.5} live={live} /> in a year
          </p>
        </div>
        <StringSlider
          key={every}
          label="How much"
          min={0}
          max={e.max}
          step={e.step}
          value={sum}
          sign="$"
          bare
          onChange={(v) => {
            setLive(true);
            setSums((s) => ({ ...s, [every]: v }));
          }}
          onCommit={() => setLive(false)}
        />
        <ActionButton
          full
          size="large"
          busy="Setting it up"
          done="All set"
          onPress={async () => {
            await wait(1500);
            if (fail.current) {
              setBad(false);
              throw new Error('No connection. Try again');
            }
          }}
        >
          Start saving
        </ActionButton>
      </div>
      <div className="row">
        <ActionButton size="small" tone="soft" icon="copy" done="Copied" onPress={() => wait(250)}>
          Copy link
        </ActionButton>
        <ActionButton
          size="small"
          tone="soft"
          icon="mail"
          busy="Sending"
          done="Sent"
          onPress={() => wait(1100)}
        >
          Send
        </ActionButton>
        <ActionButton size="small" onPress={() => wait(1300)}>
          Publish
        </ActionButton>
        <ActionButton
          size="small"
          tone="danger"
          icon="bin"
          busy="Deleting"
          done="Deleted"
          onPress={() => wait(1200)}
        >
          Delete
        </ActionButton>
      </div>
      <nav aria-label="Things to try">
        <button type="button" aria-pressed={bad} onClick={() => setBad(!bad)}>
          {bad ? 'It will fail' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">
        Four parts: tabs, flowing number, string slider and action button. Nothing is saved or sent.
      </small>
    </main>
  );
}
