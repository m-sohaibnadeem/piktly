import { useEffect, useRef, useState } from 'react';
import {
  ApproveAction,
  type ActionStatus,
  type ApproveActionProps,
} from '../src/components/approve-action/approve-action';

type Ask = Omit<ApproveActionProps, 'status' | 'onApprove' | 'onDeny'> & { key: string };
const MAIL: Ask = {
  key: 'mail',
  title: 'Send this email to 240 people?',
  doing: 'Sending to 240 people',
  done: 'Sent to 240 people',
  undone: 'Nothing was sent',
  to: { label: 'Email', icon: 'mail' },
  why: 'You asked me to tell every customer about the new opening hours.',
  yes: 'Send it',
  fields: [
    { id: 'to', label: 'To', value: 'All customers, 240 people' },
    { id: 'subject', label: 'Subject', value: 'We open earlier from Monday', edit: true },
    {
      id: 'text',
      label: 'Message',
      value:
        'From Monday the shop opens at 8 in the morning instead of 10. Coffee is on us in the first week.',
      edit: true,
    },
  ],
  scopes: [
    { id: 'once', label: 'Just this once' },
    { id: 'chat', label: 'In this chat', note: 'It can send more emails until you close this chat.' },
    { id: 'always', label: 'Always', note: 'You can take this back in the settings.' },
  ],
};
const PAY: Ask = {
  key: 'pay',
  title: 'Pay €1,240 to Nordlicht Studio?',
  doing: 'Paying €1,240',
  done: 'Paid €1,240 to Nordlicht Studio',
  undone: 'No money has moved',
  to: { label: 'Your bank', icon: 'card' },
  why: 'Their invoice for the new photos is due tomorrow.',
  yes: 'Pay',
  sure: 'Yes, pay €1,240',
  warning: 'A payment can’t be taken back once it has arrived.',
  fields: [
    { id: 'to', label: 'To', value: 'Nordlicht Studio' },
    { id: 'amount', label: 'Amount', value: '€1,240.00' },
    { id: 'note', label: 'Note', value: 'Invoice 2041', edit: true },
  ],
};
const BIN: Ask = {
  key: 'bin',
  title: 'Delete 18 old drafts?',
  doing: 'Deleting 18 drafts',
  done: 'Deleted 18 old drafts',
  undone: 'Your drafts are all still there',
  to: { label: 'Drafts', icon: 'bin' },
  why: 'Nobody has opened them for more than two years.',
  yes: 'Delete them',
  fields: [{ id: 'what', label: 'Drafts', value: '18, the newest from March 2024' }],
};
const JOBS = [
  { name: 'Send an email', ask: 'Tell our customers about the new opening hours.', list: [MAIL] },
  { name: 'Pay an invoice', ask: 'Take care of the photo invoice, please.', list: [PAY] },
  { name: 'Three at once', ask: 'Clear my to-do list for today.', list: [MAIL, PAY, BIN] },
];

export function ApproveDemo() {
  const [n, setN] = useState(0);
  const [round, setRound] = useState(0);
  const [fail, setFail] = useState(false);
  const [state, setState] = useState<Record<string, ActionStatus>>({});
  const [expires, setExpires] = useState<number>();
  const [swap, setSwap] = useState(false);
  const timers = useRef<number[]>([]);
  const failing = useRef(false);
  failing.current = fail;
  const job = JOBS[n];
  const set = (k: string, s: ActionStatus) => setState((x) => ({ ...x, [k]: s }));
  const at = (k: string) => state[k] ?? 'asking';
  const first = job.list.findIndex((a) => ['asking', 'working', 'failed'].includes(at(a.key)));
  const reset = (i = n) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setN(i);
    setState({});
    setExpires(undefined);
    setSwap(false);
    setRound((r) => r + 1);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const go = (k: string) => {
    set(k, 'working');
    const bad = failing.current;
    timers.current.push(
      window.setTimeout(() => {
        set(k, bad ? 'failed' : 'done');
        if (bad) setFail(false);
      }, 2200),
    );
  };
  const now = job.list[first];
  const asking = !!now && at(now.key) === 'asking';
  return (
    <main className="steps">
      <nav className="jobs" aria-label="Sample questions">
        {JOBS.map((j, i) => (
          <button key={j.name} type="button" aria-pressed={i === n} onClick={() => reset(i)}>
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
      <div className="stack">
        {job.list.map(({ key, ...a }, i) => (
          <ApproveAction
            key={`${round}-${n}-${key}`}
            {...a}
            {...(swap && key === 'mail'
              ? {
                  title: 'Send this email to 2,400 people?',
                  doing: 'Sending to 2,400 people',
                  done: 'Sent to 2,400 people',
                  fields: MAIL.fields!.map((f) =>
                    f.id === 'to' ? { ...f, value: 'Everyone, 2,400 people' } : f,
                  ),
                }
              : {})}
            status={at(key)}
            turn={first < 0 || i <= first}
            error="The connection was lost. Nothing went out."
            expires={i === first ? expires : undefined}
            onApprove={() => go(key)}
            onDeny={() => set(key, 'denied')}
            onInstead={() => {}}
            onExpire={() => {
              set(key, 'expired');
              setExpires(undefined);
            }}
            onAgain={() => {
              if (at(key) === 'failed') go(key);
              else set(key, 'asking');
            }}
          />
        ))}
      </div>
      <nav aria-label="Things to try">
        <button type="button" onClick={() => reset()}>
          Start again
        </button>
        <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
        <button type="button" disabled={!asking} onClick={() => setExpires(Date.now() + 8000)}>
          Run out of time
        </button>
        {n === 0 && (
          <button type="button" disabled={!asking} onClick={() => setSwap(!swap)}>
            Change the question
          </button>
        )}
      </nav>
      <small className="fine">A sample. Nothing is sent, paid or deleted.</small>
    </main>
  );
}
