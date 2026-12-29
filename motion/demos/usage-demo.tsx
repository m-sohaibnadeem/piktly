import { useEffect, useRef, useState } from 'react';
import { UsageMeter } from '../src/components/usage-meter/usage-meter';

/* Made-up numbers. Only the buttons below use anything. */
const HOUR = 36e5;
const KINDS = ['Chats', 'Code', 'Pictures'] as const;
type Sums = [number, number, number];
const START = { five: [96e3, 41e3, 9e3] as Sums, week: [720e3, 390e3, 130e3] as Sums };
export function UsageDemo() {
  const [five, setFive] = useState<Sums>(START.five);
  const [week, setWeek] = useState<Sums>(START.week);
  const [room, setRoom] = useState({ five: 400e3, week: 3e6 });
  const [at, setAt] = useState<number | null>(null);
  const [panel, setPanel] = useState(false);
  const next = useRef(0);
  useEffect(() => {
    setAt(Date.now());
  }, []);
  const sum = (s: Sums) => s[0] + s[1] + s[2];
  const add = (s: Sums, i: number, n: number) => s.map((x, k) => (k === i ? x + n : x)) as Sums;
  const use = (n: number) => {
    const i = next.current++ % 3;
    const left = Math.min(n, room.five - sum(five), room.week - sum(week));
    if (left <= 0) return;
    setFive((s) => add(s, i, left));
    setWeek((s) => add(s, i, left));
  };
  const limits = [
    {
      id: 'five',
      label: '5 hours',
      used: at ? sum(five) : null,
      limit: room.five,
      unit: 'tokens',
      startsAt: at ? at - 2.4 * HOUR : undefined,
      resetsAt: at ? at + 2.6 * HOUR : undefined,
      parts: KINDS.map((label, i) => ({ label, used: five[i] })),
    },
    {
      id: 'week',
      label: 'This week',
      used: at ? sum(week) : null,
      limit: room.week,
      unit: 'tokens',
      startsAt: at ? at - 80 * HOUR : undefined,
      resetsAt: at ? at + 88 * HOUR : undefined,
      parts: KINDS.map((label, i) => ({ label, used: week[i] })),
    },
  ];
  return (
    <main className="steps usage">
      <div className="spot">
        <UsageMeter
          key={String(panel)}
          view={panel ? 'panel' : 'button'}
          limits={limits}
          closeOutside={false}
          plan="Pro plan"
          more={{
            label: 'Get more',
            onClick: () => setRoom((r) => ({ five: r.five + 200e3, week: r.week + 1e6 })),
          }}
          words={{ used: (l) => (l === '5 hours' ? 'used in 5 hours' : `used ${l}`) }}
        />
      </div>
      <nav aria-label="Things to try">
        <button type="button" onClick={() => use(38e3)}>
          Use some
        </button>
        <button type="button" onClick={() => use(1e9)}>
          Use it up
        </button>
        <button
          type="button"
          onClick={() => {
            setFive([0, 0, 0]);
          }}
        >
          Start afresh
        </button>
        <button type="button" aria-pressed={panel} onClick={() => setPanel(!panel)}>
          {panel ? 'As a button' : 'As a panel'}
        </button>
      </nav>
      <small className="fine">Made-up numbers. Run over the rope to pluck it.</small>
    </main>
  );
}
