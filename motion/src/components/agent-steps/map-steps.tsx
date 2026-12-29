import { useState, type ReactNode } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { hostOf, webLink } from '../../foundation/link';
import { without } from '../../foundation/base';
import type { Step } from './agent-steps';
import { StepAsk, StepFinds, StepTasks, type Task } from './parts';

/**
 * Turns what an agent sends into steps, whatever tools it has. Reads the `parts` of an AI SDK message
 * (UIMessage). Any other stream works if you give it the same shape.
 */
export type Part = { type: string } & Partial<{
  text: string;
  state: string;
  toolCallId: string;
  toolName: string;
  preliminary: boolean;
  input: unknown;
  output: unknown;
  errorText: string;
  title: string;
  approval: Call['approval'];
  sourceId: string;
  url: string;
}>;

/**
 * What your tool takes and gives back. Only you know its type, so you write it down:
 * `doing: (input: { path: string }) => ...`.
 */
type Yours = never;

export type Call = {
  id: string;
  name: string;
  state: string;
  /** The output is not final yet. */
  preliminary?: boolean;
  input: unknown;
  output: unknown;
  error?: string;
  title?: string;
  approval?: {
    id: string;
    approved?: boolean;
    requestReason?: string;
    reason?: string;
    isAutomatic?: boolean;
  };
};

export type ToolLook = {
  shape?: Step['shape'];
  /** While it happens: "Reading the code". */
  doing?: string | ((input: Yours) => string);
  /** Afterwards: "Read 604 lines". Only asked once the output is there. */
  done?: string | ((input: Yours, output: Yours) => string);
  /** The quiet words after the label. */
  detail?: (input: Yours, output: Yours) => string | undefined;
  /** What to show inside the step. */
  show?: (call: Call) => ReactNode;
  /**
   * Words for several calls in a row: ["Reading 3 files", "Read 3 files"]. `false` keeps every call its own
   * step.
   */
  many?: false | ((calls: Call[]) => [doing: string, done: string]);
  /** The question, when it needs permission. */
  ask?: {
    question?: string | ((input: Yours) => string);
    why?: string | ((input: Yours) => ReactNode);
    yes?: string;
    no?: string;
  };
  /** It ran, but the result is bad: give the words for it. */
  failed?: (output: Yours) => string | undefined;
  /** Leave it out of the list. */
  hide?: boolean;
};

export type PlanItem = {
  id: string;
  label: string;
  doing?: string;
  status: 'waiting' | 'active' | 'done' | 'skipped';
};

export type MapOptions = {
  running: boolean;
  /** The person pressed stop, or the connection was lost. */
  stopped?: boolean;
  tools?: Record<string, ToolLook>;
  /** Answer to a question. With the AI SDK: addToolApprovalResponse({ id, approved }). */
  onAnswer?: (approvalId: string, yes: boolean) => void;
  /** Reads a plan out of a call, or returns nothing if the call is not a plan. */
  plan?: (call: Call) => PlanItem[] | undefined;
  /** A text longer than this is taken to be the answer, even while the agent is still running. */
  sure?: number;
};

export type Mapped = {
  steps: Step[];
  /** The text after the last step: the answer itself. */
  answer: string;
  /** It is writing, after the last step. Give this to AgentSteps. */
  writing: boolean;
  sources: { id: string; title: string; url: string }[];
};

/* ---------- words ---------- */
const PAST: Record<string, string> = {
  read: 'read',
  write: 'wrote',
  run: 'ran',
  get: 'got',
  find: 'looked for',
  send: 'sent',
  buy: 'bought',
  make: 'made',
  build: 'built',
  set: 'set',
  put: 'put',
  think: 'thought',
  take: 'took',
  draw: 'drew',
  cut: 'cut',
  pay: 'paid',
  do: 'did',
  submit: 'submitted',
  choose: 'chose',
};

const SHAPE: [NonNullable<Step['shape']>, string][] = [
  ['search', 'search find look lookup grep glob query explore discover browse list scan locate'],
  [
    'page',
    'read get fetch load open view cat retrieve download check inspect describe summarize summarise parse extract',
  ],
  [
    'pencil',
    'write edit create update save apply patch add insert generate draft rename move replace delete remove cancel send post publish share book reserve order buy pay make set put submit draw design translate schedule',
  ],
  [
    'wave',
    'run execute exec test build install deploy start stop call compute calculate verify validate compare analyze analyse convert render transcribe',
  ],
];

const VERBS = new Map(
  SHAPE.flatMap(([shape, words]) => words.split(' ').map((word) => [word, shape] as const)),
);

const ing = (value: string) =>
  value === 'find'
    ? 'looking for'
    : value === 'lookup'
      ? 'looking up'
      : /(?:^|[^aeiou])[aeiou][bdgmnpt]$/.test(value) && !/(open|edit|render|visit|en)$/.test(value)
        ? value + value.at(-1) + 'ing'
        : /[^eoy]e$/.test(value)
          ? value.slice(0, -1) + 'ing'
          : value + 'ing';

const past = (value: string) =>
  PAST[value] ??
  (value === 'lookup'
    ? 'looked up'
    : /e$/.test(value)
      ? value + 'd'
      : /[^aeiou]y$/.test(value)
        ? value.slice(0, -1) + 'ied'
        : /^(grep|plan|stop|scan|get|cut|glob|submit)$/.test(value)
          ? value + value.at(-1) + 'ed'
          : value + 'ed');

const big = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const plural = (text: string) =>
  /(s|x|ch|sh)$/.test(text)
    ? /(ss|x|ch|sh)$/.test(text)
      ? text + 'es'
      : text
    : /[^aeiou]y$/.test(text)
      ? text.slice(0, -1) + 'ies'
      : text + 's';

const THE: Record<string, string> = {
  web: 'the web',
  internet: 'the web',
  code: 'the code',
  codebase: 'the code',
  docs: 'the docs',
  documentation: 'the docs',
  database: 'the database',
  db: 'the database',
  calendar: 'the calendar',
  weather: 'the weather',
  email: 'the email',
  tests: 'the tests',
  files: 'the files',
};

/** "mcp__github__create_issue" or "searchFlights" → what to call it, now and afterwards. */
export function wordsFor(name: string): {
  shape?: Step['shape'];
  ask: string;
  doing: string;
  done: string;
  many: (n: number) => [string, string];
} {
  const words = name
    .replace(/^mcp__.*?__/, '')
    .replace(/^.*[./:]/, '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word && word !== 'tool');

  if (/^(bash|shell|terminal|command)$/.test(words.join(' ')))
    return {
      shape: 'wave',
      ask: 'Run a command',
      doing: 'Running a command',
      done: 'Ran a command',
      many: (count) => [`Running ${count} commands`, `Ran ${count} commands`],
    };

  let verb = words[0];
  let rest = words.slice(1);

  if (!VERBS.has(verb) && VERBS.has(words.at(-1)!)) {
    verb = words.at(-1)!;
    rest = words.slice(0, -1);
  }

  if (!VERBS.has(verb)) {
    const what = words.join(' ') || 'a tool';

    return {
      ask: 'Use ' + what,
      doing: 'Using ' + what,
      done: 'Used ' + what,
      many: (count) => [`Using ${what}, ${count} times`, `Used ${what}, ${count} times`],
    };
  }

  verb = { cat: 'read', exec: 'run' }[verb] ?? verb;
  const what = rest.join(' ');
  const one = what && !/s$|^(for|to|in|on|up|into|with|by|from|all|my|the|a|an)\b/.test(what);

  const value =
    THE[what] ??
    (one
      ? (/^(find|create|add|book|reserve|generate|draft|make|insert|order|buy|schedule|send)$/.test(verb)
          ? /^[aeio]/.test(what)
            ? 'an '
            : 'a '
          : 'the ') + what
      : what);

  const say = (entry: string, word: string) => big(word ? `${entry} ${word}` : entry);

  return {
    shape: VERBS.get(verb),
    ask: say(verb === 'find' ? 'look for' : verb, value),
    doing: say(ing(verb), value),
    done: say(past(verb), value),
    many: (count) => {
      if (VERBS.get(verb) === 'search')
        return [
          say(ing(verb), value) + `, ${count} searches`,
          say(past(verb), value) + `, ${count} searches`,
        ];

      const word = THE[what] ? value : what ? `${count} ${plural(what)}` : `${count} times`;
      return [say(ing(verb), word), say(past(verb), word)];
    },
  };
}

/** "Planning the route" → "Planned the route". Left alone if the first word is not one we know. */
const DID = new Map(
  [...VERBS.keys(), 'plan', 'think', 'consider', 'decide', 'choose', 'weigh', 'review', 'figure', 'look'].map(
    (value) => [ing(value), past(value)],
  ),
);

const inPast = (text: string) => {
  const [first, ...rest] = text.split(' ');
  const did = DID.get(first.toLowerCase());
  return did ? big([did, ...rest].join(' ')) : text;
};

const HINTS = [
  'query',
  'q',
  'search',
  'pattern',
  'path',
  'file_path',
  'filePath',
  'filename',
  'file',
  'url',
  'city',
  'location',
  'place',
  'to',
  'title',
  'name',
  'subject',
  'command',
  'topic',
];

type Fields = Record<string, unknown>;

const isRecord = (value: unknown): value is Fields => !!value && typeof value === 'object';

/** The first of these fields that holds a list. */
const listIn = (value: unknown, names: string[]): unknown[] | undefined =>
  isRecord(value) ? names.map((name) => value[name]).find(Array.isArray) : undefined;

/** The first of these fields that has something in it. A plain text is taken as it is. */
const textIn = (value: unknown, names: string[]) =>
  isRecord(value) ? names.map((name) => value[name]).find((field) => field != null) : value;

/** The one thing in the input that says which file, which place, which search. */
export function hint(input: unknown): string | undefined {
  if (typeof input === 'string') return input.slice(0, 80);
  if (!isRecord(input)) return;

  for (const key of HINTS) {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim()) continue;
    if (/^https?:/.test(value)) return hostOf(value);
    return (/path|file/i.test(key) ? value.split('/').filter(Boolean).at(-1)! : value).trim().slice(0, 80);
  }
}

/** A list of things in the output, if it plainly is one. */
function findings(output: unknown): { name: string; note?: string; href?: string }[] | undefined {
  const list = Array.isArray(output)
    ? (output as unknown[])
    : listIn(output, ['results', 'items', 'files', 'matches', 'documents']);

  if (!list) return;
  const seen = new Set<string>();
  const out = [];

  for (const reason of list) {
    const name = textIn(reason, ['title', 'name', 'path', 'filename']);
    if (typeof name !== 'string') return;
    if (seen.has(name)) continue;
    seen.add(name);
    const href = isRecord(reason) && typeof reason.url === 'string' ? webLink(reason.url) : undefined;
    out.push({ name, href, note: href && hostOf(href) });
  }

  return out;
}

/* ---------- plans ---------- */
const STATUS: Record<string, PlanItem['status']> = {
  pending: 'waiting',
  todo: 'waiting',
  waiting: 'waiting',
  in_progress: 'active',
  'in-progress': 'active',
  active: 'active',
  running: 'active',
  completed: 'done',
  complete: 'done',
  done: 'done',
  cancelled: 'skipped',
  canceled: 'skipped',
  skipped: 'skipped',
};

/** Understands the usual to-do tools: todo_write, update_plan, write_todos, set_plan. */
export function usualPlan(call: Call): PlanItem[] | undefined {
  if (!/(^|_)(todos?|plan)(_|$)/.test(call.name.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase())) return;

  const list = listIn(call.input, ['todos', 'plan', 'steps', 'items', 'tasks']);

  if (!list) return [];

  return list.flatMap((entry) => {
    const label = textIn(entry, ['content', 'step', 'label', 'title', 'text']);
    const fields: Fields = isRecord(entry) ? entry : {};

    return typeof label === 'string' && label
      ? [
          {
            id: String(fields.id ?? label),
            label,
            doing: typeof fields.activeForm === 'string' ? fields.activeForm : undefined,
            status: STATUS[String(fields.status)] ?? 'waiting',
          },
        ]
      : [];
  });
}

/* ---------- parts to steps ---------- */
const callOf = (part: Part): Call | null =>
  part.type === 'dynamic-tool' || part.type.startsWith('tool-')
    ? {
        id: part.toolCallId ?? '',
        name: part.type === 'dynamic-tool' ? (part.toolName ?? '') : part.type.slice(5),
        state: part.state ?? '',
        preliminary: part.preliminary,
        input: part.input,
        output: part.output,
        error: part.errorText,
        title: part.title,
        approval: part.approval,
      }
    : null;

/** Your words, or what your function makes of what the tool took and gave back. */
const say = <T,>(words: T | ((input: Yours, output: Yours) => T) | undefined, call: Call) =>
  words instanceof Function ? words(call.input as Yours, call.output as Yours) : words;

/**
 * While the input is still arriving, any part of it can be missing. Your words then wait, and the automatic
 * ones stand in.
 */
const early = <T,>(call: Call, callback: () => T): T | undefined => {
  if (call.state !== 'input-streaming') return callback();

  try {
    return callback();
  } catch {
    return undefined;
  }
};

const same = (a: unknown, b: unknown) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

export function mapSteps(parts: readonly Part[], options: MapOptions): Mapped {
  const { running, stopped = false, tools = {}, onAnswer, plan: planOf = usualPlan, sure = 160 } = options;

  const statusOf = (call: Call): Step['status'] => {
    if (call.state === 'output-available') {
      if (call.preliminary) return running ? 'active' : 'stopped';
      return tools[call.name]?.failed?.(call.output as Yours) ? 'failed' : 'done';
    }

    if (call.state === 'output-error') return 'failed';
    if (call.state === 'output-denied' || call.approval?.approved === false) return 'skipped';
    if (!running) return call.state === 'approval-requested' && !stopped ? 'asking' : 'stopped';
    return call.state === 'approval-requested' && !call.approval?.isAutomatic ? 'asking' : 'active';
  };

  type Act = Step & { calls: Call[]; tool?: string };

  /** One call, or several of the same kind in a row, as one step. */
  const act = (calls: Call[], tries: number): Act => {
    const call = calls.at(-1)!;
    const look = tools[call.name] ?? {};
    const words = wordsFor(call.name);
    const shape = look.shape ?? words.shape;
    const all = calls.map(statusOf);
    const base = { id: calls[0].id, shape, calls, tool: call.name };

    if (calls.length > 1) {
      const [doing, done] = look.many ? look.many(calls) : words.many(calls.length);

      const status = all.includes('asking')
        ? 'asking'
        : all.includes('active')
          ? 'active'
          : all.includes('stopped')
            ? 'stopped'
            : all.every((text) => text === 'failed')
              ? 'failed'
              : all.every((text) => text === 'skipped')
                ? 'skipped'
                : 'done';

      const lost = all.filter((text) => text === 'failed').length;
      const asking = calls.find((candidate) => statusOf(candidate) === 'asking');

      return {
        ...base,
        status,
        label: doing,
        done,
        detail: lost && status === 'done' ? `${lost} failed` : undefined,
        children: (
          <>
            <StepTasks
              tasks={calls.map((otherCall, i) => ({
                id: otherCall.id,
                label:
                  early(otherCall, () => say(look.detail, otherCall)) ??
                  hint(otherCall.input) ??
                  `Number ${i + 1}`,
                note: statusOf(otherCall) === 'failed' ? otherCall.error : noteOf(otherCall),
                shape,
                status: taskStatus(statusOf(otherCall)),
              }))}
            />
            {asking && question(asking, look)}
          </>
        ),
      };
    }

    const status = all[0];
    const label = early(call, () => say(look.doing, call)) ?? call.title ?? words.doing;

    const done =
      (status === 'done' ? say(look.done, call) : undefined) ??
      (status === 'done' && call.title ? call.title : words.done);

    const detail = look.detail
      ? early(call, () => say(look.detail, call))
      : look.doing || look.done
        ? undefined
        : hint(call.input);

    if (status === 'asking') {
      const query = say(look.ask?.question, call) ?? `${call.title ?? words.ask}?`;
      return { ...base, status, label: query, detail, children: question(call, look) };
    }

    if (status === 'failed')
      return {
        ...base,
        status,
        label: look.failed?.(call.output as Yours) ?? `${label} didn’t work`,
        detail,
        children: look.show?.(call) ?? (call.error ? <p>{call.error}</p> : undefined),
      };

    if (status === 'skipped')
      return {
        ...base,
        status,
        label: `Left out: ${label.charAt(0).toLowerCase() + label.slice(1)}`,
        detail,
        children: call.approval?.reason ? <p>{call.approval.reason}</p> : undefined,
      };

    const found = look.show ? undefined : findings(call.output);

    return {
      ...base,
      status,
      label,
      done: tries > 1 ? `${done}, on try ${tries}` : done,
      detail,
      children: look.show ? (
        early(call, () => look.show!(call))
      ) : found?.length ? (
        <StepFinds items={found} />
      ) : undefined,
    };
  };

  const question = (call: Call, look: ToolLook) => (
    <StepAsk
      key="ask"
      yes={look.ask?.yes}
      no={look.ask?.no}
      onAnswer={(yes) => onAnswer?.(call.approval!.id, yes)}
    >
      {say(look.ask?.why, call) ?? call.approval?.requestReason}
    </StepAsk>
  );

  const noteOf = (call: Call) => {
    const count = findings(call.output)?.length;
    return count === undefined ? undefined : `${count} ${count === 1 ? 'result' : 'results'}`;
  };

  const taskStatus = (text: Step['status']): Task['status'] => (text === 'asking' ? 'active' : text);

  /* Where the answer starts: the text that no work comes after. */
  let from = parts.length;

  for (let i = parts.length - 1; i >= 0; i--) {
    const text = parts[i].type;
    if (text === 'reasoning' || callOf(parts[i])) break;
    if (text === 'text') from = i;
  }

  /* The first words after a step can be the answer, or only a remark before the next step. */
  const words = parts
    .slice(from)
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n\n');

  const writing = running && !!words.trim();
  const answer = writing && words.length < sure && !words.trim().includes('\n') ? '' : words;

  const sources = parts
    .filter((part) => part.type === 'source-url')
    .map(({ sourceId = '', url = '', title = url }) => ({ id: sourceId, title, url }));

  type Slot = { act: Act; tries: number };
  const loose: { slot: Slot; at: number }[] = [];
  let plan: PlanItem[] | null = null;
  let planned = 0;
  const inside = new Map<string, Slot[]>();
  let current: string | null = null;
  let row: Slot[] = [];

  const add = (slot: Slot) => {
    if (current) {
      const list = inside.get(current) ?? [];
      list.push(slot);
      inside.set(current, list);
    } else loose.push({ slot, at: planned });

    row = [slot];
  };

  parts.slice(0, from).forEach((part, i) => {
    const call = callOf(part);

    if (call) {
      const items = planOf(call);

      if (items) {
        if (items.length || !plan) plan = items;
        if (plan) {
          current = plan.find((planItem) => planItem.status === 'active')?.id ?? null;
          planned = Math.max(planned, plan.filter((planItem) => planItem.status !== 'waiting').length);
        }

        row = [];
        return;
      }

      const look = tools[call.name];
      if (look?.hide) return;
      const prev = row[0];

      if (prev?.act.tool === call.name) {
        const last = prev.act.calls.at(-1)!;

        if (statusOf(last) === 'failed' && same(last.input, call.input)) {
          prev.tries++;
          const id = prev.act.id;
          const calls = [...prev.act.calls.slice(0, -1), call];
          prev.act = { ...act(calls, prev.tries), id };
          return;
        } // it tried the same thing again

        if (look?.many !== false) {
          prev.act = { ...act([...prev.act.calls, call], prev.tries), id: prev.act.id };
          return;
        }
      }

      add({ act: act([call], 1), tries: 1 });
      return;
    }

    if (part.type === 'reasoning') {
      const title = /^\s*\*\*(.+?)\*\*/.exec(part.text ?? '')?.[1];

      const body = (part.text ?? '')
        .replace(/^\s*\*\*(.+?)(\*\*|$)/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .trim();

      const live = part.state === 'streaming' && running;
      if (!body && !title && !live) return;

      add({
        act: {
          id: `think-${i}`,
          status: live ? 'active' : part.state === 'streaming' ? 'stopped' : 'done',
          label: title ?? 'Thinking',
          done: title ? inPast(title) : 'Thought about it',
          children: body ? <p className="pkm-thought">{body}</p> : undefined,
          calls: [],
        },
        tries: 1,
      });

      return;
    }

    if (part.type === 'text' && part.text?.trim()) {
      const body = part.text.trim();
      const line = body.split('\n')[0].replace(/[*_`#]/g, '');

      add({
        act: {
          id: `said-${i}`,
          status: 'done',
          note: true,
          label: line,
          children: body.length > 64 ? <p>{body}</p> : undefined,
          calls: [],
        },
        tries: 1,
      });
    }
  });

  const plain = ({ act }: Slot): Step => without(act, 'calls', 'tool');
  if (!plan) return { steps: loose.map((item) => plain(item.slot)), answer, writing, sources };
  const steps: Step[] = [];
  const items: PlanItem[] = plan;

  items.forEach((item, i) => {
    loose.filter((entry) => entry.at === i).forEach((entry) => steps.push(plain(entry.slot)));
    const acts = inside.get(item.id) ?? [];
    const asking = acts.find((slot) => slot.act.status === 'asking');
    const last = acts.at(-1);
    const count = acts.reduce((sum, slot) => sum + slot.act.calls.length, 0);
    let status: Step['status'] = item.status;

    if (running && asking) status = 'asking';
    else if (!running && !asking) {
      if (status === 'active') status = stopped ? 'stopped' : 'done';
      else if (status === 'waiting') {
        if (stopped) return;
        status = 'skipped';
      }
    } else if (asking) status = 'asking';

    const open = asking ?? last;
    const more = Math.max(0, acts.length - 5);

    steps.push({
      id: `plan-${item.id}`,
      status,
      label: status === 'active' ? (item.doing ?? item.label) : item.label,
      done: item.label,
      shape:
        status === 'active' ? acts.findLast((slot) => slot.act.status === 'active')?.act.shape : undefined,

      detail:
        status === 'asking'
          ? undefined
          : item.status === 'done' && count > 1
            ? `${count} actions`
            : undefined,
      children: acts.length ? (
        <>
          <StepTasks
            before={more}
            tasks={acts.slice(more).map(({ act: otherAct }) => ({
              id: otherAct.id,
              label: otherAct.status === 'done' ? (otherAct.done ?? otherAct.label) : otherAct.label,
              note: otherAct.detail,
              shape: otherAct.shape ?? 'loop',
              status: otherAct.note ? 'note' : taskStatus(otherAct.status),
            }))}
          />
          {open &&
            open.act.calls.length === 1 &&
            (open.act.status === 'asking' || tools[open.act.tool!]?.show) && (
              <div className="pkm-inner" key={open.act.id}>
                {open.act.children}
              </div>
            )}
        </>
      ) : undefined,
    });
  });

  loose.filter((item) => item.at >= items.length).forEach((item) => steps.push(plain(item.slot)));
  return { steps, answer, writing, sources };
}

/**
 * The same, and it keeps the time: parts do not say when they started, so the clock starts when a step is
 * first seen.
 */
export function useSteps(parts: readonly Part[], options: MapOptions): Mapped {
  const mapped = mapSteps(parts, options);
  const [times, setTimes] = useState<Record<string, { started: number; ended?: number }>>({});

  useIsoLayoutEffect(() => {
    let next = times;

    for (const step of mapped.steps) {
      if (step.status === 'waiting' || step.note) continue;
      const over = step.status !== 'active' && step.status !== 'asking';
      const item = next[step.id];

      if (!item) {
        if (!over) next = { ...next, [step.id]: { started: Date.now() } };
      } // already over when we first saw it: we do not know how long it took
      else if (over !== (item.ended !== undefined))
        next = { ...next, [step.id]: { started: item.started, ended: over ? Date.now() : undefined } };
    }

    if (next !== times) setTimes(next);
  });

  return {
    ...mapped,
    steps: mapped.steps.map((step) => (times[step.id] ? { ...step, ...times[step.id] } : step)),
  };
}
