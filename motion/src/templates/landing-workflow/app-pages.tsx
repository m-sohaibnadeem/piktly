import { useMemo, useRef, useState } from 'react';
import { ApprovalQueue } from '../../components/approval-queue/approval-queue';
import { DotGround } from '../../backgrounds/dot-ground/dot-ground';
import { EditInPlace } from '../../components/edit-in-place/edit-in-place';
import { useNow } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { PermissionTable } from '../../components/permission-table/permission-table';
import { RecordLog } from '../../components/record-log/record-log';
import { RunList } from '../../components/run-list/run-list';
import { RunTimeline, timeText } from '../../components/run-timeline/run-timeline';
import { SchedulePicker } from '../../components/schedule-picker/schedule-picker';
import { SpendLimit } from '../../components/spend-limit/spend-limit';
import { StepMarks } from '../../components/step-marks/step-marks';
import { Switch } from '../../components/switch/switch';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import { VersionList } from '../../components/version-list/version-list';
import { putIn, type FlowPlace } from '../../components/workflow-canvas/workflow-canvas';
import { WorkflowWriter } from '../../components/workflow-writer/workflow-writer';
import { TO } from './places';
import { readSchedule, writeSchedule } from './schedule';
import { App, Head, RunButton, type AppPlace } from './shell';
import {
  again,
  answer,
  runNow,
  saveFlow,
  setFlow,
  setLimit,
  setMay,
  useStore,
  type Flow,
  type Run,
} from './store';
import { everyStep, strike, understand, writeIn } from './understand';
import { askOf, costOf, saidOf, toFlow, toMarks, toParts, toTimeline, workOf } from './views';
import { APP, BRAND, MAY, SPENT, TRY } from './words';

const cents = (cost: number) => `$${cost.toFixed(3)}`;

function Missing({
  here,
  back,
  text,
}: {
  here: AppPlace;
  back: { href: string; label: string };
  text: string;
}) {
  const ready = useStore((state) => state.ready);

  return (
    <App here={here}>
      <Head title={ready ? text : ''} back={back} />
    </App>
  );
}

/** Everything that ran, with what waits for you. */
export function LandingWorkflowRuns() {
  const runs = useStore((state) => state.runs);
  const flows = useStore((state) => state.flows);

  return (
    <App here="runs">
      <Head title={APP.runs.title} />
      <RunList
        label={APP.runs.label}
        onAgain={again}
        runs={runs.map((run) => ({
          id: run.id,
          title: flows.find((flow) => flow.id === run.flow)?.name ?? BRAND.name,
          about: run.about,
          state: run.state,
          said: saidOf(run),
          when: run.when,
          took: workOf(run) ? timeText(workOf(run)) : undefined,
          cost: costOf(run) ? cents(costOf(run)) : undefined,
          href: TO.run(run.id),
        }))}
      />
    </App>
  );
}

/** One run, while it goes on or later. */
export function LandingWorkflowRun({ id }: { id: string }) {
  const run = useStore((state) => state.runs.find((one) => one.id === id));
  const flow = useStore((state) => state.flows.find((one) => one.id === run?.flow));
  /* It stopped at a tool that is not connected. */
  const links = useStore((state) => state.links);
  const failed = run && everyStep(understand(run.text)).find((step) => run.log[step.id]?.state === 'fail');
  const cut = !!failed && !!links[failed.tool] && links[failed.tool].state !== 'on';
  const live = run?.state === 'run' || run?.state === 'ask';
  const now = useNow(live, 200);
  const back = { href: TO.runs, label: APP.run.back };
  if (!run) return <Missing here="runs" back={back} text={APP.run.missing} />;

  return (
    <App here="runs">
      <Head title={run.about} back={back}>
        {flow && (
          <a className="pkm-pill" data-small data-quiet href={TO.flow(flow.id)}>
            {APP.run.of}
          </a>
        )}
        {run.state === 'fail' && cut && (
          <a className="pkm-pill" data-small href={TO.settings('tools')}>
            {APP.run.link}
          </a>
        )}
        {run.state === 'fail' && (
          <button type="button" className="pkm-pill" data-small data-strong onClick={() => again(run.id)}>
            <Ink shape="again" size={16} still />
            {APP.run.again}
          </button>
        )}
      </Head>
      <p className="pkm-lwork-words">{run.text}</p>
      <RunTimeline
        key={run.id}
        label={APP.run.label}
        steps={toTimeline(run)}
        now={now && run.begun ? now - run.begun : undefined}
        defaultOpen={askOf(run)?.key ?? Object.keys(run.log).find((key) => run.log[key].state === 'fail')}
      />
    </App>
  );
}

/** All workflows, each as the marks of its steps. */
export function LandingWorkflowFlows() {
  const flows = useStore((state) => state.flows);

  return (
    <App here="flows">
      <Head title={APP.flows.title} />
      <ul role="list" className="pkm-lwork-flows">
        {flows.map((flow) => (
          <li key={flow.id}>
            <a href={TO.flow(flow.id)}>
              <b>{flow.name}</b>
              <span>{flow.text || TRY.empty}</span>
            </a>
            {flow.text && <StepMarks label={flow.name} marks={toMarks(flow.text)} />}
            <Switch
              aria-label={flow.name}
              checked={flow.on}
              onChange={(on) => setFlow(flow.id, { on })}
              size={26}
            />
          </li>
        ))}
      </ul>
    </App>
  );
}

/** The name of a version: the first thing that is new in it, or that is gone. */
function whatChanged(before: string, after: string) {
  const [old, now] = [before, after].map((text) => everyStep(understand(text)).map((step) => step.title));
  const more = now.find((title) => !old.includes(title));
  const less = old.find((title) => !now.includes(title));
  if (more) return APP.flow.with.replace('{step}', more);
  return less ? APP.flow.without.replace('{step}', less) : APP.flow.other;
}

function Editor({ flow, last }: { flow: Flow; last?: Run }) {
  const [text, setText] = useState(flow.text);
  const [chosen, setChosen] = useState<string | null>(null);
  const [place, setPlace] = useState<FlowPlace | null>(null);
  const [words, setWords] = useState('');
  const [started, setStarted] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const steps = useMemo(() => understand(text), [text]);
  const run = last && last.id === started && last.text === text ? last : undefined;
  const busy = run?.state === 'run' || run?.state === 'ask';
  const plan = steps[0]?.kind === 'start' ? readSchedule(steps[0].title) : null;
  const now = run && Object.entries(run.log).findLast(([, one]) => one.state !== 'run');
  const stepOf = (id: string) => everyStep(steps).find((one) => one.id === id);
  const changed = text !== flow.versions[0]?.text;

  const open = (to: FlowPlace) => {
    setWords('');
    setChosen(null);
    setPlace(to);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };

  /* A new step is written into the text: the text stays the whole truth. */
  const put = () => {
    if (!place || !words.trim()) return;
    const list = place.inside ? undefined : steps;
    const after = list ? list[Math.max(0, place.index - 1)] : stepOf(place.inside!);
    if (!after) return;
    setText(writeIn(text, steps, after, words, !!place.inside));
    setPlace(null);
  };

  const flowSteps = toFlow(steps, {
    run,
    more: (step) =>
      chosen === step.id ? (
        <div className="pkm-lwork-step">
          <p>{APP.flow.words}</p>
          <button
            type="button"
            className="pkm-pill"
            data-small
            onClick={() => {
              setText(strike(text, steps, step));
              setChosen(null);
            }}
          >
            <Ink shape="bin" size={16} still />
            {APP.flow.out}
          </button>
        </div>
      ) : undefined,
  });

  const shown = place
    ? putIn(flowSteps, place, {
        id: 'new',
        title: APP.flow.add,
        mark: <Ink shape="plus" size={18} weight={1.6} still />,
        children: (
          <form
            className="pkm-lwork-step"
            onSubmit={(event) => {
              event.preventDefault();
              put();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPlace(null);
            }}
          >
            <input
              ref={field}
              aria-label={APP.flow.add}
              placeholder="tell Jonas in the chat"
              value={words}
              onChange={(event) => setWords(event.target.value)}
            />
            <button type="submit" className="pkm-pill" data-small data-strong disabled={!words.trim()}>
              {APP.flow.put}
            </button>
            <button type="button" className="pkm-pill" data-small data-quiet onClick={() => setPlace(null)}>
              {APP.flow.never}
            </button>
          </form>
        ),
      })
    : flowSteps;

  return (
    <App here="flows">
      <Head
        back={{ href: TO.flows, label: APP.flow.back }}
        title={
          <EditInPlace
            as="h1"
            label={APP.flow.name}
            value={flow.name}
            onSave={(name) => setFlow(flow.id, { name })}
          />
        }
      >
        <Switch
          label={flow.on ? APP.flows.on : APP.flows.off}
          checked={flow.on}
          onChange={(on) => setFlow(flow.id, { on })}
          size={26}
        />
        <RunButton
          strong={false}
          run={run}
          ready={!!steps.length}
          onRun={() => {
            setPlace(null);
            setChosen(null);
            setStarted(runNow(flow.id, text));
          }}
        >
          {APP.flow.run}
        </RunButton>
        <button
          type="button"
          className="pkm-pill"
          data-small
          data-strong
          disabled={!changed || !steps.length}
          onClick={() => saveFlow(flow.id, whatChanged(flow.versions[0]?.text ?? '', text), text)}
        >
          {changed ? APP.flow.save : APP.flow.saved}
        </button>
      </Head>
      <DotGround
        className="pkm-lwork-desk"
        from={now ? `[data-step="${now[0].replace(':ask', '')}"]` : null}
        turn={now?.[1].state === 'ask'}
      >
        <WorkflowWriter
          label={TRY.label}
          placeholder={TRY.hint}
          text={text}
          onText={(next) => {
            setPlace(null);
            setText(next);
          }}
          steps={shown}
          parts={toParts(steps)}
          over={run?.state === 'done'}
          chosen={place ? null : chosen}
          onChoose={(id) => id !== 'new' && setChosen(id === chosen ? null : id)}
          canAdd={(to) => !to.inside || !stepOf(to.inside)?.paths?.[to.path].steps.length}
          onAdd={busy ? undefined : open}
          foot={
            text === '' &&
            TRY.ideas.map((idea) => (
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
            ))
          }
          beside={
            <div className="pkm-lwork-beside">
              {!steps.length && <p>{TRY.empty}</p>}
              {run?.state === 'done' && (
                <a className="pkm-lwork-link" href={TO.run(run.id)}>
                  {TRY.see}
                  <Ink shape="right" size={16} still />
                </a>
              )}
              {plan && (
                <section>
                  <h2>{APP.flow.schedule}</h2>
                  <SchedulePicker
                    label={APP.flow.schedule}
                    value={plan}
                    onChange={(next) => setText(writeSchedule(next) + text.slice(steps[0].to))}
                  />
                </section>
              )}
              {flow.versions.length > 0 && (
                <section>
                  <h2>{APP.flow.versions}</h2>
                  <VersionList
                    label={APP.flow.versions}
                    versions={flow.versions.map((version) => ({
                      ...version,
                      children: <p>{version.text}</p>,
                    }))}
                    onBack={(id) => {
                      const old = flow.versions.find((one) => one.id === id)!;
                      setText(old.text);
                      saveFlow(flow.id, `Back to “${old.title}”`, old.text);
                    }}
                  />
                </section>
              )}
            </div>
          }
        />
      </DotGround>
    </App>
  );
}

/** One workflow: its words, its steps, when it runs, and what it was before. */
export function LandingWorkflowFlow({ id }: { id: string }) {
  const flow = useStore((state) => state.flows.find((one) => one.id === id));
  const last = useStore((state) => state.runs.find((run) => run.flow === id));
  if (!flow)
    return <Missing here="flows" back={{ href: TO.flows, label: APP.flow.back }} text={APP.flow.missing} />;
  return <Editor key={flow.id} flow={flow} last={last} />;
}

/** All questions, one after the other. */
export function LandingWorkflowApprovals() {
  const runs = useStore((state) => state.runs);
  const flows = useStore((state) => state.flows);
  const items = runs.flatMap((run) => {
    const ask = askOf(run);
    if (!ask) return [];
    return [
      {
        id: run.id,
        question: ask.question.replace(/\?$/, '') === 'Send it' ? `${run.about}: send it?` : ask.question,
        from: flows.find((flow) => flow.id === run.flow)?.name ?? BRAND.name,
        when: run.when,
        facts: ask.facts,
        why: ask.why,
        children: run.preview?.split('\n\n').map((part) => <p key={part}>{part}</p>),
      },
    ];
  });

  return (
    <App here="asks">
      <Head title={APP.asks.title} />
      <ApprovalQueue items={items} onAnswer={answer} />
    </App>
  );
}

/** What it may do and spend, and everything that was done. */
export function LandingWorkflowRules() {
  const may = useStore((state) => state.may);
  const limit = useStore((state) => state.limit);
  const record = useStore((state) => state.record);

  return (
    <App here="rules">
      <Head title={APP.rules.title} />
      <p className="pkm-lwork-words">{APP.rules.text}</p>
      <div className="pkm-lwork-rules">
        <section>
          <PermissionTable label={APP.may} rows={MAY} value={may} defaultValue={may} onChange={setMay} />
        </section>
        <section>
          <SpendLimit
            spent={SPENT}
            days={30}
            limit={limit}
            defaultLimit={limit}
            onLimit={setLimit}
            min={50}
            max={600}
          />
        </section>
      </div>
      <section className="pkm-lwork-record">
        <h2>{APP.rules.record}</h2>
        <RecordLog label={APP.rules.record} entries={record} mark={<ToolMark name="agent" size={18} />} />
      </section>
    </App>
  );
}
