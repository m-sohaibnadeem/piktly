import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AgentRule } from '../../components/agent-rule/agent-rule';
import { DraftLetter } from '../../components/draft-letter/draft-letter';
import { FoundList } from '../../components/found-list/found-list';
import { cx, say, useCalm, useChange, useValue } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink, type InkShape } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { ReceiptButton } from '../../components/receipt-button/receipt-button';
import {
  allowed,
  initials,
  stateOf,
  type Fate,
  type Permit,
  type Rule,
  type State,
  type Talk,
} from './talks';
import './agent-inbox.css';

export type { Answer, Found, Rule, State, Talk } from './talks';

const WORDS = {
  inbox: 'Inbox',
  waiting: 'need you',
  asks: 'Needs you',
  busy: 'Working',
  solved: 'Solved',
  yours: 'Yours',
  found: 'What {agent} found',
  draft: 'Draft by {agent}',
  sent: 'Sent by {agent}',
  kept: 'Draft, not sent',
  undo: 'Undo',
  next: 'Next: {name}',
  empty: 'Nothing needs you',
  again: 'Start again',
  ruled: 'Sent by {agent}, as your rule allows',
  rules: '{agent} may do alone',
  limit: 'Up to',
  today: 'Solved today',
  alone: 'Without you',
  letter: 'the reply to {name}',
};

export type AgentInboxProps = {
  /** What the agent is called. */
  agent: string;
  talks: Talk[];
  rules: Rule[];
  /** How many were solved before what is shown here, and how many of them by the agent alone. */
  today?: { solved: number; alone: number };
  /** Your currency sign for the limits. */
  sign?: '$' | '€' | '£';
  /** Do it for real. While the promise is open, the button says that it is happening. */
  onAnswer?: (
    talk: Talk,
    answer: 0 | 1,
    reply: string | undefined,
    who: 'you' | 'rule',
  ) => Promise<unknown> | void;
  onUndo?: (talk: Talk) => void;
  /** Which talk is open. Without it, the inbox keeps that by itself. */
  open?: string;
  onOpen?: (id: string) => void;
  /** Tells you how each talk stands, whenever that changes. */
  onStates?: (states: Record<string, State>) => void;
  /** A picture of somebody. Without it, there are the letters of the name. */
  face?: (talk: Talk) => ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** An inbox in which an agent does the work and asks before it does what counts. */
export function AgentInbox({
  agent,
  talks,
  rules,
  today,
  sign = '$',
  onAnswer,
  onUndo,
  open: given,
  onOpen,
  onStates,
  face,
  words,
  className,
}: AgentInboxProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const base = useId();
  /* What is there at the beginning does not come in. */
  const [moved, setMoved] = useState(false);
  const [open, setOpen] = useValue(given, (talks.find((one) => one.ask) ?? talks[0]).id, onOpen);
  const [fates, setFates] = useState<Record<string, Fate>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [permits, setPermits] = useState<Record<string, Permit>>(() =>
    Object.fromEntries(rules.map((rule) => [rule.id, { on: false, limit: rule.limit?.start ?? Infinity }])),
  );
  useChange(open, () => setMoved(true));
  /* Every answer has a number, so that one that was taken back does not come true later. */
  const runs = useRef<Record<string, number>>({});
  const thread = useRef<HTMLDivElement>(null);
  const people = useRef<HTMLUListElement>(null);

  const talk = talks.find((one) => one.id === open) ?? talks[0];
  const states = Object.fromEntries(talks.map((one) => [one.id, stateOf(one, fates[one.id])]));
  const waiting = talks.filter((one) => states[one.id] === 'asks');
  const solved = talks.filter((one) => one.ask && states[one.id] === 'solved');
  const alone = solved.filter((one) => fates[one.id].who === 'rule');
  const next = waiting.find((one) => one.id !== talk.id);

  const replyOf = (one: Talk, answer: 0 | 1, typed?: string) => {
    const { reply } = one.ask!.answers[answer];
    return reply === false ? undefined : (reply ?? typed ?? drafts[one.id] ?? one.draft);
  };

  const decide = async (one: Talk, answer: 0 | 1, who: 'you' | 'rule', typed?: string) => {
    if (typed) setDrafts((old) => ({ ...old, [one.id]: typed }));
    const run = (runs.current[one.id] = (runs.current[one.id] ?? 0) + 1);
    const put = (fate?: Fate) =>
      setFates((old) => {
        const now = { ...old };
        if (fate) now[one.id] = fate;
        else delete now[one.id];
        return now;
      });

    /* What is only yours to answer needs no time. */
    if (one.ask!.answers[answer].to === 'yours') {
      put({ answer, who, busy: false });
      void onAnswer?.(one, answer, undefined, who);
      return;
    }

    put({ answer, who, busy: true });

    try {
      await Promise.all([onAnswer?.(one, answer, replyOf(one, answer, typed), who), wait(700)]);
      if (runs.current[one.id] === run) put({ answer, who, busy: false });
    } catch {
      if (runs.current[one.id] === run) put();
    }
  };

  const undo = (one: Talk) => {
    runs.current[one.id]++;
    const { rule } = one.ask!;
    /* Otherwise the rule would do it again at once. */
    if (fates[one.id].who === 'rule' && rule)
      setPermits((old) => ({ ...old, [rule]: { ...old[rule], on: false } }));
    setFates((old) => Object.fromEntries(Object.entries(old).filter(([id]) => id !== one.id)));
    onUndo?.(one);
  };

  /* A rule was allowed or changed: what waited for that is done now. */
  const tell = useRef(decide);
  useEffect(() => {
    tell.current = decide;
  });

  useEffect(() => {
    const list = allowed(talks, fates, permits);
    if (!list.length) return;
    const timer = setTimeout(() => list.forEach((one) => void tell.current(one, 0, 'rule')), 650);
    return () => clearTimeout(timer);
  }, [talks, fates, permits]);

  /* On a phone the people are in one row: the one who is open is never outside of it. */
  useEffect(() => {
    const list = people.current!;
    const item = list.children[talks.findIndex((one) => one.id === open)] as HTMLElement | undefined;
    if (!item || list.scrollWidth <= list.clientWidth) return;
    const to = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo({ left: to, behavior: calm ? 'auto' : 'smooth' });
  }, [open, talks, calm]);

  const told = Object.values(states).join();
  const report = useRef(() => {});
  useEffect(() => {
    report.current = () => onStates?.(states);
  });
  useEffect(() => report.current(), [told]);

  const go = (id: string) => {
    setOpen(id);
    thread.current?.scrollTo({ top: 0 });
  };

  const again = () => {
    for (const one of talks) runs.current[one.id] = (runs.current[one.id] ?? 0) + 1;
    setFates({});
    setDrafts({});
    setPermits((old) =>
      Object.fromEntries(Object.entries(old).map(([id, permit]) => [id, { ...permit, on: false }])),
    );
    go(talks.find((one) => one.ask)?.id ?? talks[0].id);
  };

  return (
    <div className={cx('pkm-base pkm-inbox', className)}>
      <div className="pkm-inbox-grid">
        <div className="pkm-inbox-side">
          <p className="pkm-inbox-head">
            <b>{text.inbox}</b>
            <span data-waits={waiting.length > 0 || undefined}>
              <span className="pkm-sr" role="status">
                {waiting.length ? `${waiting.length} ${text.waiting}` : text.empty}
              </span>
              <Fit text={waiting.length ? `${waiting.length} ${text.waiting}` : text.empty} />
            </span>
          </p>
          <ul role="list" ref={people}>
            {talks.map((one) => (
              <li key={one.id}>
                <button
                  type="button"
                  aria-current={one.id === talk.id || undefined}
                  onClick={() => go(one.id)}
                >
                  {one.id === talk.id && (
                    <motion.i
                      layoutId={base + 'here'}
                      transition={calm ? { duration: 0 } : glide}
                      aria-hidden="true"
                    />
                  )}
                  <Face name={one.name} picture={face?.(one)} />
                  <span className="pkm-inbox-who">
                    <span>{one.name}</span>
                    <span>{one.topic}</span>
                  </span>
                  <Mark state={states[one.id]} label={text[states[one.id]]} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="pkm-inbox-main" ref={thread} role="group" aria-label={talk.name}>
          <motion.div
            key={talk.id}
            initial={!moved ? false : { opacity: 0, y: calm ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={calm ? { duration: 0 } : { ...glide, opacity: { duration: 0.12 } }}
          >
            <Thread
              agent={agent}
              face={face?.(talk)}
              talk={talk}
              fate={fates[talk.id]}
              state={states[talk.id]}
              draft={drafts[talk.id] ?? talk.draft}
              text={text}
              next={next}
              over={!waiting.length && Object.keys(fates).length > 0}
              onDraft={(value) => setDrafts((old) => ({ ...old, [talk.id]: value }))}
              onAnswer={(answer, typed) => void decide(talk, answer, 'you', typed)}
              onUndo={() => undo(talk)}
              onNext={() => next && go(next.id)}
              onAgain={again}
            />
          </motion.div>
        </div>

        <div className="pkm-inbox-rules">
          <p className="pkm-inbox-head">
            <b>{say(text.rules, { agent })}</b>
          </p>
          <ul role="list">
            {rules.map((rule) => {
              const put = (change: Partial<Permit>) =>
                setPermits((old) => ({ ...old, [rule.id]: { ...old[rule.id], ...change } }));
              return (
                <li key={rule.id}>
                  <AgentRule
                    rule={rule}
                    permit={permits[rule.id]}
                    sign={sign}
                    limit={text.limit}
                    onChange={put}
                  />
                </li>
              );
            })}
          </ul>
          {today && (
            <dl>
              <div>
                <dt>{text.today}</dt>
                <dd>
                  <span className="pkm-sr">{today.solved + solved.length}</span>
                  <Figures value={today.solved + solved.length} size={28} weight={2} />
                </dd>
              </div>
              <div>
                <dt>{text.alone}</dt>
                <dd>
                  <span className="pkm-sr">{today.alone + alone.length}</span>
                  <Figures value={today.alone + alone.length} size={28} weight={2} />
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}

function Face({ name, picture }: { name: string; picture?: ReactNode }) {
  return (
    <span className="pkm-inbox-face" data-picture={!!picture || undefined} aria-hidden="true">
      {picture ?? initials(name)}
    </span>
  );
}

/** A dot while it waits, a loop while it works, a tick when it is solved: always the same line. */
function Mark({ state, label }: { state: State; label: string }) {
  return (
    <span className="pkm-inbox-mark" data-state={state}>
      <span className="pkm-sr">{label}</span>
      <Ink
        shape={{ asks: 'dot', busy: 'loop', solved: 'check', yours: 'person' }[state] as 'dot'}
        size={18}
        weight={1.7}
        still
      />
    </span>
  );
}

type ThreadProps = {
  agent: string;
  face?: ReactNode;
  talk: Talk;
  fate?: Fate;
  state: State;
  draft?: string;
  text: typeof WORDS;
  next?: Talk;
  over: boolean;
  onDraft: (text: string) => void;
  onAnswer: (answer: 0 | 1, typed?: string) => void;
  onUndo: () => void;
  onNext: () => void;
  onAgain: () => void;
};

function Thread({
  agent,
  face,
  talk,
  fate,
  state,
  draft,
  text,
  next,
  over,
  onDraft,
  onAnswer,
  onUndo,
  onNext,
  onAgain,
}: ThreadProps) {
  const { ask } = talk;
  const letterBox = useRef<HTMLDivElement>(null);
  /* Whoever is still writing and presses the button means what is written there now. */
  const press = (answer: 0 | 1) =>
    onAnswer(answer, letterBox.current?.querySelector('textarea')?.value.trim() || undefined);
  const chosen = fate && ask?.answers[fate.answer];
  const own = chosen?.reply || undefined;
  /* It stays there while its box folds up again. */
  const [last, setLast] = useState(own);
  if (own && own !== last) setLast(own);
  const written = talk.over?.reply;
  const sent = state === 'solved';
  const letter = own ?? written ?? draft;
  const title = say(
    sent ? (fate?.who === 'rule' ? text.ruled : text.sent) : state === 'yours' ? text.kept : text.draft,
    { agent },
  );

  return (
    <>
      <div className="pkm-inbox-top">
        <Face name={talk.name} picture={face} />
        <h3>{talk.name}</h3>
        <time>{talk.at}</time>
      </div>
      <p className="pkm-inbox-said">{talk.text}</p>

      {talk.found && <FoundList title={say(text.found, { agent })} items={talk.found} />}

      {ask?.text && <p className="pkm-inbox-ask">{ask.text}</p>}

      {(draft || written) && letter ? (
        <div ref={letterBox}>
          <DraftLetter
            title={title}
            text={letter}
            sent={sent}
            label={say(text.letter, { name: talk.name })}
            onSave={state === 'asks' ? onDraft : undefined}
          />
        </div>
      ) : (
        <Fold open={!!own}>
          <DraftLetter title={title} text={own ?? last ?? ''} sent={sent} />
        </Fold>
      )}

      {talk.over && (
        <p className="pkm-inbox-note">
          <Ink shape={talk.over.to === 'solved' ? 'check' : 'person'} size={18} weight={1.6} still />
          {talk.over.note}
        </p>
      )}

      {ask && (
        <div className="pkm-inbox-do">
          <span className="pkm-sr" role="status">
            {chosen ? `${fate.busy ? chosen.doing : chosen.done}. ${fate.who === 'rule' ? title : ''}` : ''}
          </span>
          <ReceiptButton
            strong
            label={chosen ? (fate.busy ? chosen.doing : chosen.done) : ask.answers[0].label}
            shape={{ asks: null, busy: 'loop', solved: 'check', yours: 'person' }[state] as InkShape | null}
            over={state === 'asks' ? undefined : sent ? 'good' : 'said'}
            off={!!chosen}
            onPress={() => press(0)}
          />
          <ReceiptButton
            label={chosen ? text.undo : ask.answers[1].label}
            onPress={() => (chosen ? onUndo() : press(1))}
          />
          <AnimatePresence initial={false}>
            {chosen && !fate.busy && (next || over) && (
              <motion.button
                key="next"
                type="button"
                className="pkm-pill"
                data-quiet
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                transition={glide}
                onClick={next ? onNext : onAgain}
              >
                {next ? say(text.next, { name: next.name }) : text.again}
                <Ink shape={next ? 'right' : 'again'} size={16} weight={1.6} still />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
