import { useEffect, useMemo, useRef, useState } from 'react';
import { AskStack } from '../../components/ask-stack/ask-stack';
import { ContactPiece } from '../../components/contact-piece/contact-piece';
import { CustomerNames } from '../../sections/customer-names/customer-names';
import { CustomerWord } from '../../sections/customer-word/customer-word';
import { DayBars } from '../../components/day-bars/day-bars';
import { DotGround } from '../../backgrounds/dot-ground/dot-ground';
import { FeatureTile, FeatureTiles } from '../../sections/feature-tiles/feature-tiles';
import { useCalm, useSeen } from '../../foundation/base';
import { Glass, type GlassHandle } from '../../backgrounds/glass/glass';
import { InvoiceSheet } from '../../components/invoice-sheet/invoice-sheet';
import { LineEdit } from '../../components/line-edit/line-edit';
import { OpeningWindow } from '../../sections/opening-window/opening-window';
import { PagePart } from '../../sections/page-part/page-part';
import { PlanFit } from '../../sections/plan-fit/plan-fit';
import { Questions } from '../../sections/questions/questions';
import { ReplyPiece } from '../../components/reply-piece/reply-piece';
import { ReportPiece } from '../../components/report-piece/report-piece';
import type { MapState } from '../../components/run-map/run-map';
import { timeText } from '../../components/run-timeline/run-timeline';
import { RunWindow } from '../../sections/run-window/run-window';
import { SpendBar } from '../../components/spend-bar/spend-bar';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import { ToolRing } from '../../components/tool-ring/tool-ring';
import { TriesLine } from '../../components/tries-line/tries-line';
import { WeekPiece } from '../../components/week-piece/week-piece';
import { WorkflowWriter } from '../../components/workflow-writer/workflow-writer';
import { Closing, Ideas } from './closing';
import { TO } from './places';
import { begin, Logo, Page } from './shell';
import { money } from './server';
import { DAY, played } from './start';
import { answer, goOn, useStore, type Run } from './store';
import { everyStep, understand } from './understand';
import { toFlow, toParts, workOf } from './views';
import {
  APP,
  BRAND,
  CONTROL,
  CUSTOMERS,
  HELP,
  PRICES,
  PROOF,
  READY,
  READY_LIST,
  SHOW,
  TOOLS,
  TRY,
  WRITE,
} from './words';

const STEPS = everyStep(understand(TRY.ideas[0].text));
/** The run as it stands when it has come to you. */
const WAITS = played(
  { ...SHOW.about, flow: 'invoices', id: 'website', state: 'ask', when: '' },
  TRY.ideas[0].text,
);

/** The same run a little earlier: this many of its steps are done, and the next one is at work. */
const earlier = (done: number): Run => ({
  ...WAITS,
  state: 'run',
  log: Object.fromEntries(
    Object.entries(WAITS.log)
      .slice(0, done + 1)
      .map(([id, one], i) => [id, i < done ? one : { state: 'run' as const, start: one.start }]),
  ),
});

/** It looks over the corner of the window, and its light goes along it. */
const LIGHT = { x: 0.88, y: 0.16 };

/** How long each step takes, in milliseconds. */
const PACE = [600, 1300, 950];

/** The product itself. A run is on its way and comes to you, and your answer takes it on. It is in the app as well. */
function Opening() {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<GlassHandle>(null);
  const calm = useCalm();
  const seen = useSeen(root, 0.2);
  /* How many of its steps are done. After the third, it is your turn. */
  const [came, setCame] = useState(1);
  useEffect(() => {
    if (!seen || came >= PACE.length) return;
    const timer = setTimeout(() => setCame(came + 1), PACE[came]);
    return () => clearTimeout(timer);
  }, [seen, came]);
  const [id, setId] = useState<string | null>(null);
  const mine = useStore((state) => state.runs.find((run) => run.id === id));
  const waits = useStore((state) => state.runs.filter((run) => run.state === 'ask').length);
  const run = mine ?? (calm || came >= PACE.length ? WAITS : earlier(came));
  const no = Object.values(run.log).some((one) => one.said?.endsWith('said no'));
  const over = run.state === 'done' || run.state === 'fail';
  const { map, states, invoice } = SHOW;
  const state = (step: string): MapState => run.log[step]?.state ?? (over ? 'skip' : 'idle');
  const reply = (yes: boolean, button: HTMLElement) => {
    /* A yes lets the wind in, from where you pressed. */
    const { x, y, width, height } = button.getBoundingClientRect();
    if (yes) scene.current?.wave({ x: x + width / 2, y: y + height / 2 });
    if (mine) answer(mine.id, yes);
    else setId(goOn(WAITS, yes));
  };

  return (
    <OpeningWindow
      title={BRAND.title}
      text={BRAND.text}
      actions={
        <>
          <a className="pkm-pill" data-strong href={TO.signUp}>
            {BRAND.start}
          </a>
          <a className="pkm-pill" href={TO.runs}>
            {BRAND.more}
          </a>
        </>
      }
    >
      <Glass ref={scene} className="pkm-lwork-scene" one={false} rib={28} tall={1.4} light={LIGHT}>
        <div ref={root}>
          <RunWindow
            logo={<Logo />}
            here="runs"
            pages={[
              {
                id: 'runs',
                label: APP.names.runs,
                href: TO.runs,
                mark: <ToolMark name="activity" size={17} />,
              },
              {
                id: 'asks',
                label: APP.names.asks,
                href: TO.approvals,
                mark: <ToolMark name="person" size={17} />,
                count: waits + Number(!mine && run.state === 'ask'),
              },
              {
                id: 'flows',
                label: APP.names.flows,
                href: TO.flows,
                mark: <ToolMark name="workflow" size={17} />,
              },
              {
                id: 'rules',
                label: APP.names.rules,
                href: TO.rules,
                mark: <ToolMark name="shield" size={17} />,
              },
            ]}
            title={SHOW.title}
            state={no ? 'skip' : run.state}
            status={no ? SHOW.no : states[run.state].replace('{time}', timeText(workOf(run)))}
            actions={
              mine && over ? (
                <>
                  <a className="pkm-pill" data-small data-quiet href={TO.run(mine.id)}>
                    {SHOW.see}
                  </a>
                  <button
                    type="button"
                    className="pkm-pill"
                    data-small
                    onClick={() => {
                      setId(null);
                      setCame(0);
                    }}
                  >
                    {SHOW.again}
                  </button>
                </>
              ) : undefined
            }
            map={{
              label: SHOW.steps,
              steps: STEPS.map((step, i) => ({ id: step.id, label: map[i], state: state(step.id) })),
              around: { from: STEPS[2].id, to: STEPS[4].id, label: SHOW.around },
            }}
            steps={STEPS.map((step) => {
              const log = run.log[step.id];
              return {
                id: step.id,
                title: step.title,
                state: state(step.id),
                said: log?.said,
                time: log?.end && timeText(log.end - log.start),
                more: log?.state === 'ask' && (
                  <div className="pkm-lwork-ask">
                    <p>
                      {SHOW.question} {SHOW.why}
                    </p>
                    <button
                      type="button"
                      className="pkm-pill"
                      data-small
                      data-strong
                      onClick={(event) => reply(true, event.currentTarget)}
                    >
                      {SHOW.yes}
                    </button>
                    <button
                      type="button"
                      className="pkm-pill"
                      data-small
                      onClick={(event) => reply(false, event.currentTarget)}
                    >
                      {SHOW.never}
                    </button>
                  </div>
                ),
              };
            })}
            paper={
              <div className="pkm-lwork-paper" data-soon={state(STEPS[1].id) !== 'done' || undefined}>
                <InvoiceSheet
                  {...invoice}
                  total={money(SHOW.about.amount)}
                  state={state(STEPS[4].id) === 'done' ? invoice.sent : undefined}
                />
              </div>
            }
          />
        </div>
      </Glass>
    </OpeningWindow>
  );
}

const { ask, spend, tries, edit, runs } = CONTROL;
const ASKS = ask.items.map((item) => ({ ...item, mark: <ToolMark name={item.mark} /> }));

/** What it can do, each with a piece of the app at the moment that matters. */
function Control() {
  return (
    <PagePart id="control" title={CONTROL.title} text={CONTROL.text}>
      <FeatureTiles>
        <FeatureTile span={7} title={ask.title} text={ask.text} ground="hatch">
          <AskStack items={ASKS} />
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
        <FeatureTile
          id="runs"
          span={12}
          title={runs.title}
          text={runs.text}
          ground="night"
          action={
            <a className="pkm-pill" data-small href={TO.runs}>
              {runs.see}
            </a>
          }
        >
          <DayBars runs={DAY} />
        </FeatureTile>
      </FeatureTiles>
    </PagePart>
  );
}

/** Makes a workflow of one that is written already, and opens it. */
function UseIt({ id, title }: { id: string; title: string }) {
  const { text, title: name } = READY_LIST.find((one) => one.id === id)!;
  return (
    <button
      type="button"
      className="pkm-pill"
      data-small
      aria-label={`${READY.use}: ${title}`}
      onClick={() => begin(text, name)}
    >
      {READY.use}
    </button>
  );
}

/** Workflows that are written already, each with what comes out of it. */
function Ready() {
  const { support, report, leads } = READY;
  return (
    <PagePart id="ready" title={READY.title} text={READY.text}>
      <FeatureTiles>
        <FeatureTile
          first
          title={support.title}
          text={support.text}
          action={<UseIt id="support" title={support.title} />}
        >
          <ReplyPiece
            who={support.who}
            when={support.when}
            from={support.from}
            reply={support.reply}
            source={support.source}
          >
            {support.said}
          </ReplyPiece>
        </FeatureTile>
        <FeatureTile
          first
          title={report.title}
          text={report.text}
          action={<UseIt id="report" title={report.title} />}
        >
          <ReportPiece {...report} title={report.name} />
        </FeatureTile>
        <FeatureTile
          first
          title={leads.title}
          text={leads.text}
          action={<UseIt id="leads" title={leads.title} />}
        >
          <ContactPiece name={leads.name} role={leads.role} facts={leads.facts} source={leads.source} />
        </FeatureTile>
      </FeatureTiles>
    </PagePart>
  );
}

const RING = TOOLS.list.map((tool) => ({ ...tool, mark: <ToolMark name={tool.id} size={22} /> }));

/** The product in one sentence. The steps come out of the words when somebody looks, and again with every other example. */
function Write() {
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.4);
  const [text, setText] = useState(WRITE.ideas[0].text);
  const steps = useMemo(() => understand(text), [text]);
  const shown = useMemo(() => (seen ? toFlow(steps) : []), [seen, steps]);

  return (
    <PagePart id="write" title={WRITE.title} text={WRITE.text}>
      <div ref={root}>
        <DotGround className="pkm-lwork-stage">
          <WorkflowWriter
            text={text}
            onText={setText}
            steps={shown}
            parts={seen ? toParts(steps) : []}
            label={TRY.label}
            placeholder={TRY.hint}
            above={<Ideas now={text} onPick={setText} />}
            foot={
              <button
                type="button"
                className="pkm-pill"
                data-strong
                data-small
                disabled={!steps.length}
                onClick={() => begin(text)}
              >
                {WRITE.use}
              </button>
            }
          />
        </DotGround>
      </div>
    </PagePart>
  );
}

/** The website: the product at work in every part of it. */
export function LandingWorkflow() {
  return (
    <Page end={(foot) => <Closing foot={foot} />}>
      <Opening />

      <CustomerNames title={CUSTOMERS.title} items={CUSTOMERS.names.map((name) => ({ name }))} />

      <Write />

      <Control />

      <CustomerWord
        label={PROOF.label}
        name={PROOF.name}
        role={PROOF.role}
        proof={
          <WeekPiece
            title={PROOF.week}
            days={PROOF.days}
            events={PROOF.events}
            before={PROOF.before}
            after={PROOF.after}
          />
        }
      >
        {PROOF.text}
      </CustomerWord>

      <Ready />

      <PagePart id="tools" title={TOOLS.title} text={TOOLS.text} className="pkm-lwork-side">
        <ToolRing
          tools={RING}
          label={TOOLS.label}
          defaultTool={TOOLS.first}
          thenTool={TOOLS.then}
          action={(text) => (
            <button type="button" className="pkm-pill" data-small onClick={() => begin(text)}>
              {TOOLS.open}
            </button>
          )}
        />
      </PagePart>

      <PagePart id="pricing" title={PRICES.title} text={PRICES.text}>
        <PlanFit
          plans={PRICES.plans}
          amounts={PRICES.amounts}
          defaultAmount={1000}
          words={PRICES.words}
          action={(plan, { best }) => (
            <a className="pkm-pill" data-strong={best || undefined} href={TO.signUp}>
              {PRICES.begin.replace('{plan}', plan.name)}
            </a>
          )}
        />
      </PagePart>

      <PagePart id="questions" title={HELP.title} text={HELP.text} className="pkm-lwork-side">
        <Questions items={HELP.items} level={3} />
      </PagePart>
    </Page>
  );
}
