/** The parts of the workflow template, each alone. The lab and the website show the same ones. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AccountPage } from '../src/components/account-form/account-form';
import { AppFrame } from '../src/sections/app-frame/app-frame';
import { ApprovalQueue } from '../src/components/approval-queue/approval-queue';
import { AskCard } from '../src/components/ask-card/ask-card';
import { AskStack } from '../src/components/ask-stack/ask-stack';
import { BillList } from '../src/components/bill-list/bill-list';
import { ClosingGlass } from '../src/sections/closing-glass/closing-glass';
import { ConnectionList } from '../src/components/connection-list/connection-list';
import { ContactPiece } from '../src/components/contact-piece/contact-piece';
import { CustomerWord } from '../src/sections/customer-word/customer-word';
import { DayBars } from '../src/components/day-bars/day-bars';
import { DotGround } from '../src/backgrounds/dot-ground/dot-ground';
import { FeatureTile, FeatureTiles } from '../src/sections/feature-tiles/feature-tiles';
import { say } from '../src/foundation/base';
import { InvoiceSheet } from '../src/components/invoice-sheet/invoice-sheet';
import { JobText } from '../src/components/job-text/job-text';
import { LEGAL } from '../src/templates/landing-workflow/legal';
import {
  checkCode,
  companySignIn,
  connect,
  money,
  newPassword,
  sendCode,
} from '../src/templates/landing-workflow/server';
import { invite, signIn, signUp } from '../src/templates/landing-workflow/server';
import { DAY } from '../src/templates/landing-workflow/start';
import { understand } from '../src/templates/landing-workflow/understand';
import { toFlow, toMarks, toParts } from '../src/templates/landing-workflow/views';
import {
  BILLS,
  BRAND,
  CLOSING,
  CONTROL,
  DOOR,
  LOST,
  MAY,
  MAY_FIRST,
} from '../src/templates/landing-workflow/words';
import {
  PROOF,
  READY,
  SETTINGS,
  SHOW,
  SPENT,
  TEAM,
  TOOLS,
  TRY,
  WRITE,
} from '../src/templates/landing-workflow/words';
import { LineEdit } from '../src/components/line-edit/line-edit';
import { MemberList, type Member } from '../src/components/member-list/member-list';
import { NightButton } from '../src/components/night-button/night-button';
import { OpeningWindow } from '../src/sections/opening-window/opening-window';
import { PermissionTable } from '../src/components/permission-table/permission-table';
import { Piece } from '../src/components/piece/piece';
import { RecordLog } from '../src/components/record-log/record-log';
import { ReplyPiece } from '../src/components/reply-piece/reply-piece';
import { ReportPiece } from '../src/components/report-piece/report-piece';
import { RingPicker } from '../src/components/ring-picker/ring-picker';
import { RunList } from '../src/components/run-list/run-list';
import { RunMap } from '../src/components/run-map/run-map';
import { RunTimeline } from '../src/components/run-timeline/run-timeline';
import { RunWindow } from '../src/sections/run-window/run-window';
import { SchedulePicker } from '../src/components/schedule-picker/schedule-picker';
import { SheetSignIn } from '../src/sections/sheet-sign-in/sheet-sign-in';
import { SpendBar } from '../src/components/spend-bar/spend-bar';
import { SpendLimit } from '../src/components/spend-limit/spend-limit';
import { StepMarks } from '../src/components/step-marks/step-marks';
import { StoppedRun, type StoppedStep } from '../src/sections/stopped-run/stopped-run';
import { ToolMark, type ToolName } from '../src/components/tool-mark/tool-mark';
import { ToolRing } from '../src/components/tool-ring/tool-ring';
import { TriesLine } from '../src/components/tries-line/tries-line';
import { TwoTexts } from '../src/sections/two-texts/two-texts';
import { VersionList } from '../src/components/version-list/version-list';
import { WeekPiece } from '../src/components/week-piece/week-piece';
import { WorkflowCanvas, type FlowState } from '../src/components/workflow-canvas/workflow-canvas';
import { WorkflowWriter } from '../src/components/workflow-writer/workflow-writer';
import './plainrun-parts.css';

const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function Ground({ size, children }: { size?: 'fit' | 'slim' | 'mid'; children: ReactNode }) {
  return (
    <div className="pkm-base pr-ground" data-size={size}>
      {children}
    </div>
  );
}
/** One section on a page of its own. Its links lead nowhere here. */
function Alone({ bare, children }: { bare?: boolean; children: ReactNode }) {
  return (
    <main
      className="pkm-base pr-ground pr-page"
      data-bare={bare || undefined}
      onClick={(event) => (event.target as Element).closest('a') && event.preventDefault()}
    >
      {children}
    </main>
  );
}

const ASK = CONTROL.ask.items;
const RING = TOOLS.list.map((tool) => ({ ...tool, mark: <ToolMark name={tool.id} size={22} /> }));

/* ---------- Writing a workflow ---------- */

const PLAN = understand(TRY.ideas[0].text);
export function WorkflowCanvasDemo() {
  const [now, setNow] = useState(0);
  const steps = useMemo(() => {
    const all = toFlow(PLAN);
    return all.map((step, i) => ({
      ...step,
      state: (i < now ? 'done' : i === now ? 'run' : 'idle') as FlowState,
    }));
  }, [now]);
  useEffect(() => {
    if (now >= PLAN.length) return;
    const timer = setTimeout(() => setNow(now + 1), 900);
    return () => clearTimeout(timer);
  }, [now]);
  return (
    <Ground size="mid">
      <WorkflowCanvas label="Invoices" steps={steps} />
      <p style={{ margin: '20px 0 0', textAlign: 'center' }}>
        <button
          type="button"
          className="pkm-pill"
          data-small
          disabled={now < PLAN.length}
          onClick={() => setNow(0)}
        >
          {TRY.again}
        </button>
      </p>
    </Ground>
  );
}
export function JobTextDemo() {
  const [text, setText] = useState(TRY.ideas[1].text);
  const steps = useMemo(() => understand(text), [text]);
  return (
    <Ground size="mid">
      <JobText
        label={TRY.label}
        placeholder={TRY.hint}
        value={text}
        onChange={setText}
        parts={toParts(steps)}
      />
    </Ground>
  );
}
export function WorkflowWriterDemo() {
  const [text, setText] = useState(WRITE.ideas[0].text);
  const steps = useMemo(() => understand(text), [text]);
  return (
    <Ground>
      <WorkflowWriter
        label={TRY.label}
        placeholder={TRY.hint}
        text={text}
        onText={setText}
        steps={toFlow(steps)}
        parts={toParts(steps)}
        foot={WRITE.ideas.map((idea) => (
          <button
            key={idea.name}
            type="button"
            className="pkm-pill"
            data-small
            data-quiet
            onClick={() => setText(idea.text)}
          >
            {idea.name}
          </button>
        ))}
      />
    </Ground>
  );
}
export function StepMarksDemo() {
  return (
    <Ground size="fit">
      <div style={{ display: 'grid', gap: 24 }}>
        {TRY.ideas.map((idea) => (
          <StepMarks key={idea.name} label={idea.name} marks={toMarks(idea.text)} />
        ))}
      </div>
    </Ground>
  );
}
export function ToolMarkDemo() {
  return (
    <Ground size="fit">
      <ul className="pr-marks">
        {TOOLS.list.map((tool) => (
          <li key={tool.id}>
            <ToolMark name={tool.id as ToolName} size={28} />
            {tool.name}
          </li>
        ))}
      </ul>
    </Ground>
  );
}
export function SchedulePickerDemo() {
  return (
    <Ground size="mid">
      <SchedulePicker label="When it runs" defaultValue={{ every: 'week', day: 0, hour: 8, date: 1 }} />
    </Ground>
  );
}
export function VersionListDemo() {
  const [list, setList] = useState([
    { id: 'c', title: 'Asks from $5,000 on', who: 'Mara Lindqvist', when: 'Tuesday' },
    { id: 'b', title: 'Posts in #finance as well', who: 'Jonas Weber', when: '9 June' },
    { id: 'a', title: 'First version', who: 'Mara Lindqvist', when: '2 June' },
  ]);
  return (
    <Ground size="slim">
      <VersionList
        label="Versions"
        versions={list}
        onBack={(id) => {
          const old = list.find((one) => one.id === id)!;
          setList([
            {
              id: `v${list.length}`,
              title: `Back to “${old.title}”`,
              who: 'Mara Lindqvist',
              when: 'Just now',
            },
            ...list,
          ]);
        }}
      />
    </Ground>
  );
}

/* ---------- Looking into runs ---------- */

const MINUTE = 60000;
export function RunTimelineDemo() {
  return (
    <Ground>
      <RunTimeline
        label={SHOW.title}
        steps={[
          { id: 'a', title: 'When a contract is signed', state: 'done', start: 0, end: 300 },
          {
            id: 'b',
            title: 'Create the invoice',
            state: 'done',
            start: 300,
            end: 1220,
            cost: 0.002,
            said: 'Invoice 1043, $7,400',
          },
          {
            id: 'c',
            title: 'Ask me',
            state: 'done',
            start: 1220,
            end: 14 * MINUTE,
            wait: true,
            said: 'Mara Lindqvist said yes',
          },
          {
            id: 'd',
            title: 'Send it to the customer',
            state: 'done',
            start: 14 * MINUTE,
            end: 14 * MINUTE + 980,
            cost: 0.002,
            said: 'To ida@haldenprint.example',
          },
        ]}
      />
    </Ground>
  );
}
const MAP = SHOW.map.map((label, i) => ({ id: String(i), label }));
export function RunMapDemo() {
  const [now, setNow] = useState(3);
  return (
    <Ground size="mid">
      <RunMap
        label={SHOW.steps}
        around={{ from: '2', to: '4', label: SHOW.around }}
        steps={MAP.map((step, i) => ({
          ...step,
          state: i < now ? 'done' : i === now ? (i === 3 ? 'ask' : 'run') : 'idle',
        }))}
      />
      <p style={{ margin: '28px 0 0', textAlign: 'center' }}>
        <button
          type="button"
          className="pkm-pill"
          data-small
          onClick={() => setNow(now >= MAP.length ? 0 : now + 1)}
        >
          {now >= MAP.length ? TRY.again : 'Next step'}
        </button>
      </p>
    </Ground>
  );
}
export function RunListDemo() {
  const [again, setAgain] = useState(false);
  return (
    <Ground>
      <RunList
        label="All runs"
        onAgain={() => setAgain(true)}
        runs={[
          {
            id: 'a',
            title: 'Invoices',
            about: 'Invoice for Halden Print',
            state: 'ask',
            said: 'Send it?',
            when: '09:12',
          },
          again
            ? {
                id: 'b',
                title: 'New contacts',
                about: 'Okafor Studio wants to talk',
                state: 'run',
                when: 'Just now',
              }
            : {
                id: 'b',
                title: 'New contacts',
                about: 'Okafor Studio wants to talk',
                state: 'fail',
                said: 'The customer list wants a new sign-in',
                when: '08:51',
                took: '11 s',
              },
          {
            id: 'c',
            title: 'Invoices',
            about: 'Invoice for Tilde Health',
            state: 'done',
            said: 'Posted in #finance',
            when: '08:40',
            took: '4.1 s',
            cost: '$0.009',
          },
          {
            id: 'd',
            title: 'Support',
            about: 'Ticket 317, a new password',
            state: 'done',
            said: 'Sent',
            when: '08:22',
            took: '5.3 s',
            cost: '$0.021',
          },
        ]}
      />
    </Ground>
  );
}
export function DayBarsDemo() {
  return (
    <Ground>
      <DayBars runs={DAY} />
    </Ground>
  );
}
export function TriesLineDemo() {
  return (
    <Ground size="slim">
      <TriesLine title={CONTROL.tries.name} tries={CONTROL.tries.list} />
    </Ground>
  );
}
export function RecordLogDemo() {
  return (
    <Ground>
      <RecordLog
        label="Record"
        mark={<ToolMark name="agent" size={18} />}
        entries={[
          {
            id: 'a',
            day: 'Today',
            time: '09:14',
            person: 'Mara Lindqvist',
            did: 'said yes to invoice 1042',
            where: 'Invoices',
          },
          { id: 'b', day: 'Today', time: '08:42', did: 'posted in #finance', where: 'Invoices' },
          { id: 'c', day: 'Today', time: '08:22', did: 'drafted a reply to Bram Visser', where: 'Support' },
          {
            id: 'd',
            day: 'Yesterday',
            time: '17:05',
            person: 'Jonas Weber',
            did: 'set the limit to $500',
            where: 'Control',
          },
        ]}
      />
    </Ground>
  );
}

/* ---------- Being asked, and setting limits ---------- */

export function AskCardDemo() {
  const [round, setRound] = useState(0);
  return (
    <Ground size="slim">
      <AskCard
        key={round}
        question="Send it to the customer?"
        facts={[
          { label: 'For', value: 'Halden Print' },
          { label: 'Amount', value: '$7,400' },
        ]}
        why={SHOW.why}
        onAnswer={() => void later(2600).then(() => setRound(round + 1))}
      />
    </Ground>
  );
}
export function AskStackDemo() {
  return (
    <Ground size="slim">
      <AskStack items={ASK.map((item) => ({ ...item, mark: <ToolMark name={item.mark} /> }))} />
    </Ground>
  );
}
export function ApprovalQueueDemo() {
  const [left, setLeft] = useState(ASK.map((one) => one.id));
  return (
    <Ground>
      <ApprovalQueue
        items={ASK.filter((one) => left.includes(one.id)).map((one) => ({
          id: one.id,
          question: `${one.title}?`,
          from: one.about,
          when: '09:12',
          why: one.why,
          facts: [{ label: 'Amount', value: one.value }],
        }))}
        onAnswer={(id) => setLeft((all) => all.filter((one) => one !== id))}
      />
      {!left.length && (
        <p style={{ textAlign: 'center' }}>
          <button
            type="button"
            className="pkm-pill"
            data-small
            onClick={() => setLeft(ASK.map((one) => one.id))}
          >
            Ask me again
          </button>
        </p>
      )}
    </Ground>
  );
}
export function PermissionTableDemo() {
  return (
    <Ground size="mid">
      <PermissionTable label="What it may do" rows={MAY} defaultValue={MAY_FIRST} />
    </Ground>
  );
}
export function SpendLimitDemo() {
  return (
    <Ground size="mid">
      <SpendLimit spent={SPENT} days={30} defaultLimit={500} min={50} max={600} />
    </Ground>
  );
}
export function SpendBarDemo() {
  const { spend } = CONTROL;
  return (
    <Ground size="slim">
      <SpendBar
        whole
        title={spend.name}
        limit={spend.limit}
        used={spend.used}
        expected={spend.expected}
        items={spend.items}
        format={money}
      />
    </Ground>
  );
}

/* ---------- What comes out of the work ---------- */

export function InvoiceSheetDemo() {
  const { invoice } = SHOW;
  return (
    <Ground size="slim">
      <InvoiceSheet {...invoice} total="$7,400" state={invoice.sent} />
    </Ground>
  );
}
export function ReplyPieceDemo() {
  const { support } = READY;
  return (
    <Ground size="slim">
      <ReplyPiece
        who={support.who}
        when={support.when}
        from={support.from}
        reply={support.reply}
        source={support.source}
      >
        {support.said}
      </ReplyPiece>
    </Ground>
  );
}
export function ReportPieceDemo() {
  const { report } = READY;
  return (
    <Ground size="slim">
      <ReportPiece
        title={report.name}
        where={report.where}
        value={report.value}
        change={report.change}
        now={report.now}
        before={report.before}
        labels={report.labels}
      />
    </Ground>
  );
}
export function ContactPieceDemo() {
  const { leads } = READY;
  return (
    <Ground size="slim">
      <ContactPiece name={leads.name} role={leads.role} facts={leads.facts} source={leads.source} />
    </Ground>
  );
}
export function LineEditDemo() {
  const { edit } = CONTROL;
  return (
    <Ground size="mid">
      <LineEdit title={edit.name} when={edit.when} text={edit.pieces} before={edit.before} />
    </Ground>
  );
}
export function WeekPieceDemo() {
  return (
    <Ground>
      <WeekPiece
        title={PROOF.week}
        days={PROOF.days}
        events={PROOF.events}
        before={PROOF.before}
        after={PROOF.after}
      />
    </Ground>
  );
}
export function PieceDemo() {
  return (
    <Ground size="slim">
      <Piece stack fade>
        <p className="pr-line">Hello Ida,</p>
        <p className="pr-line">
          thank you for signing. Here is the invoice for the first year, $7,400. It is due in 14 days.
        </p>
        <p className="pr-line">If something is not right, just answer this email.</p>
      </Piece>
    </Ground>
  );
}

/* ---------- Tools, people and money ---------- */

export function ToolRingDemo() {
  return (
    <Ground>
      <ToolRing label={TOOLS.label} tools={RING} defaultTool={TOOLS.first} />
    </Ground>
  );
}
export function RingPickerDemo() {
  const [tools, setTools] = useState<string[]>(['mail', 'files', 'sheet', 'web', 'chat']);
  const jobs = TOOLS.list.filter((job) => job.uses.every((one) => tools.includes(one))).length;
  return (
    <Ground>
      <RingPicker label={TOOLS.label} tools={RING} value={tools} onChange={setTools}>
        <p role="status">
          {tools.length
            ? say(jobs === 1 ? '{n} job is ready.' : '{n} jobs are ready.', { n: jobs })
            : 'Press the tools that you use.'}
        </p>
      </RingPicker>
    </Ground>
  );
}
type Link = { state: 'on' | 'lost' | 'off'; as?: string; used: string[] };
export function ConnectionListDemo() {
  const [links, setLinks] = useState<Record<string, Link>>({
    mail: { state: 'on', as: 'mara@lindqvist.example', used: ['Invoices', 'Support'] },
    customers: { state: 'lost', used: ['New contacts'] },
    calendar: { state: 'off', used: [] },
  });
  const set = (id: string, state: Link['state']) =>
    setLinks((all) => ({ ...all, [id]: { ...all[id], state, as: 'mara@lindqvist.example' } }));
  return (
    <Ground size="mid">
      <ConnectionList
        label={SETTINGS.tools.label}
        tools={Object.entries(links).map(([id, link]) => ({
          ...link,
          id,
          name: TOOLS.list.find((tool) => tool.id === id)!.name,
          mark: <ToolMark name={id as ToolName} size={24} />,
        }))}
        onConnect={async (id) => {
          await connect(id);
          set(id, 'on');
        }}
        onCut={(id) => set(id, 'off')}
      />
    </Ground>
  );
}
export function MemberListDemo() {
  const { team } = SETTINGS;
  const [members, setMembers] = useState<Member[]>([
    { id: 'mara', name: 'Mara Lindqvist', email: 'mara@lindqvist.example', role: team.roles[0].id },
    { id: 'jonas', name: 'Jonas Weber', email: 'jonas@lindqvist.example', role: team.roles[1].id },
    { id: 'peter', email: 'peter@lindqvist.example', role: team.roles[1].id, state: 'asked' },
  ]);
  const change = (id: string, to: Partial<Member>) =>
    setMembers((all) => all.map((one) => (one.id === id ? { ...one, ...to } : one)));
  return (
    <Ground size="mid">
      <MemberList
        label={team.label}
        me="mara"
        members={members}
        roles={team.roles}
        onRole={(id, role) => change(id, { role })}
        onRemove={(id) => change(id, { state: 'out' })}
        onBack={(id) => change(id, { state: undefined })}
        onInvite={async (email, role) => {
          await invite(email, role);
          setMembers((all) => [...all, { id: email, email, role, state: 'asked' }]);
        }}
      />
    </Ground>
  );
}
export function BillListDemo() {
  return (
    <Ground size="mid">
      <BillList label="Invoices" from={BRAND.name} to={TEAM} bills={BILLS} />
    </Ground>
  );
}
export function NightButtonDemo() {
  const [night, setNight] = useState(false);
  return (
    <Ground size="fit">
      <NightButton night={night} onChange={setNight} />
    </Ground>
  );
}

/* ---------- Sections ---------- */

const PAGES = [
  { id: 'runs', label: 'Runs', href: '#runs', mark: <ToolMark name="activity" size={19} /> },
  { id: 'asks', label: 'Approvals', href: '#asks', mark: <ToolMark name="person" size={19} />, waits: 3 },
  { id: 'flows', label: 'Workflows', href: '#flows', mark: <ToolMark name="workflow" size={19} /> },
];
export function AppFrameDemo() {
  return (
    <div className="pkm-base pr-ground pr-page" data-bare="">
      <AppFrame logo={<b>{BRAND.name}</b>} here="runs" pages={PAGES}>
        <h1 style={{ margin: '0 0 24px', fontSize: 34, lineHeight: 1.1, letterSpacing: '-.035em' }}>Runs</h1>
        <RunListDemo />
      </AppFrame>
    </div>
  );
}
function Shown() {
  const [yes, setYes] = useState<boolean>();
  const over = yes !== undefined;
  return (
    <RunWindow
      logo={<b>{BRAND.name}</b>}
      here="runs"
      pages={PAGES.map(({ waits, ...page }) => ({ ...page, count: over ? undefined : waits }))}
      title={SHOW.title}
      state={over ? (yes ? 'done' : 'skip') : 'ask'}
      status={over ? (yes ? 'Done in 3.8 s' : SHOW.no) : SHOW.states.ask}
      map={{
        label: SHOW.steps,
        steps: MAP.map((step, i) => ({
          ...step,
          state: i < 3 ? 'done' : over ? (yes ? 'done' : 'skip') : i === 3 ? 'ask' : 'idle',
        })),
        around: { from: '2', to: '4', label: SHOW.around },
      }}
      steps={[
        { id: 'a', title: 'When a contract is signed', state: 'done', said: 'By Ida Holm', time: '300 ms' },
        { id: 'b', title: 'Create the invoice', state: 'done', said: 'Invoice 1043', time: '920 ms' },
        {
          id: 'c',
          title: 'Ask me',
          state: over ? 'done' : 'ask',
          said: over ? `You said ${yes ? 'yes' : 'no'}` : undefined,
          more: !over && (
            <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, margin: '8px 0 0' }}>
              <span style={{ flexBasis: '100%' }}>{SHOW.question}</span>
              <button type="button" className="pkm-pill" data-small data-strong onClick={() => setYes(true)}>
                {SHOW.yes}
              </button>
              <button type="button" className="pkm-pill" data-small onClick={() => setYes(false)}>
                {SHOW.never}
              </button>
            </p>
          ),
        },
        { id: 'd', title: 'Send it to the customer', state: over ? (yes ? 'done' : 'skip') : 'idle' },
      ]}
    />
  );
}
export function RunWindowDemo() {
  return (
    <Alone>
      <Shown />
    </Alone>
  );
}
export function OpeningWindowDemo() {
  return (
    <Alone bare>
      <OpeningWindow
        title={BRAND.title}
        text={BRAND.text}
        actions={
          <>
            <a className="pkm-pill" data-strong href="#start">
              {BRAND.start}
            </a>
            <a className="pkm-pill" href="#app">
              {BRAND.more}
            </a>
          </>
        }
      >
        <Shown />
      </OpeningWindow>
    </Alone>
  );
}
export function FeatureTilesDemo() {
  const { ask, spend, tries, edit } = CONTROL;
  return (
    <Alone>
      <FeatureTiles>
        <FeatureTile span={7} title={ask.title} text={ask.text} ground="hatch">
          <AskStackDemo />
        </FeatureTile>
        <FeatureTile span={5} title={spend.title} text={spend.text}>
          <SpendBar
            title={spend.name}
            limit={spend.limit}
            used={spend.used}
            expected={spend.expected}
            items={spend.items}
            format={money}
          />
        </FeatureTile>
        <FeatureTile span={5} title={tries.title} text={tries.text}>
          <TriesLine title={tries.name} tries={tries.list} />
        </FeatureTile>
        <FeatureTile span={7} title={edit.title} text={edit.text}>
          <LineEdit title={edit.name} when={edit.when} text={edit.pieces} before={edit.before} />
        </FeatureTile>
      </FeatureTiles>
    </Alone>
  );
}
export function CustomerWordDemo() {
  return (
    <Alone>
      <CustomerWord label={PROOF.label} name={PROOF.name} role={PROOF.role} proof={<WeekPieceDemo />}>
        {PROOF.text}
      </CustomerWord>
    </Alone>
  );
}
export function ClosingGlassDemo() {
  const [text, setText] = useState('');
  return (
    <Alone bare>
      <ClosingGlass
        name={BRAND.name}
        title={CLOSING.title}
        text={CLOSING.text}
        foot={
          <div className="pr-foot">
            <p>{BRAND.name} is a made-up company.</p>
            <p>
              <a href="#security">Security</a> · <a href="#privacy">Privacy</a> · <a href="#terms">Terms</a>
            </p>
          </div>
        }
      >
        <JobText
          label={CLOSING.label}
          placeholder={TRY.hint}
          value={text}
          onChange={setText}
          parts={toParts(understand(text))}
        >
          <button type="button" className="pkm-pill" data-strong data-small>
            {CLOSING.go}
          </button>
        </JobText>
      </ClosingGlass>
    </Alone>
  );
}
export function SheetSignInDemo() {
  const [page, setPage] = useState<AccountPage>('in');
  const [round, setRound] = useState(0);
  return (
    <div
      className="pkm-base pr-ground pr-page"
      data-bare=""
      onClickCapture={(event) => {
        const to = (event.target as Element).closest('a')?.getAttribute('href');
        if (!to) return;
        event.preventDefault();
        if (to === '#in' || to === '#up' || to === '#forgot') setPage(to.slice(1) as AccountPage);
      }}
    >
      <SheetSignIn
        key={round}
        page={page}
        links={{ in: '#in', up: '#up', forgot: '#forgot' }}
        onSignIn={signIn}
        onSignUp={signUp}
        onForgot={sendCode}
        onCode={checkCode}
        onPassword={newPassword}
        others={[{ label: DOOR.company, onPress: companySignIn }]}
        note={DOOR.note}
        onOpen={() =>
          void later(900).then(() => {
            setPage('in');
            setRound(round + 1);
          })
        }
      />
    </div>
  );
}
export function TwoTextsDemo() {
  return (
    <Alone>
      <TwoTexts {...LEGAL.terms} />
    </Alone>
  );
}
const STOPPED: StoppedStep[] = [
  { id: 'open', title: LOST.opened, state: 'done', text: '/pricng' },
  { id: 'find', title: LOST.find, state: 'fail', text: LOST.found },
  {
    id: 'ask',
    title: LOST.ask,
    state: 'ask',
    children: (
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {LOST.ways.map((way) => (
          <a key={way.label} className="pkm-pill" data-small href="#way">
            {way.label}
          </a>
        ))}
      </p>
    ),
  },
];
export function StoppedRunDemo() {
  return (
    <Alone>
      <StoppedRun title={LOST.title} label={LOST.label} steps={STOPPED} />
    </Alone>
  );
}
export function DotGroundDemo() {
  const [now, setNow] = useState<string | null>(null);
  return (
    <main className="pkm-base pr-ground">
      <DotGround from={now}>
        <div className="pr-dots">
          <h2>Something happened here</h2>
          <p>A wave goes through the dots from the place where it did.</p>
          <p style={{ display: 'flex', gap: 10 }}>
            {['Create', 'Ask', 'Send'].map((name, i) => (
              <button
                key={name}
                id={`dot-${i}`}
                type="button"
                className="pkm-pill"
                onClick={() => setNow(`#dot-${i}`)}
              >
                {name}
              </button>
            ))}
          </p>
        </div>
      </DotGround>
    </main>
  );
}
