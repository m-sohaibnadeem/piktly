/** Every word on these pages. The company and its customers are made up. */
import type { MemberRole } from '../../components/member-list/member-list';
import type { FitPlan } from '../../sections/plan-fit/plan-fit';
import type { PermissionRow, PermissionValue } from '../../components/permission-table/permission-table';
import type { ToolName } from '../../components/tool-mark/tool-mark';
import { TO } from './places';

export const BRAND = {
  name: 'Plainrun',
  title: 'Write it down once. It runs from then on.',
  text: 'Say what should happen. It does the work, and stops where you want to decide.',
  start: 'Start free',
  more: 'See the app',
  open: 'Open the app',
  signIn: 'Sign in',
  nav: [
    { label: 'Control', href: TO.control },
    { label: 'Runs', href: TO.look },
    { label: 'Ready-made', href: TO.ready },
    { label: 'Tools', href: TO.tools },
    { label: 'Pricing', href: TO.pricing },
  ],
};

/** Who is signed in. */
export const ME = 'Mara Lindqvist';
export const MY_MAIL = 'mara@lindqvist.example';
/** The company that they work for. */
export const TEAM = 'Lindqvist Studio';

export const TRY = {
  label: 'What should happen',
  hint: 'When … , then …',
  run: 'Run it',
  again: 'Run it again',
  running: 'It runs',
  yours: 'It waits for you',
  see: 'Look into this run',
  empty: 'Write what should happen, step by step. “When”, “if”, “ask me” and “then” are all you need.',
  ideas: [
    {
      name: 'Invoices',
      text: 'When a contract is signed, create the invoice, ask me if it’s over $5,000, then send it to the customer and post it in #finance.',
    },
    {
      name: 'Support',
      text: 'When a ticket comes in, read it, find the answer in our help pages and draft a reply. Ask me if it’s about a refund, then send it.',
    },
    {
      name: 'Monday report',
      text: 'Every Monday at 8, collect last week’s numbers, compare them with the week before, write a short summary and post it in #team.',
    },
  ],
};

export const CUSTOMERS = {
  title: 'Work that people no longer do by hand, at',
  names: [
    'Halden Print',
    'Fenn & Daughters',
    'Okafor Studio',
    'Norrland Freight',
    'Tilde Health',
    'Marlow Pike',
  ],
};

/** The run in the window. */
export const SHOW = {
  about: { about: 'Invoice for Halden Print', party: 'Halden Print', amount: 7400, no: 1043 },
  title: 'Invoice for Halden Print',
  steps: 'The steps of this run',
  /** The names of its steps, short enough for the line. */
  map: ['Signed', 'Invoice', 'Over $5k?', 'Ask you', 'Send', 'Post'],
  around: 'if it is less',
  states: { idle: '', run: 'Running', ask: 'Waits for you', done: 'Done in {time}', fail: 'Stopped' },
  no: 'Not sent',
  question: 'Send this invoice to Halden Print?',
  why: 'You want to see everything over $5,000 first.',
  yes: 'Yes, send it',
  never: 'No',
  again: 'Run it again',
  see: 'Open in the app',
  /** You send it, not the app. */
  invoice: {
    from: 'Lindqvist Studio',
    number: '1043',
    to: 'Halden Print',
    due: 'In 14 days',
    lines: [
      { text: 'Website', amount: '$3,600' },
      { text: 'Photographs', amount: '$2,400' },
      { text: 'Care for a year', amount: '$1,400' },
    ],
    sent: 'Sent',
  },
};

/** One sentence, and what becomes of it. */
export const WRITE = {
  title: 'Turn a sentence into a workflow',
  text: 'Try it here. Change the words, and the steps change with them.',
  label: 'Examples',
  use: 'Use this workflow',
  /** About as long as each other, so that the page stays where it is. */
  ideas: [
    TRY.ideas[0],
    {
      name: 'Support',
      text: 'When a ticket comes in, find the answer in our help pages and draft a reply. Ask me if it’s about a refund, then send it.',
    },
    TRY.ideas[2],
  ],
};

export const PROOF = {
  label: 'What a customer says',
  text: 'I used to lose Friday afternoon to invoices. Now it writes them, and asks me about the two big ones. I say yes on my phone, and they’re all out before lunch.',
  name: 'Ruth Fenn',
  role: 'Bookkeeper, Fenn & Daughters',
  week: 'Ruth’s week',
  before: 'Before',
  after: 'Now',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  events: [
    { id: 'bank', day: 0, from: '9:30', to: '11:00', title: 'Bank statements' },
    { id: 'tilde', day: 0, from: '13:30', to: '15:30', title: 'Payroll, Tilde Health' },
    { id: 'tax', day: 1, from: '10:00', to: '12:30', title: 'Sales tax, Marlow Pike' },
    { id: 'okafor', day: 1, from: '14:00', to: '15:00', title: 'Call Okafor' },
    { id: 'receipts', day: 2, from: '9:00', to: '10:30', title: 'Receipts' },
    { id: 'month', day: 2, from: '13:00', to: '16:00', title: 'Month end, Norrland Freight' },
    { id: 'halden', day: 3, from: '9:30', to: '12:30', title: 'At Halden Print' },
    { id: 'payroll', day: 3, from: '14:30', to: '16:00', title: 'Payroll, Halden' },
    { id: 'cards', day: 4, from: '9:00', to: '10:30', title: 'Card payments' },
    {
      id: 'invoices',
      day: 4,
      from: '13:00',
      to: '16:40',
      title: '18 invoices',
      now: { day: 4, from: '11:05', to: '11:09', note: '4 minutes' },
    },
  ],
};

export const CONTROL = {
  title: 'You decide what it may do alone',
  text: 'Set where it stops and what it may spend. Everything it did is written down.',
  ask: {
    title: 'It asks before it matters',
    text: 'You say what needs you. The question shows what will be sent, to whom, and why it asks.',
    items: [
      {
        id: 'invoice',
        mark: 'billing',
        title: 'Send invoice 1042',
        about: 'Halden Print, due in 14 days',
        value: '$7,400',
        why: 'It is over $5,000.',
      },
      {
        id: 'refund',
        mark: 'support',
        title: 'Refund for ticket 318',
        about: 'Ines Duarte, charged twice in June',
        value: '$120',
        why: 'You want to see every refund.',
      },
      {
        id: 'late',
        mark: 'mail',
        title: 'Send a reminder',
        about: 'Fenn & Daughters, 14 days late',
        value: '$2,150',
        why: 'They are a new customer.',
      },
    ] satisfies { id: string; mark: ToolName; title: string; about: string; value: string; why: string }[],
  },
  spend: {
    title: 'It stays under your limit',
    text: 'For each month and each invoice. You see early where it is going.',
    name: 'June',
    limit: 500,
    used: 240,
    expected: 396,
    items: [
      { label: 'Support', value: '$131' },
      { label: 'New contacts', value: '$74' },
    ],
  },
  tries: {
    title: 'It tries again by itself',
    text: 'Twice, and a little later each time. Only then it tells you.',
    name: 'Look up Okafor Studio',
    list: [
      { id: 'a', at: '09:12:04', text: 'No answer', wait: '30 seconds later' },
      { id: 'b', at: '09:12:34', text: 'No answer', wait: '2 minutes later' },
      { id: 'c', at: '09:14:35', text: 'Found, and it goes on', ok: true },
    ],
  },
  edit: {
    title: 'You change it like a text',
    text: 'Every version is kept, and you can go back to any of them.',
    name: 'Invoices',
    when: 'Tuesday',
    pieces: ['Ask me ', { in: 'if it’s over $5,000', by: 'Mara' }, ', then send it to the customer.'],
    before: [
      { id: 'c', title: 'Posts in #finance as well', when: '9 June' },
      { id: 'b', title: 'Asks before it sends', when: '4 June' },
      { id: 'a', title: 'First version', when: '2 June' },
    ],
  },
  runs: {
    title: 'You can look into every run',
    text: 'What it did, when, and what it cost. Move over the day to read it.',
    see: 'See all runs',
  },
};

export const READY = {
  title: 'Start with one that is written already',
  text: 'Change the words that are different for you, and turn it on.',
  use: 'Use it',
  support: {
    title: 'Answer tickets',
    text: 'It reads the ticket, looks into your help pages and writes the reply.',
    who: 'Bram Visser',
    when: '08:22',
    said: 'My new password doesn’t work on the phone. What can I do?',
    from: 'Draft by Plainrun',
    reply: 'Hello Bram, please sign out on the phone once. After that, the new password works there too.',
    source: 'From “Signing in”, your help pages',
  },
  report: {
    title: 'The report on Monday',
    text: 'It collects the numbers, compares them and posts them before you are there.',
    name: 'Orders',
    where: '#team, Monday 08:00',
    value: '1,284',
    change: '+12%',
    now: [142, 168, 181, 176, 221, 214, 182],
    before: [150, 149, 163, 171, 178, 176, 159],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  leads: {
    title: 'Get to know new contacts',
    text: 'It looks up who wrote to you, and adds them to your list with a first email.',
    name: 'Ida Holm',
    role: 'Halden Print',
    facts: [
      { label: 'Does', value: 'Books and catalogues' },
      { label: 'People', value: 'About 40' },
      { label: 'Wants', value: 'A yearly contract' },
    ],
    source: 'Found on their website',
  },
};

type Tool = {
  id: ToolName;
  name: string;
  text: string;
  uses: [ToolName, ToolName] | [ToolName, ToolName, ToolName];
};

/** Around the ring, from the top. Each has something that it is really used for, and the tools in it stand in brackets. */
export const TOOLS = {
  title: 'It works with what you have',
  text: 'Connect a tool once, and every workflow can use it.',
  label: 'Tools',
  first: 'contract',
  then: 'support',
  open: 'Use this one',
  list: [
    {
      id: 'mail',
      name: 'Email',
      text: 'When an invoice comes by [email], save the [file] and add a row to the [sheet].',
      uses: ['mail', 'files', 'sheet'],
    },
    {
      id: 'calendar',
      name: 'Calendar',
      text: 'When a [meeting] ends, write up what was said and [email] it to the [customer].',
      uses: ['calendar', 'mail', 'customers'],
    },
    {
      id: 'contract',
      name: 'Contracts',
      text: 'When a [contract] is signed, create the [invoice] and post it in [#finance].',
      uses: ['contract', 'billing', 'chat'],
    },
    {
      id: 'web',
      name: 'Web pages',
      text: 'Every morning, look up four prices on the [web] and post what changed in [#sales].',
      uses: ['web', 'chat'],
    },
    {
      id: 'form',
      name: 'Forms',
      text: 'When a [form] comes in, look the company up on the [web] and add it to our [customers].',
      uses: ['form', 'web', 'customers'],
    },
    {
      id: 'customers',
      name: 'Customers',
      text: 'When a [customer] has been quiet for a month, put a [call] in my [calendar].',
      uses: ['customers', 'phone', 'calendar'],
    },
    {
      id: 'phone',
      name: 'Phone',
      text: 'After a [call], write down what we agreed and send it to the [customer] by [email].',
      uses: ['phone', 'customers', 'mail'],
    },
    {
      id: 'billing',
      name: 'Billing',
      text: 'When an [invoice] is a week late, send a friendly [email].',
      uses: ['billing', 'mail'],
    },
    {
      id: 'files',
      name: 'Files',
      text: 'When a [file] lands in Receipts, read it and add a row to the [sheet].',
      uses: ['files', 'sheet'],
    },
    {
      id: 'sheet',
      name: 'Spreadsheets',
      text: 'On Monday, read the orders in the [sheet] and post the numbers in [#team].',
      uses: ['sheet', 'chat'],
    },
    {
      id: 'database',
      name: 'Databases',
      text: 'Every night, copy the new orders from the [database] to the [sheet].',
      uses: ['database', 'sheet'],
    },
    {
      id: 'chat',
      name: 'Team chat',
      text: 'When somebody asks in [#support], find the answer in our [files] and reply.',
      uses: ['chat', 'files'],
    },
    {
      id: 'support',
      name: 'Support',
      text: 'When a [ticket] asks where a parcel is, look up the [shipping] and reply by [email].',
      uses: ['support', 'shipping', 'mail'],
    },
    {
      id: 'shipping',
      name: 'Shipping',
      text: 'When a [parcel] is late, tell the [customer] and open a [ticket].',
      uses: ['shipping', 'customers', 'support'],
    },
    {
      id: 'payments',
      name: 'Payments',
      text: 'When a [card] fails, ask for a new one by [email]. After three days, open a [ticket].',
      uses: ['payments', 'mail', 'support'],
    },
    {
      id: 'code',
      name: 'Your code',
      text: 'When a [form] comes in, run [our own check] and put the result in the [database].',
      uses: ['form', 'code', 'database'],
    },
  ] satisfies Tool[],
};

export const PRICES = {
  title: 'Priced by the run',
  text: 'Everybody on your team can write workflows and answer questions. A run counts once, however many steps it has.',
  amounts: [100, 500, 1000, 5000, 10000, 25000],
  words: {
    amount: 'How many runs do you need in a month?',
    base: '{n} runs included',
  },
  plans: [
    {
      id: 'free',
      name: 'Free',
      text: 'For your first workflows.',
      price: 0,
      included: 100,
      features: ['Three workflows', 'Asks you by email', 'Record of the last 7 days'],
    },
    {
      id: 'team',
      name: 'Team',
      text: 'For work that comes back every week.',
      price: 39,
      included: 1000,
      extra: 0.03,
      features: [
        'As many workflows as you like',
        'Permissions and limits',
        'Record of a year',
        'All versions',
      ],
    },
    {
      id: 'company',
      name: 'Company',
      text: 'For many teams, and for auditors.',
      price: 190,
      included: 10000,
      extra: 0.015,
      features: ['Everything in Team', 'Your own sign-in', 'Record without an end', 'Runs in your own cloud'],
    },
  ] satisfies FitPlan[],
  begin: 'Start with {plan}',
};

export const HELP = {
  title: 'Questions people ask first',
  text: 'Not here? Write to us, and a person answers.',
  items: [
    {
      q: 'What happens when it isn’t sure?',
      a: 'It stops and asks you. The question shows what it wants to do, with which data, and why it asks. Nothing goes on until somebody answers.',
    },
    {
      q: 'Can it do something that we didn’t allow?',
      a: 'No. Permissions are checked by Plainrun before each step, not by the agent. What is set to “Never” is not even offered to it.',
    },
    {
      q: 'What does it do when a step goes wrong?',
      a: 'It tries again twice. After that, the run stops at this step and you get a message. When the cause is gone, it goes on from there and not from the beginning.',
    },
    {
      q: 'Is our data used for training?',
      a: 'No. Neither by us nor by the makers of the models. You also choose in which region it is kept.',
    },
    {
      q: 'Do we have to know how to program?',
      a: 'No. If you can write a note to a colleague, you can write a workflow. People who do program can call their own code as a step.',
    },
  ],
};

export const CLOSING = {
  title: 'What would you like to never do by hand again?',
  text: 'Write it down. You see the workflow at once, and nothing runs until you turn it on.',
  label: 'Your job, in your words',
  go: 'Make a workflow',
};

export const FOOT = {
  note: 'Plainrun is a made-up company. Made with Piktly.',
  links: [
    {
      title: 'Product',
      items: [
        { label: 'Control', href: TO.control },
        { label: 'Runs', href: TO.look },
        { label: 'Tools', href: TO.tools },
        { label: 'Pricing', href: TO.pricing },
      ],
    },
    {
      title: 'App',
      items: [
        { label: 'Runs', href: TO.runs },
        { label: 'Workflows', href: TO.flows },
        { label: 'Approvals', href: TO.approvals },
        { label: 'Control', href: TO.rules },
      ],
    },
    {
      title: 'Help',
      items: [
        { label: 'Questions', href: TO.questions },
        { label: 'Ready-made workflows', href: TO.ready },
      ],
    },
    {
      title: 'Company',
      items: [
        { label: 'Security', href: TO.security },
        { label: 'Privacy', href: TO.privacy },
        { label: 'Terms', href: TO.terms },
      ],
    },
  ],
};

/** The rules that hold for every workflow. The ids are kinds of tools. */
export const MAY: PermissionRow[] = [
  {
    id: 'mail',
    label: 'Send email',
    says: { free: 'Sends by itself', ask: 'Shows you each one first', never: 'Only writes drafts' },
  },
  {
    id: 'billing',
    label: 'Create invoices and refunds',
    says: {
      free: 'Alone up to your limit, asks above it',
      ask: 'Asks you every time',
      never: 'Can’t touch money',
    },
    limit: { min: 500, max: 20000, step: 500 },
  },
  {
    id: 'chat',
    label: 'Post in the team chat',
    says: { free: 'Posts by itself', ask: 'Shows you the message first', never: 'Stays out of the chat' },
  },
  {
    id: 'customers',
    label: 'Change customer records',
    says: { free: 'Changes them by itself', ask: 'Asks you every time', never: 'Can only read them' },
  },
  {
    id: 'files',
    label: 'Delete files',
    says: { free: 'Deletes by itself', ask: 'Asks you every time', never: 'Never deletes anything' },
  },
];

export const MAY_FIRST: PermissionValue = {
  mail: { may: 'free' },
  billing: { may: 'free', limit: 5000 },
  chat: { may: 'free' },
  customers: { may: 'ask' },
  files: { may: 'never' },
};

/** Dollars at the end of each day of this month. */
export const SPENT = [9, 21, 30, 44, 58, 61, 64, 79, 95, 108, 126, 141, 145, 149, 168, 186, 203, 221, 240];

export const READY_LIST = [
  {
    id: 'leads',
    title: 'New contacts',
    group: 'Sales',
    text: 'When someone fills in the contact form, look up their company, add them to the customer list and draft a first email. Ask me, then send it.',
  },
  {
    id: 'failed',
    title: 'Failed payments',
    group: 'Money',
    text: 'When a payment fails, email the customer unless they already paid, then tell me in the chat.',
  },
  {
    id: 'late',
    title: 'Late invoices',
    group: 'Money',
    text: 'Every weekday at 9, find invoices that are 14 days late, draft a friendly reminder, ask me if the customer is new, then send it.',
  },
  {
    id: 'support',
    title: 'Support',
    group: 'Support',
    text: 'When a ticket comes in, read it, find the answer in our help pages and draft a reply. Ask me if it’s about a refund, then send it.',
  },
  {
    id: 'report',
    title: 'Monday report',
    group: 'Team',
    text: 'Every Monday at 8, collect last week’s numbers, compare them with the week before, write a short summary and post it in #team.',
  },
  {
    id: 'notes',
    title: 'Meeting notes',
    group: 'Team',
    text: 'When a meeting ends, write a summary, add the open points to the spreadsheet and post it in #team.',
  },
];

export const APP = {
  may: 'What it may do',
  runs: { title: 'Runs', label: 'All runs' },
  flows: { title: 'Workflows', make: 'New workflow', on: 'On', off: 'Off' },
  asks: { title: 'Approvals' },
  rules: { title: 'Control', text: 'These rules hold for every workflow.', record: 'Record' },
  run: {
    back: 'All runs',
    of: 'Open the workflow',
    label: 'The steps of this run',
    again: 'Run again',
    link: 'Connect the tool',
    missing: 'This run is not here any more.',
  },
  flow: {
    back: 'All workflows',
    name: 'Name of the workflow',
    run: 'Run it now',
    save: 'Save as a new version',
    saved: 'Saved',
    with: 'With “{step}”',
    without: 'Without “{step}”',
    other: 'Other words',
    versions: 'Versions',
    schedule: 'When it runs',
    add: 'What should happen here?',
    put: 'Put it in',
    never: 'Never mind',
    out: 'Take it out',
    missing: 'This workflow is not here any more.',
    words: 'Made of these words. Change them in the text.',
  },
  names: { runs: 'Runs', flows: 'Workflows', asks: 'Approvals', rules: 'Control', settings: 'Settings' },
  site: 'To the website',
};

/** Signing in, signing up, a new password, and an invitation. */
export const DOOR = {
  words: {
    inText: 'Your workflows went on without you.',
    upText: 'Free for three workflows. No card.',
    done: 'You’re in',
  },
  waits: 'Your workflow is waiting for you',
  company: 'Use your company’s sign-in',
  refused: 'That password doesn’t fit. Try again, or get a new one.',
  wrongCode: 'That isn’t the code. Look again?',
  note: 'A demo: nothing is sent or kept. Any password with 8 characters works, and any code except 000000.',
  join: {
    title: '{who} invites you',
    text: 'You decide together in {team}. You are {email} there.',
    question: 'This one is waiting now',
    go: 'Join {team}',
    gone: 'This invitation is not open any more',
    goneText: 'Ask for a new one, or sign in if you have been here before.',
  },
};

/** The first page after signing up. */
export const WELCOME = {
  title: 'What do you use?',
  label: 'Your tools',
  none: 'Press the tools that you use.',
  more: 'Most jobs need two. Press one more.',
  one: 'One job is ready.',
  many: '{n} jobs are ready.',
  use: 'Use this one',
  list: 'What could run by itself',
  empty: 'It comes here when you press your tools.',
  own: 'Or write your own',
};

export const SETTINGS = {
  title: 'Settings',
  parts: { you: 'You', team: 'Team', tools: 'Tools', plan: 'Plan' },
  you: {
    name: 'Name',
    nameText: 'It stands in the record beside everything you decide.',
    email: 'Email',
    emailText: 'You sign in with it.',
    password: 'Password',
    passwordText: 'We send a code to your address first.',
    change: 'Get a new one',
    asks: 'Where it asks you',
    asksText: 'When a run needs you, the question comes here.',
    ways: [
      { value: 'mail', label: 'Email', note: 'You answer with yes or no, in the mail' },
      { value: 'chat', label: 'Team chat', note: 'As a message to you alone' },
      { value: 'app', label: 'Only in the app', note: 'It waits under Approvals' },
    ],
    leave: 'This browser',
    leaveText: 'Your workflows go on without you.',
    out: 'Sign out',
  },
  team: {
    text: 'Everybody can look into every run. Who has the right to everything decides what the others may do.',
    label: 'People in your team',
    /** The first may do everything. */
    roles: [
      {
        id: 'all',
        label: 'Everything',
        text: 'Decides, writes workflows, and changes rules, people and the plan.',
      },
      { id: 'decide', label: 'Decides', text: 'Says yes or no when a run asks. Writes workflows as well.' },
      { id: 'write', label: 'Writes', text: 'Writes workflows. Somebody else has to turn them on.' },
      { id: 'look', label: 'Looks', text: 'Sees every run and the record, and changes nothing.' },
    ] satisfies [MemberRole, ...MemberRole[]],
  },
  tools: {
    text: 'Connect a tool once, and every workflow can use it.',
    label: 'Your tools',
  },
  plan: {
    now: '{plan}, {price} a month',
    free: 'Free, for as long as you like',
    next: 'The next invoice comes on 1 July. It is paid with the card that ends in 4242.',
    none: 'There is nothing to pay.',
    used: 'Runs in June',
    bills: 'Invoices',
    other: 'Another plan',
    otherText: 'It changes at once, and you pay only for the days that are left.',
    yours: 'Your plan',
    take: 'Change to {plan}',
  },
};

/** Runs in this month, how many it will be, and which workflows they belong to. */
export const RUNS = {
  used: 612,
  expected: 960,
  items: [
    { label: 'Support', value: '341' },
    { label: 'Invoices', value: '148' },
    { label: 'Late invoices', value: '71' },
    { label: 'New contacts', value: '52' },
  ],
};

export const BILLS = [
  {
    number: 'P-2206',
    date: '1 June',
    total: '$39.00',
    state: 'Paid',
    due: '1 June',
    lines: [{ text: 'Team, June', amount: '$39.00' }],
  },
  {
    number: 'P-2181',
    date: '1 May',
    total: '$45.60',
    state: 'Paid',
    due: '1 May',
    lines: [
      { text: 'Team, May', amount: '$39.00' },
      { text: '220 more runs in April', amount: '$6.60' },
    ],
  },
  {
    number: 'P-2157',
    date: '1 April',
    total: '$39.00',
    state: 'Paid',
    due: '1 April',
    lines: [{ text: 'Team, April', amount: '$39.00' }],
  },
];

/** A page that is not there, or one that broke. Both are shown as what they are: a run that stopped. */
export const LOST = {
  title: 'This run stopped at step two',
  opened: 'Somebody opened a page',
  find: 'Find the page',
  found: 'There is nothing at this address.',
  ask: 'Ask where to go',
  broke: 'Something went wrong on our side. It has been written down.',
  show: 'Show the page',
  again: 'Ask to try it again',
  try: 'Try again',
  number: 'If you write to us, say {code}.',
  label: 'What happened',
  ways: [
    { label: 'The front page', href: TO.home },
    { label: 'Your runs', href: TO.runs },
    { label: 'Pricing', href: TO.pricing },
    { label: 'Questions', href: TO.questions },
  ],
};
