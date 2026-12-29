/** What all the pages know, and the runs that are going on. It lives in this tab only. */
import { useSyncExternalStore } from 'react';
import type { Member } from '../../components/member-list/member-list';
import type { PermissionValue } from '../../components/permission-table/permission-table';
import type { LogEntry } from '../../components/record-log/record-log';
import { perform, type About } from './server';
import { START } from './start';
import { understand, type JobStep } from './understand';
import { MAY, TOOLS } from './words';

export type FlowVersion = { id: string; title: string; who: string; when: string; text: string };
export type Flow = { id: string; name: string; on: boolean; text: string; versions: FlowVersion[] };

export type StepState = 'run' | 'ask' | 'done' | 'fail' | 'skip';
/** What happened at each step. A question about a permission stands in front of its step, as `id:ask`. */
export type Log = Record<
  string,
  { state: StepState; start: number; end?: number; said?: string; cost?: number; way?: number }
>;

export type Run = About & {
  id: string;
  flow: string;
  about: string;
  /** The words that it ran with. They may have been changed since. */
  text: string;
  state: 'run' | 'ask' | 'done' | 'fail';
  when: string;
  log: Log;
  /** When it began. Old runs say how long ago instead, until the page is alive. */
  begun?: number;
  ago?: number;
  /** What it wants to send. */
  preview?: string;
};

export type State = {
  /** Whether this tab has said what it knew before. The server can't know. */
  ready: boolean;
  flows: Flow[];
  runs: Run[];
  record: LogEntry[];
  may: PermissionValue;
  limit: number;
  /** Who is looking, and whether they have signed in. */
  me: { id: string; name: string; email: string };
  inside: boolean;
  /** The workflow that somebody wrote before they had an account. */
  waits?: string;
  members: Member[];
  /** The tools with an account of their own, by their kind. Those that need none are not here. */
  links: Record<string, { state: 'on' | 'off' | 'lost'; as?: string }>;
  /** Where the questions go. */
  asksBy: string;
  plan: string;
};

const KEEP = 'plainrun';
let state = START;
let alive = false;
const told = new Set<() => void>();
/** The questions that a run waits at, and who answers them. */
const waiting = new Map<string, (yes: boolean) => void>();
const going = new Set<string>();

const update = (change: (now: State) => Partial<State>) => {
  state = { ...state, ...change(state) };
  try {
    sessionStorage.setItem(KEEP, JSON.stringify(state));
  } catch {
    /* Private windows may not keep anything. */
  }
  told.forEach((tell) => tell());
};

const runOf = (id: string) => state.runs.find((run) => run.id === id);
const setRun = (id: string, change: (run: Run) => Partial<Run>) =>
  update(({ runs }) => ({ runs: runs.map((run) => (run.id === id ? { ...run, ...change(run) } : run)) }));
const setStep = (id: string, step: string, change: Partial<Log[string]>) =>
  setRun(id, ({ log }) => ({ log: { ...log, [step]: { ...log[step], ...change } } }));

const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
let count = 0;
const fresh = () => `${Date.now().toString(36)}${count++}`;

export const nameOf = (flow: string) => state.flows.find((one) => one.id === flow)?.name;

export const note = (did: string, person?: string, where?: string) =>
  update(({ record }) => ({
    record: [{ id: fresh(), day: 'Today', time: clock(), person, did, where }, ...record],
  }));

/** Goes through a run from where it is, and says in the end how it went. It can be called again after a break. */
async function carryOn(id: string) {
  if (going.has(id)) return;
  going.add(id);
  const since = () => Date.now() - (runOf(id)?.begun ?? Date.now());

  const ask = async (step: string, title: string) => {
    if (runOf(id)?.log[step]?.state === 'done') return true;
    if (runOf(id)?.log[step]?.state !== 'ask') setStep(id, step, { state: 'ask', start: since() });
    setRun(id, () => ({ state: 'ask' }));
    const yes = await new Promise<boolean>((done) => waiting.set(id, done));
    waiting.delete(id);
    setStep(id, step, { state: 'done', end: since(), said: `${state.me.name} said ${yes ? 'yes' : 'no'}` });
    setRun(id, () => ({ state: 'run' }));
    note(`said ${yes ? 'yes' : 'no'} to “${title}”`, state.me.name, nameOf(runOf(id)!.flow));
    return yes;
  };

  /** Whether it may go on. */
  const walk = async (steps: JobStep[], then: JobStep | undefined): Promise<boolean> => {
    for (const [index, step] of steps.entries()) {
      const run = runOf(id);
      if (!run) return false;
      const was = run.log[step.id];
      if (was?.state !== 'done') {
        const next = steps[index + 1] ?? then;
        if (step.kind === 'ask') {
          if (!(await ask(step.id, next?.title ?? step.title))) return false;
          continue;
        }
        /* The rules hold for every workflow, whatever its words say. */
        const rule = step.kind === 'do' ? state.may[step.tool] : undefined;
        const above = !!rule?.limit && run.amount > rule.limit;
        if (rule?.may === 'never') {
          const label = MAY.find((one) => one.id === step.tool)?.label;
          const start = since();
          setStep(id, step.id, {
            state: 'fail',
            start,
            end: start + 1,
            said: `“${label}” is set to “Never”.`,
          });
          setRun(id, () => ({ state: 'fail' }));
          return false;
        }
        const asked = Object.entries(run.log).some(
          ([key, one]) => key.startsWith('ask') && one.state === 'done',
        );
        if ((rule?.may === 'ask' || above) && !(asked && steps[index - 1]?.kind !== 'do'))
          if (!(await ask(`${step.id}:ask`, step.title))) return false;

        /* A tool that is not connected stops the run here. When it is, the run goes on from here. */
        const link = state.links[step.tool];
        if (link && link.state !== 'on') {
          const name = TOOLS.list.find((one) => one.id === step.tool)?.name;
          const start = since();
          const why = link.state === 'lost' ? 'wants you to sign in again' : 'is not connected yet';
          setStep(id, step.id, { state: 'fail', start, end: start + 1, said: `“${name}” ${why}.` });
          setRun(id, () => ({ state: 'fail' }));
          return false;
        }

        setStep(id, step.id, { state: 'run', start: since(), end: undefined, said: undefined });
        try {
          const { said, did, cost, way } = await perform(step, run);
          setStep(id, step.id, { state: 'done', end: since(), said, cost, way });
          if (did) note(did, undefined, nameOf(run.flow));
        } catch (reason) {
          const said = reason instanceof Error ? reason.message : 'Something went wrong.';
          setStep(id, step.id, { state: 'fail', end: since(), said });
          setRun(id, () => ({ state: 'fail' }));
          return false;
        }
      }
      if (step.paths) {
        const way = runOf(id)?.log[step.id]?.way ?? 0;
        if (!(await walk(step.paths[way].steps, steps[index + 1] ?? then))) return false;
      }
    }
    return true;
  };

  const run = runOf(id);
  if (run) await walk(understand(run.text), undefined);
  going.delete(id);
  if (runOf(id) && runOf(id)!.state !== 'fail') setRun(id, () => ({ state: 'done' }));
}

/** The first time that somebody looks: what this tab knew before, and the runs that were not finished. */
function wake() {
  alive = true;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEEP) ?? 'null') as State | null;
    if (kept?.flows && kept.runs && kept.record && kept.may) state = { ...START, ...kept };
  } catch {
    /* What can't be read is not used. */
  }
  const now = Date.now();
  state = {
    ...state,
    ready: true,
    runs: state.runs.map((run) => (run.begun ? run : { ...run, begun: now - (run.ago ?? 0) })),
  };
  for (const run of state.runs) if (run.state === 'run' || run.state === 'ask') void carryOn(run.id);
  told.forEach((tell) => tell());
}

const listen = (tell: () => void) => {
  told.add(tell);
  if (!alive) queueMicrotask(() => !alive && wake());
  return () => void told.delete(tell);
};

/** Something of what the pages know. It follows when that changes. */
export const useStore = <T>(pick: (state: State) => T) =>
  useSyncExternalStore(
    listen,
    () => pick(state),
    () => pick(START),
  );

/** Runs these words now. You get the id of the run. */
export function runNow(flow: string, text: string, about: Partial<Run> = {}) {
  if (!alive) wake();
  const id = fresh();
  const no = 1043 + count;
  const run: Run = {
    party: 'Halden Print',
    amount: 7400,
    about: nameOf(flow) ? `${nameOf(flow)}, started by you` : 'Tried on the website',
    ...about,
    id,
    no,
    flow,
    text,
    state: 'run',
    when: 'Now',
    log: {},
    begun: Date.now(),
  };
  update(({ runs }) => ({ runs: [run, ...runs] }));
  void carryOn(id);
  return id;
}

/** Goes on with a run that already waits for an answer, and gives the answer. */
export function goOn(run: Run, yes: boolean) {
  if (!alive) wake();
  const id = fresh();
  update(({ runs }) => ({
    runs: [{ ...run, id, when: 'Now', begun: Date.now() - (run.ago ?? 0) }, ...runs],
  }));
  void carryOn(id);
  answer(id, yes);
  return id;
}

/** Goes on where it went wrong. */
export function again(id: string) {
  const run = runOf(id);
  if (!run) return;
  const [bad] = Object.entries(run.log).find(([, one]) => one.state === 'fail') ?? [];
  const ended = Math.max(...Object.values(run.log).map((one) => one.start));
  setRun(id, ({ log }) => ({
    state: 'run',
    when: 'Now',
    begun: Date.now() - ended,
    log: Object.fromEntries(Object.entries(log).filter(([key]) => key !== bad)),
  }));
  going.delete(id);
  void carryOn(id);
}

export const answer = (id: string, yes: boolean) => waiting.get(id)?.(yes);

export const setMay = (may: PermissionValue) => {
  for (const [id, { may: now }] of Object.entries(may))
    if (now !== state.may[id].may) {
      const row = MAY.find((one) => one.id === id)!;
      note(
        `set “${row.label}” to “${{ free: 'Alone', ask: 'Asks first', never: 'Never' }[now]}”`,
        state.me.name,
      );
    }
  update(() => ({ may }));
};
export const setLimit = (limit: number) => update(() => ({ limit }));

export const setFlow = (id: string, change: Partial<Flow>) =>
  update(({ flows }) => ({ flows: flows.map((flow) => (flow.id === id ? { ...flow, ...change } : flow)) }));

/** What it is now becomes a version. */
export function saveFlow(id: string, title: string, text: string) {
  const flow = state.flows.find((one) => one.id === id);
  if (!flow) return;
  const version = { id: fresh(), title, who: state.me.name, when: `today at ${clock()}`, text };
  setFlow(id, { text, versions: [version, ...flow.versions] });
  note(`saved “${title}”`, state.me.name, flow.name);
}

export function makeFlow(text = '', name = 'New workflow') {
  if (!alive) wake();
  const id = fresh();
  update(({ flows }) => ({
    flows: [
      {
        id,
        name,
        on: false,
        text,
        versions: text
          ? [{ id: fresh(), title: 'First version', who: state.me.name, when: `today at ${clock()}`, text }]
          : [],
      },
      ...flows,
    ],
  }));
  return id;
}

/** Somebody came in: as who they were, with a new name, or as the one who was invited. */
export function enter(name?: string, email?: string, id = state.me.id) {
  const old = state.members.find((one) => one.id === id);
  const me = {
    id,
    name: name || old?.name || state.me.name,
    email: (name && email) || old?.email || state.me.email,
  };
  const before = state.me.name;
  update(({ members, flows, waits }) => ({
    inside: true,
    me,
    /* What they wrote before they had an account is theirs. */
    flows: flows.map((flow) =>
      flow.id === waits
        ? {
            ...flow,
            versions: flow.versions.map((one) => (one.who === before ? { ...one, who: me.name } : one)),
          }
        : flow,
    ),
    members: members.map((one) => (one.id === id ? { ...one, ...me, state: undefined } : one)),
  }));
}
/** Whether somebody is signed in right now, for what is done in code. */
export function insideNow() {
  if (!alive) wake();
  return state.inside;
}
export const leave = () => update(() => ({ inside: false }));

/** The workflow that waited, once. */
export function takeWaiting() {
  const { waits } = state;
  if (waits) update(() => ({ waits: undefined }));
  return waits;
}
export const letWait = (flow: string) => update(() => ({ waits: flow }));

export const setMe = (change: Partial<State['me']>) =>
  update(({ me, members }) => ({
    me: { ...me, ...change },
    members: members.map((one) => (one.id === me.id ? { ...one, ...change } : one)),
  }));

export const setAsksBy = (asksBy: string) => update(() => ({ asksBy }));
export const setPlan = (plan: string) => update(() => ({ plan }));

export const setMember = (id: string, change: Partial<Member>) =>
  update(({ members }) => ({ members: members.map((one) => (one.id === id ? { ...one, ...change } : one)) }));

export function addMember(email: string, role: string) {
  const old = state.members.find((one) => one.email === email);
  if (old) return setMember(old.id, { role, state: 'asked' });
  update(({ members }) => ({ members: [...members, { id: fresh(), email, role, state: 'asked' }] }));
}

export const setLink = (tool: string, on: boolean) =>
  update(({ links, me }) => ({
    links: { ...links, [tool]: on ? { state: 'on', as: links[tool]?.as ?? me.email } : { state: 'off' } },
  }));
