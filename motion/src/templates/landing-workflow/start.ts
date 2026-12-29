/** What is there at first: a few workflows, and what they did this morning. All of it is made up. */
import { outcomeOf } from './server';
import type { Flow, Log, Run, State } from './store';
import { understand, type JobStep } from './understand';
import { MAY_FIRST, ME, MY_MAIL, READY_LIST, TRY } from './words';

const ready = (id: string) => READY_LIST.find((one) => one.id === id)!.text;

const FLOWS: Flow[] = [
  {
    id: 'invoices',
    name: 'Invoices',
    on: true,
    text: TRY.ideas[0].text,
    versions: [
      { id: 'v3', title: 'Asks from $5,000 on', who: ME, when: 'Tuesday', text: TRY.ideas[0].text },
      {
        id: 'v2',
        title: 'Posts in #finance as well',
        who: 'Jonas Weber',
        when: '9 June',
        text: 'When a contract is signed, create the invoice, ask me, then send it to the customer and post it in #finance.',
      },
      {
        id: 'v1',
        title: 'Asks before it sends',
        who: ME,
        when: '4 June',
        text: 'When a contract is signed, create the invoice, ask me, then send it to the customer.',
      },
      {
        id: 'v0',
        title: 'First version',
        who: ME,
        when: '2 June',
        text: 'When a contract is signed, create the invoice, then send it to the customer.',
      },
    ],
  },
  { id: 'support', name: 'Support', on: true, text: ready('support'), versions: [] },
  { id: 'late', name: 'Late invoices', on: true, text: ready('late'), versions: [] },
  { id: 'leads', name: 'New contacts', on: true, text: ready('leads'), versions: [] },
  { id: 'report', name: 'Monday report', on: false, text: ready('report'), versions: [] },
].map((flow) => ({
  ...flow,
  versions: flow.versions.length
    ? flow.versions
    : [{ id: 'v1', title: 'First version', who: ME, when: '2 June', text: flow.text }],
}));

const textOf = (id: string) => FLOWS.find((flow) => flow.id === id)!.text;

type Seed = Pick<Run, 'id' | 'flow' | 'about' | 'party' | 'amount' | 'no' | 'when' | 'state'> & {
  /** How long somebody waited with the answer. */
  waited?: number;
  preview?: string;
  /** How fast it was. 1 is as usual, 2 takes twice as long. */
  pace?: number;
  /** Where it went wrong, and why. */
  wrong?: [tool: string, why: string];
};

const SEEDS: Seed[] = [
  {
    id: '1042',
    flow: 'invoices',
    about: 'Invoice for Halden Print',
    party: 'Halden Print',
    amount: 7400,
    no: 1042,
    when: '09:12',
    state: 'ask',
    waited: 14 * 60000,
    preview:
      'Hello Ida,\n\nthank you for signing. Here is the invoice for the first year, $7,400. It is due in 14 days.\n\nIf something is not right, just answer this email.\n\nMara',
  },
  {
    id: '318',
    flow: 'support',
    about: 'Ticket 318, a refund for June',
    party: 'Ines Duarte',
    amount: 62,
    no: 318,
    when: '09:05',
    state: 'ask',
    waited: 21 * 60000,
    preview:
      'Hello Ines,\n\nyou are right: the plan was cancelled on 3 June, and we charged you once more. We send the $62 back today. It takes about three days until you see it.\n\nSorry for the trouble.',
  },
  {
    id: '977',
    flow: 'late',
    about: 'Reminder to Fenn & Daughters',
    party: 'Fenn & Daughters',
    amount: 1280,
    no: 977,
    when: '09:00',
    state: 'ask',
    waited: 26 * 60000,
    preview:
      'Hello Ruth,\n\ninvoice 977 for $1,280 was due on 5 June. Maybe it got lost. You find it attached once more.\n\nIf it is on its way already, please forget this email.',
  },
  {
    id: '3307',
    flow: 'leads',
    about: 'Okafor Studio wants to talk',
    party: 'Okafor Studio',
    amount: 0,
    no: 3307,
    when: '08:51',
    state: 'fail',
    wrong: ['customers', 'Your customer list wants you to sign in again.'],
  },
  {
    id: '1041',
    flow: 'invoices',
    about: 'Invoice for Tilde Health',
    party: 'Tilde Health',
    amount: 2150,
    no: 1041,
    when: '08:40',
    state: 'done',
  },
  {
    id: '317',
    flow: 'support',
    about: 'Ticket 317, a new password',
    party: 'Bram Visser',
    amount: 0,
    no: 317,
    when: '08:22',
    state: 'done',
    waited: 4 * 60000,
  },
  {
    id: '1040',
    flow: 'invoices',
    about: 'Invoice for Norrland Freight',
    party: 'Norrland Freight',
    amount: 12600,
    no: 1040,
    when: 'Yesterday',
    state: 'done',
    waited: 2 * 3600000 + 5 * 60000,
  },
  {
    id: '3306',
    flow: 'leads',
    about: 'Marlow Pike wants to talk',
    party: 'Marlow Pike',
    amount: 0,
    no: 3306,
    when: 'Yesterday',
    state: 'done',
    waited: 38 * 60000,
  },
  {
    id: '976',
    flow: 'late',
    about: 'Reminder to Tilde Health',
    party: 'Tilde Health',
    amount: 640,
    no: 976,
    when: 'Yesterday',
    state: 'done',
    waited: 9 * 60000,
  },
];

/** A run as it was, or as far as it came. */
export function played({ waited = 60000, wrong, pace = 1, ...seed }: Seed, text = textOf(seed.flow)): Run {
  const log: Log = {};
  let time = 0;
  let over = false;

  const walk = (steps: JobStep[]) => {
    for (const step of steps) {
      if (over) return;
      const start = time;
      if (step.kind === 'ask') {
        if (seed.state === 'ask') {
          log[step.id] = { state: 'ask', start };
          over = true;
          return;
        }
        time += waited;
        log[step.id] = { state: 'done', start, end: time, said: `${ME} said yes` };
        continue;
      }
      time +=
        pace *
        (step.kind === 'start'
          ? 300
          : step.tool === 'agent'
            ? 2600 + step.title.length * 90
            : 700 + step.title.length * 12);
      if (wrong?.[0] === step.tool) {
        log[step.id] = { state: 'fail', start, end: time + 9000, said: wrong[1] };
        over = true;
        return;
      }
      const { said, cost, way } = outcomeOf(step, seed);
      log[step.id] = { state: 'done', start, end: time, said, cost, way };
      if (step.paths) walk(step.paths[way ?? 0].steps);
    }
  };
  walk(understand(text));
  return { ...seed, text, log, ago: time + (seed.state === 'ask' ? waited : 0) };
}

export const START: State = {
  ready: false,
  flows: FLOWS,
  runs: SEEDS.map((seed) => played(seed)),
  may: MAY_FIRST,
  limit: 500,
  me: { id: 'mara', name: ME, email: MY_MAIL },
  inside: false,
  asksBy: 'mail',
  plan: 'team',
  members: [
    { id: 'mara', name: ME, email: MY_MAIL, role: 'all' },
    { id: 'jonas', name: 'Jonas Weber', email: 'jonas@lindqvist.example', role: 'decide' },
    { id: 'aino', name: 'Aino Salo', email: 'aino@lindqvist.example', role: 'write' },
    { id: 'peter', email: 'peter@lindqvist.example', role: 'decide', state: 'asked' },
  ],
  links: {
    mail: { state: 'on', as: MY_MAIL },
    chat: { state: 'on', as: 'lindqvist-studio' },
    billing: { state: 'on', as: 'Lindqvist Studio' },
    contract: { state: 'on', as: MY_MAIL },
    customers: { state: 'lost', as: 'jonas@lindqvist.example' },
    support: { state: 'on', as: 'help@lindqvist.example' },
    form: { state: 'on', as: 'lindqvist.example/contact' },
    files: { state: 'on', as: MY_MAIL },
    sheet: { state: 'on', as: MY_MAIL },
    calendar: { state: 'off' },
    phone: { state: 'off' },
    payments: { state: 'off' },
    shipping: { state: 'off' },
    database: { state: 'off' },
  },
  record: [
    { id: 'a9', day: 'Today', time: '08:42', did: 'posted in #finance', where: 'Invoices' },
    { id: 'a8', day: 'Today', time: '08:41', did: 'sent an email to tilde@example.com', where: 'Invoices' },
    { id: 'a7', day: 'Today', time: '08:27', did: 'sent an email to bram@example.com', where: 'Support' },
    { id: 'a6', day: 'Today', time: '08:26', person: ME, did: 'said yes to “Send it”', where: 'Support' },
    {
      id: 'a5',
      day: 'Yesterday',
      time: '17:20',
      person: 'Jonas Weber',
      did: 'set “Delete files” to “Never”',
    },
    {
      id: 'a4',
      day: 'Yesterday',
      time: '16:03',
      did: 'sent an email to norrland@example.com',
      where: 'Invoices',
    },
    {
      id: 'a3',
      day: 'Yesterday',
      time: '16:02',
      person: ME,
      did: 'said yes to “Send it to the customer”',
      where: 'Invoices',
    },
    { id: 'a2', day: 'Yesterday', time: '13:57', did: 'created invoice 1040 for $12,600', where: 'Invoices' },
    {
      id: 'a1',
      day: 'Yesterday',
      time: '11:30',
      person: ME,
      did: 'saved “Asks from $5,000 on”',
      where: 'Invoices',
    },
  ],
};

/** When the runs of one day began, in minutes, for the picture on the website. Always the same day. */
export const DAY: { id: string; at: number; state: 'done' | 'ask' | 'fail' }[] = [
  1, 2, 2, 4, 9, 4, 3, 5, 6, 5, 7, 6, 5, 6, 4, 3, 2, 1, 1, 2, 3, 5, 6, 5, 7, 6, 8, 6, 5, 6, 4, 5, 3, 4, 2, 3,
  2, 1, 1, 1,
].flatMap((count, i) =>
  Array.from({ length: count }, (_, n) => ({
    id: `${i}-${n}`,
    at: 480 + i * 15 + n,
    state: n ? 'done' : i === 26 ? 'ask' : i === 10 ? 'fail' : 'done',
  })),
);
