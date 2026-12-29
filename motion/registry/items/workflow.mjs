/** The workflow template, Plainrun, and the parts that it is made of. */
const at = '@/components/piktly/';
const one = (names, from, body) =>
  `'use client';\n\nimport { ${names} } from '${at}${from}';\n\nexport function Example() {\n  return ${body};\n}`;
const steps = `[
  { id: 'a', title: 'When a contract is signed', state: 'done' },
  { id: 'b', title: 'Create the invoice', state: 'run' },
  { id: 'c', title: 'Send it to the customer' },
]`;
export default [
  {
    name: 'workflow-canvas',
    title: 'Workflow canvas',
    about:
      'The steps of a workflow with the lines between them, and what happens in each: it works, it waits for somebody, it is finished, it went wrong. Ways part and come together again.',
    example: one('WorkflowCanvas', 'workflow-canvas', `<WorkflowCanvas label="Invoices" steps={${steps}} />`),
  },
  {
    name: 'job-text',
    title: 'Job text',
    about:
      'A field for a job in your own words. What was understood gets a line under it, and lights up when you point at what it became.',
    example: `'use client';

import { useState } from 'react';
import { JobText } from '${at}job-text';

export function Example() {
  const [text, setText] = useState('When a contract is signed, …');
  return <JobText label="What should happen" value={text} onChange={setText} parts={[{ id: 'a', from: 0, to: 25 }]} />;
}`,
  },
  {
    name: 'workflow-writer',
    title: 'Workflow writer',
    about:
      'Write what should happen, and the words fly over and become the steps. Point at a step, and you see the words it was made of.',
    example: `'use client';

import { useState } from 'react';
import { WorkflowWriter } from '${at}workflow-writer';

/** \`read\` is yours: it finds the steps in the text, and where each of them stands. */
export function Example({ read }: { read: (text: string) => { id: string; title: string; from: number; to: number }[] }) {
  const [text, setText] = useState('');
  const steps = read(text);
  return <WorkflowWriter label="What should happen" text={text} onText={setText} steps={steps} parts={steps} />;
}`,
  },
  {
    name: 'tool-mark',
    title: 'Tool mark',
    about: 'Small signs for the tools that a workflow uses: email, chat, billing, a table, your own code.',
    example: one('ToolMark', 'tool-mark', `<ToolMark name="billing" />`),
  },
  {
    name: 'step-marks',
    title: 'Step marks',
    about: 'A whole workflow in one line of small signs. Where somebody is asked, it has a colour.',
    example: `import { StepMarks } from '${at}step-marks';
import { ToolMark } from '${at}tool-mark';

export function Example() {
  return (
    <StepMarks
      label="Invoices"
      marks={[
        { id: 'a', mark: <ToolMark name="contract" /> },
        { id: 'b', mark: <ToolMark name="person" />, ask: true },
        { id: 'c', mark: <ToolMark name="mail" /> },
      ]}
    />
  );
}`,
  },
  {
    name: 'ask-card',
    title: 'Ask card',
    about:
      'What an agent wants to do, with which data, and why it asks. Your answer stays where the question was.',
    example: one(
      'AskCard',
      'ask-card',
      `<AskCard question="Send it to the customer?" facts={[{ label: 'Amount', value: '$7,400' }]} onAnswer={(yes) => console.log(yes)} />`,
    ),
  },
  {
    name: 'run-timeline',
    title: 'Run timeline',
    about:
      'One run, step by step: when each began, how long it took, what it cost and what came of it. Long waits for people are folded, so the work stays readable.',
    example: one(
      'RunTimeline',
      'run-timeline',
      `<RunTimeline
    label="Invoice for Halden Print"
    steps={[
      { id: 'a', title: 'Create the invoice', state: 'done', start: 0, end: 900, cost: 0.002, said: 'Invoice 1042' },
      { id: 'b', title: 'Ask me', state: 'done', start: 900, end: 840900, wait: true },
      { id: 'c', title: 'Send it', state: 'done', start: 840900, end: 842000, cost: 0.002 },
    ]}
  />`,
    ),
  },
  {
    name: 'permission-table',
    title: 'Permission table',
    about:
      'What an agent may do alone, what it asks first, and what it never does. One string goes through all of the knobs, so you see at a glance how far it may go.',
    example: one(
      'PermissionTable',
      'permission-table',
      `<PermissionTable
    label="What it may do"
    rows={[
      { id: 'mail', label: 'Send email', says: { free: 'Sends by itself', ask: 'Shows you each one', never: 'Only drafts' } },
      { id: 'files', label: 'Delete files', says: { free: 'Deletes', ask: 'Asks you', never: 'Never deletes' } },
    ]}
    defaultValue={{ mail: { may: 'free' }, files: { may: 'never' } }}
  />`,
    ),
  },
  {
    name: 'spend-limit',
    title: 'Spend limit',
    about:
      'What was spent this month, where it is going, and a limit that you take and move. It says at once on which day the limit would be reached.',
    example: one(
      'SpendLimit',
      'spend-limit',
      `<SpendLimit spent={[9, 21, 30, 44, 58]} days={30} defaultLimit={500} max={600} />`,
    ),
  },
  {
    name: 'schedule-picker',
    title: 'Schedule picker',
    about:
      'When something runs, as a sentence with a week under it. Change the words or press into the week.',
    example: one(
      'SchedulePicker',
      'schedule-picker',
      `<SchedulePicker label="When it runs" defaultValue={{ every: 'week', day: 0, hour: 8, date: 1 }} />`,
    ),
  },
  {
    name: 'version-list',
    title: 'Version list',
    about: 'Everything it was before, on one line. Going back is a new version, so nothing is ever lost.',
    example: one(
      'VersionList',
      'version-list',
      `<VersionList
    label="Versions"
    versions={[
      { id: 'b', title: 'Asks from $5,000 on', who: 'Mara Lindqvist', when: 'Tuesday' },
      { id: 'a', title: 'First version', who: 'Mara Lindqvist', when: '2 June' },
    ]}
    onBack={(id) => console.log(id)}
  />`,
    ),
  },
  {
    name: 'run-list',
    title: 'Run list',
    about:
      'Everything that ran, with what waits for you and what went wrong. Look through it by state or by words.',
    example: one(
      'RunList',
      'run-list',
      `<RunList label="All runs" runs={[{ id: '1', title: 'Invoices', about: 'Halden Print', state: 'ask', said: 'Send it?', when: '09:12' }]} />`,
    ),
  },
  {
    name: 'approval-queue',
    title: 'Approval queue',
    about:
      'All questions of your agents, one after the other, each with what would be sent. Y and N answer them.',
    example: one(
      'ApprovalQueue',
      'approval-queue',
      `<ApprovalQueue
    items={[{ id: '1', question: 'Send it to the customer?', from: 'Invoices', when: '09:12', facts: [{ label: 'Amount', value: '$7,400' }] }]}
    onAnswer={(id, yes) => console.log(id, yes)}
  />`,
    ),
  },
  {
    name: 'record-log',
    title: 'Record log',
    about: 'Who did what and when, people and agents. Look through it, or take it along as a table.',
    example: one(
      'RecordLog',
      'record-log',
      `<RecordLog label="Record" entries={[{ id: '1', day: 'Today', time: '08:42', did: 'posted in #finance', where: 'Invoices' }]} />`,
    ),
  },
  {
    name: 'app-frame',
    title: 'App frame',
    about:
      'The frame of an app: its pages at the side, and at the bottom on a phone. What waits for you has a number.',
    example: one(
      'AppFrame',
      'app-frame',
      `(
    <AppFrame logo="Plainrun" here="runs" pages={[{ id: 'runs', label: 'Runs', href: '/app/runs', mark: null, waits: 3 }]}>
      <h1>Runs</h1>
    </AppFrame>
  )`,
    ),
  },
  {
    name: 'dot-ground',
    title: 'Dot ground',
    about:
      'A quiet ground of dots. When something happens on it, a wave goes through the dots from that place.',
    example: one('DotGround', 'dot-ground', `<DotGround>Your page</DotGround>`),
  },
  {
    name: 'night-button',
    title: 'Night button',
    about: 'Day and night in one small button. The sun becomes the moon with the same line.',
    example: one(
      'NightButton',
      'night-button',
      `<NightButton onChange={(night) => document.documentElement.classList.toggle('dark', night)} />`,
    ),
  },
  {
    name: 'closing-glass',
    title: 'Closing behind glass',
    about:
      'The end of a page, at night: one more thing to do, the footer, and your name in the light behind ribbed glass. A hand wipes the glass clear in front of it.',
    example: one(
      'ClosingGlass',
      'closing-glass',
      `<ClosingGlass name="Plainrun" title="What would you like to never do by hand again?" text="Write it down." foot={<p>Your footer</p>}>
      <a className="pkm-pill" data-strong href="/start">Start free</a>
    </ClosingGlass>`,
    ),
  },
  {
    name: 'week-piece',
    title: 'A week, before and now',
    about:
      'A real week in a calendar, and what became of one thing in it: it moves and shrinks to the minutes that it takes now, to scale, and the rest of the day is free.',
    example: one(
      'WeekPiece',
      'week-piece',
      `<WeekPiece
      title="Ruth’s week"
      days={['Wed', 'Thu', 'Fri']}
      before="Before"
      after="Now"
      events={[
        { id: 'visit', day: 1, from: '9:30', to: '12:30', title: 'At Halden Print' },
        { id: 'invoices', day: 2, from: '13:00', to: '16:40', title: '18 invoices', now: { day: 2, from: '11:05', to: '11:09', note: '4 minutes' } },
      ]}
    />`,
    ),
  },
  {
    name: 'customer-word',
    title: 'A customer’s word',
    about: 'One customer, in their own words and large enough to be read, and beside it what they mean.',
    example: one(
      'CustomerWord',
      'customer-word',
      `<CustomerWord label="What a customer says" name="Ruth Fenn" role="Bookkeeper, Fenn & Daughters">
      I used to lose Friday afternoon to invoices. Now they’re all out before lunch.
    </CustomerWord>`,
    ),
  },
  {
    name: 'piece',
    title: 'Piece',
    about:
      'A piece of your product for a picture: one surface with a thin edge, others behind it, and a soft end where it goes on.',
    example: one(
      'Piece',
      'piece',
      `<Piece stack fade>
      <p style={{ margin: 0, padding: 20, height: 160 }}>Invoice 1042</p>
    </Piece>`,
    ),
  },
  {
    name: 'run-map',
    title: 'Run map',
    about:
      'Where a run is: its steps on one line, the line as far as it has come, and the way around what it does not need.',
    example: one(
      'RunMap',
      'run-map',
      `<RunMap
      label="Steps"
      steps={[
        { id: 'a', label: 'Signed', state: 'done' },
        { id: 'b', label: 'Over $5k?', state: 'done' },
        { id: 'c', label: 'Ask you', state: 'ask' },
        { id: 'd', label: 'Send', state: 'idle' },
      ]}
      around={{ from: 'b', to: 'd', label: 'if it is less' }}
    />`,
    ),
  },
  {
    name: 'invoice-sheet',
    title: 'Invoice sheet',
    about: 'An invoice as it is sent: from whom, for what, how much, and what has become of it.',
    example: one(
      'InvoiceSheet',
      'invoice-sheet',
      `<InvoiceSheet from="Plainrun" number="1043" to="Halden Print" due="In 14 days" total="$7,400" state="Sent" lines={[{ text: 'Design', amount: '$2,400' }, { text: 'Printing', amount: '$5,000' }]} />`,
    ),
  },
  {
    name: 'run-window',
    title: 'Run window',
    about:
      'Your app in a window, with one run open: where it is, what came of each step, the question that it stops at, and what it works on.',
    example: one(
      'RunWindow',
      'run-window',
      `<RunWindow
      logo="Plainrun"
      here="runs"
      pages={[{ id: 'runs', label: 'Runs', href: '/runs', mark: null, count: 1 }]}
      title="Invoice for Halden Print"
      state="ask"
      status="Waits for you"
      map={{ label: 'Steps', steps: [{ id: 'a', label: 'Invoice', state: 'done' }, { id: 'b', label: 'Ask you', state: 'ask' }] }}
      steps={[
        { id: 'a', title: 'Create the invoice', said: 'Invoice 1043', time: '920 ms', state: 'done' },
        { id: 'b', title: 'Ask me', state: 'ask', more: <p>Send it to Halden Print?</p> },
      ]}
    />`,
    ),
  },
  {
    name: 'opening-window',
    title: 'Opening with a window',
    about:
      'A first screen: what it is, what to do, and the product itself under it, going on below the edge.',
    example: one(
      'OpeningWindow',
      'opening-window',
      `<OpeningWindow title="Write it down once. It runs from then on." text="It stops where you want to decide." actions={<a className="pkm-pill" data-strong href="/start">Start free</a>}>
      <img src="/app.png" alt="" />
    </OpeningWindow>`,
    ),
  },
  {
    name: 'ask-stack',
    title: 'Ask stack',
    about:
      'Questions of an agent, one on top of the other. Your answer takes the first one away, and the next is there.',
    example: one(
      'AskStack',
      'ask-stack',
      `<AskStack
      items={[
        { id: 'a', title: 'Send invoice 1042', about: 'Halden Print, due in 14 days', value: '$7,400', why: 'It is over $5,000.', mark: null },
        { id: 'b', title: 'Refund for ticket 318', about: 'Ines Duarte', value: '$120', why: 'You want to see every refund.', mark: null },
      ]}
    />`,
    ),
  },
  {
    name: 'spend-bar',
    title: 'Spend bar',
    about: 'What was used of a limit, and where it is going, in one bar.',
    example: one(
      'SpendBar',
      'spend-bar',
      `<SpendBar title="June" limit={500} used={240} expected={396} format={(value) => \`$\${value}\`} />`,
    ),
  },
  {
    name: 'tries-line',
    title: 'Tries',
    about: 'Something did not work, it waited a little longer each time, and in the end it did.',
    example: one(
      'TriesLine',
      'tries-line',
      `<TriesLine
      title="Look up Okafor Studio"
      tries={[
        { id: 'a', at: '09:12:04', text: 'No answer', wait: '30 seconds later' },
        { id: 'b', at: '09:12:34', text: 'Found', ok: true },
      ]}
    />`,
    ),
  },
  {
    name: 'line-edit',
    title: 'Line edit',
    about: 'A change to a text: what went, what came, and who is writing. Under it, what it was before.',
    example: one(
      'LineEdit',
      'line-edit',
      `<LineEdit title="Invoices" when="Tuesday" text={['Ask me ', { in: 'if it’s over $5,000', by: 'Mara' }, ', then send it.']} before={[{ id: 'a', title: 'First version', when: '2 June' }]} />`,
    ),
  },
  {
    name: 'day-bars',
    title: 'Day bars',
    about:
      'How much ran in a day, as bars of small marks. What waits and what stopped has a colour. Move over it, or use the arrow keys.',
    example: one(
      'DayBars',
      'day-bars',
      `<DayBars
      from={8}
      to={12}
      runs={[
        { id: 'a', at: 545, state: 'done' },
        { id: 'b', at: 550, state: 'done' },
        { id: 'c', at: 612, state: 'ask' },
        { id: 'd', at: 660, state: 'fail' },
      ]}
    />`,
    ),
  },
  {
    name: 'tool-ring',
    title: 'Tool ring',
    about:
      'The tools that it works with, in a circle around something that they do together. A rubber band lies around the words, and reaches for the tools that are in them. Point at a tool, and it lets go and catches others.',
    example: one(
      'ToolRing',
      'tool-ring',
      `<ToolRing
      label="Tools"
      tools={[
        { id: 'mail', name: 'Email', mark: '@', text: 'When an [invoice] is late, send a friendly [email].', uses: ['billing', 'mail'] },
        { id: 'contract', name: 'Contracts', mark: '§', text: 'When a [contract] is signed, create the [invoice] and post it in [#finance].', uses: ['contract', 'billing', 'chat'] },
        { id: 'files', name: 'Files', mark: '/', text: 'When a [file] lands in Receipts, post it in [#finance].', uses: ['files', 'chat'] },
        { id: 'billing', name: 'Billing', mark: '$', text: 'When an [invoice] is paid, tell [#finance].', uses: ['billing', 'chat'] },
        { id: 'chat', name: 'Team chat', mark: '#', text: 'When somebody asks in [#support], find the answer in our [files].', uses: ['chat', 'files'] },
      ]}
    />`,
    ),
  },
  {
    name: 'reply-piece',
    title: 'Reply piece',
    about: 'Somebody asked, and the answer is written already, with where it is from.',
    example: one(
      'ReplyPiece',
      'reply-piece',
      `<ReplyPiece who="Bram Visser" when="08:22" from="Draft by Plainrun" reply="Hello Bram, please sign out on the phone once." source="From your help pages">
      My new password doesn’t work on the phone.
    </ReplyPiece>`,
    ),
  },
  {
    name: 'report-piece',
    title: 'Report piece',
    about: 'The numbers of a week next to the week before, as they are posted.',
    example: one(
      'ReportPiece',
      'report-piece',
      `<ReportPiece title="Orders" where="#team" value="1,284" change="+12%" now={[142, 168, 181, 176, 221]} before={[150, 149, 163, 171, 178]} labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} />`,
    ),
  },
  {
    name: 'contact-piece',
    title: 'Contact piece',
    about: 'Somebody new, with what was found out about them, and where it was found.',
    example: one(
      'ContactPiece',
      'contact-piece',
      `<ContactPiece name="Ida Holm" role="Halden Print" facts={[{ label: 'Does', value: 'Books and catalogues' }]} source="Found on their website" />`,
    ),
  },
  {
    name: 'feature-tiles',
    title: 'Feature tiles',
    about: 'Tiles on twelve columns, each with a name, a sentence, and one picture that may fade out below.',
    example: `import { FeatureTile, FeatureTiles } from '@/components/piktly/feature-tiles';
import { SpendBar } from '@/components/piktly/spend-bar';

export default function Example() {
  return (
    <FeatureTiles>
      <FeatureTile span={6} title="It stays under your limit" text="You see early where it is going.">
        <SpendBar title="June" limit={500} used={240} expected={396} />
      </FeatureTile>
      <FeatureTile span={6} ground="night" title="You can look into every run" text="What it did, and when.">
        <p>Your picture</p>
      </FeatureTile>
    </FeatureTiles>
  );
}`,
  },
  {
    name: 'sheet-sign-in',
    title: 'Sheet sign-in',
    about:
      'Signing in, signing up and a new password on one sheet of paper, in front of ribbed glass. When it is right, the sheet grows until it is the page of your app.',
    example: `'use client';

import { SheetSignIn } from '${at}sheet-sign-in';
import type { AccountPage } from '${at}account-form';
import { checkCode, sendCode, setPassword, signIn, signUp } from '@/lib/auth'; // yours

export function Example({ page }: { page: AccountPage }) {
  return (
    <SheetSignIn
      page={page}
      links={{ in: '/sign-in', up: '/sign-up', forgot: '/new-password' }}
      onSignIn={signIn} // throw an Error to say what is wrong
      onSignUp={signUp}
      onForgot={sendCode}
      onCode={checkCode}
      onPassword={setPassword}
      onOpen={() => location.assign('/app')}
    />
  );
}`,
  },
  {
    name: 'ring-picker',
    title: 'Ring picker',
    about:
      'Say what you use. The tools stand in a circle, a rubber band catches every one that you press, and lets it go again.',
    example: `'use client';

import { useState } from 'react';
import { RingPicker } from '${at}ring-picker';

const TOOLS = [
  { id: 'mail', name: 'Email', mark: '@' },
  { id: 'chat', name: 'Team chat', mark: '#' },
  { id: 'files', name: 'Files', mark: '/' },
  { id: 'billing', name: 'Billing', mark: '$' },
  { id: 'contract', name: 'Contracts', mark: '§' },
];

export function Example() {
  const [tools, setTools] = useState<string[]>([]);
  return (
    <RingPicker label="Your tools" tools={TOOLS} value={tools} onChange={setTools}>
      <p>{tools.length} in use</p>
    </RingPicker>
  );
}`,
  },
  {
    name: 'member-list',
    title: 'Member list',
    about:
      'Who is in a team and what each of them may do, with one line to invite somebody. One person always keeps all the rights, and whoever loses access can get it back.',
    example: one(
      'MemberList',
      'member-list',
      `<MemberList
      label="People"
      me="a"
      members={[{ id: 'a', name: 'Mara Lindqvist', email: 'mara@example.com', role: 'all' }, { id: 'b', email: 'jonas@example.com', role: 'look', state: 'asked' }]}
      roles={[{ id: 'all', label: 'Everything', text: 'May do everything.' }, { id: 'look', label: 'Looks', text: 'Sees everything, and changes nothing.' }]}
      onInvite={(email, role) => console.log(email, role)}
      onRole={(id, role) => console.log(id, role)}
      onRemove={(id) => console.log(id)}
      onBack={(id) => console.log(id)}
    />`,
    ),
  },
  {
    name: 'connection-list',
    title: 'Connection list',
    about:
      'Which tools are connected, with whose account, and what uses them. It says when one needs you again, and before you cut one off, what will stop.',
    example: one(
      'ConnectionList',
      'connection-list',
      `<ConnectionList
      label="Your tools"
      tools={[{ id: 'mail', name: 'Email', mark: '@', state: 'on', as: 'mara@example.com', used: ['Invoices'] }, { id: 'chat', name: 'Team chat', mark: '#', state: 'lost', used: [] }]}
      onConnect={(id) => console.log(id)}
      onCut={(id) => console.log(id)}
    />`,
    ),
  },
  {
    name: 'bill-list',
    title: 'Bill list',
    about: 'Everything that was paid, one line for each. Press one, and the invoice itself lies there.',
    example: one(
      'BillList',
      'bill-list',
      `<BillList
      label="Invoices"
      from="Plainrun"
      to="Lindqvist Studio"
      bills={[{ number: '2206', date: '1 June', total: '$39.00', state: 'Paid', due: '1 June', lines: [{ text: 'Team, June', amount: '$39.00' }] }]}
    />`,
    ),
  },
  {
    name: 'two-texts',
    title: 'Two texts',
    about:
      'Terms, privacy and everything else that has to be exact. Beside every part stands what it means in plain words, and that alone is enough to read.',
    example: one(
      'TwoTexts',
      'two-texts',
      `<TwoTexts
      title="What we promise each other"
      parts={[{ id: 'end', title: 'The end', short: 'You can leave at any time.', text: ['You can close your account in the settings.'] }]}
    />`,
    ),
  },
  {
    name: 'stopped-run',
    title: 'Stopped run',
    about:
      'For a page that is not there, or one that broke. It says what was done, where it stopped, and what you can do now.',
    example: one(
      'StoppedRun',
      'stopped-run',
      `<StoppedRun
      title="This run stopped at step two"
      label="What happened"
      steps={[
        { id: 'a', title: 'Somebody opened a page', state: 'done' },
        { id: 'b', title: 'Find the page', state: 'fail', text: 'There is nothing at this address.' },
        { id: 'c', title: 'Ask where to go', state: 'ask', children: <a href="/help">Help</a> },
      ]}
    />`,
    ),
  },
  {
    name: 'landing-workflow',
    title: 'Plainrun',
    about:
      'A website, the way in, and the app behind it, for software that does work by itself: write what should happen, see the steps, answer its questions, look into every run and decide what it may do. All words are in one file, all addresses in another, and what needs your server in a third.',
    modules: ['landing-workflow', 'app-pages', 'entry-pages', 'settings-pages', 'site-pages'],
    example: `// app/page.tsx
import {
  LandingWorkflow,
  LandingWorkflowApprovals,
  LandingWorkflowBroken,
  LandingWorkflowEntry,
  LandingWorkflowFlow,
  LandingWorkflowFlows,
  LandingWorkflowJoin,
  LandingWorkflowLost,
  LandingWorkflowRules,
  LandingWorkflowRun,
  LandingWorkflowRuns,
  LandingWorkflowSettings,
  LandingWorkflowText,
  LandingWorkflowWelcome,
} from '${at}landing-workflow';

export default function Page() {
  return <LandingWorkflow />;
}

// The other pages, at the addresses in landing-workflow/places.ts
export const Runs = () => <LandingWorkflowRuns />; // app/app/runs/page.tsx
export const Run = ({ id }: { id: string }) => <LandingWorkflowRun id={id} />; // app/app/runs/[id]/page.tsx
export const Flows = () => <LandingWorkflowFlows />; // app/app/workflows/page.tsx
export const Flow = ({ id }: { id: string }) => <LandingWorkflowFlow id={id} />; // app/app/workflows/[id]/page.tsx
export const Approvals = () => <LandingWorkflowApprovals />; // app/app/approvals/page.tsx
export const Control = () => <LandingWorkflowRules />; // app/app/control/page.tsx
export const Welcome = () => <LandingWorkflowWelcome />; // app/app/welcome/page.tsx
export const Team = () => <LandingWorkflowSettings part="team" />; // app/app/settings/team/page.tsx, and you, tools, plan
export const SignIn = () => <LandingWorkflowEntry page="in" />; // app/sign-in/page.tsx
export const SignUp = () => <LandingWorkflowEntry page="up" />; // app/sign-up/page.tsx
export const NewPassword = () => <LandingWorkflowEntry page="forgot" />; // app/new-password/page.tsx
export const Join = ({ id }: { id: string }) => <LandingWorkflowJoin id={id} />; // app/join/[id]/page.tsx
export const Security = () => <LandingWorkflowText page="security" />; // app/security/page.tsx, and privacy, terms
export const Lost = () => <LandingWorkflowLost />; // app/not-found.tsx
export const Broken = ({ reset }: { reset: () => void }) => <LandingWorkflowBroken onTry={reset} />; // app/error.tsx`,
  },
];
