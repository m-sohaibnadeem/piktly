import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { AgentSteps, type Step } from '../../components/agent-steps/agent-steps';
import { AnswerFeedback, type Feedback } from '../../components/answer-feedback/answer-feedback';
import { cx, messageOf } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { useFollow } from '../../foundation/follow';
import { Ink, type InkShape } from '../../foundation/ink';
import { glide, spring } from '../../foundation/springs';
import { Rain, type RainHandle } from '../../backgrounds/rain/rain';
import { PromptBox, type Model, type PromptBoxProps } from '../../components/prompt-box/prompt-box';
import { StreamingAnswer, type Source } from '../../components/streaming-answer/streaming-answer';
import './ai-chat.css';

const WORDS = {
  talk: 'Conversation',
  think: 'Thinking',
  write: 'Writing',
  worked: 'Here is how I got there',
  first: 'Ask anything',
  more: 'Ask a follow-up',
  newest: 'To the newest line',
  failed: 'The connection was lost.',
  to: 'Things to try',
  new: 'New conversation',
};

export type AskHelp = {
  signal: AbortSignal;
  /**
   * Shows one more thing that it does. Give what to say when it is over: step('Searching the web', 'Read 4
   * pages', 'search'). The one before is then done.
   */
  step: (label: string, done?: string, shape?: Step['shape'], found?: ReactNode) => void;
  /** Where it has it from. The answer points at them with [1]. */
  sources: (list: Source[]) => void;
  /** What could be asked after this. */
  next: (ideas: string[]) => void;
  model?: string;
  files: File[];
  /** Everything that was said before. */
  before: { ask: string; answer: string }[];
};

export type AIChatProps = {
  /**
   * Give back the words as they come, from your server or an AI SDK. Throw an Error to say what went wrong.
   */
  ask: (text: string, help: AskHelp) => AsyncIterable<string>;
  title?: string;
  /** A sentence under the title. */
  text?: ReactNode;
  /** 1 when it is the title of the page. */
  heading?: 1 | 2;
  /**
   * The rain behind it. It stops when somebody asks something, and the water answers. False for the
   * conversation alone.
   */
  rain?: boolean;
  /** Somebody begins again. */
  onNew?: () => void;
  /** Things to try, while nothing was said yet. */
  ideas?: string[];
  models?: Model[];
  defaultModel?: string;
  tools?: PromptBoxProps['tools'];
  onFeedback?: (turn: { ask: string; answer: string }, feedback: Feedback) => unknown;
  words?: Partial<typeof WORDS>;
  className?: string;
};

type Turn = {
  id: number;
  ask: string;
  files: File[];
  origin?: DOMRect;
  versions: {
    text: string;
    status: 'streaming' | 'done' | 'stopped' | 'failed';
    error?: string;
    next?: string[];
    steps: Step[];
    sources: Source[];
    written?: boolean;
  }[];
  at: number;
};

/**
 * What was asked: it comes out of the box where it was written, and goes to its place in the conversation.
 */
function Mine({ turn }: { turn: Turn }) {
  const refObject = useRef<HTMLDivElement>(null);
  const rect = turn.origin;
  const calm = !!useReducedMotion();

  useIsoLayoutEffect(() => {
    if (!rect || calm) return;

    const frame = requestAnimationFrame(() => {
      const box = refObject.current?.getBoundingClientRect();
      if (!box) return;

      animate(
        refObject.current!,
        {
          x: [rect.left - box.left - 16, 0],
          y: [Math.min(innerHeight, rect.top) - box.top - 8, 0],
          opacity: [0.4, 1],
        },
        { ...spring(220, 30), opacity: { duration: 0.14 } },
      );
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={refObject} className="pkm-talk-mine">
      {turn.files.length > 0 && <small>{turn.files.map((file) => file.name).join(', ')}</small>}
      {turn.ask}
    </div>
  );
}

/** A whole conversation. The box starts in the middle and sinks to the bottom with the first question. */
export function AIChat({
  ask,
  title = 'Ask me anything',
  text,
  heading = 2,
  rain = true,
  onNew,
  ideas = [],
  models,
  defaultModel,
  tools,
  onFeedback,
  words,
  className,
}: AIChatProps) {
  const labels = { ...WORDS, ...words };
  const calm = !!useReducedMotion();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [activity, setActivity] = useState<{ shape: InkShape; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const busy = !!activity;
  const started = turns.length > 0;
  const last = turns[turns.length - 1];

  const writing =
    busy || (!!last && last.versions[last.at].status === 'done' && !last.versions[last.at].written);

  const { away, resume } = useFollow(writing, scroll);
  useEffect(() => () => run.current?.abort(), []);
  const sky = useRef<RainHandle>(null);
  const stage = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const tries = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const stopAt = useRef<HTMLSpanElement>(null);
  const [here, setHere] = useState(true);
  const [low, setLow] = useState(0.8);
  const told = useRef(0);
  const Heading = `h${heading}` as 'h2';
  const dotted = !/[.?!…]$/.test(title);

  const spot = () => {
    const rect = stopAt.current?.getBoundingClientRect();

    return rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 }
      : { x: innerWidth / 2, y: 0, r: 4 };
  };

  const under = () => {
    const rect = box.current?.getBoundingClientRect();
    return rect ? rect.left + rect.width / 2 : innerWidth / 2;
  };

  const tellWater = () => {
    const now = performance.now();
    if (now - told.current < 130) return;
    told.current = now;
    const rect = stage.current!.getBoundingClientRect();
    sky.current?.ring({ x: rect.left + Math.random() * rect.width }, 0.45 + Math.random() * 0.35);
  };

  /* While it thinks, the point that fell into the water makes one ring after the other. */
  const thinks = !!activity && !last?.versions[last.at].text;

  useEffect(() => {
    if (!thinks) return;
    const ring = () => sky.current?.ring({ x: under() }, 1.15, true);
    const first = setTimeout(ring, turns.length === 1 ? 1500 : 120);
    const timer = setInterval(ring, 1250);

    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [thinks]); // eslint-disable-line react-hooks/exhaustive-deps

  const [leaving, setLeaving] = useState(false);

  const fresh = () => {
    run.current?.abort();
    run.current = null;
    setActivity(null);
    setError(null);
    setLeaving(true);
    onNew?.();

    setTimeout(
      () => {
        setLeaving(false);
        setTurns([]);

        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const there = () => setHere(true);
            if (!dotted || !sky.current?.rise(spot, there)) there();

            dock.current
              ?.querySelector<HTMLElement>('textarea, [contenteditable=true]')
              ?.focus({ preventScroll: true });
          }),
        );
      },
      calm ? 0 : 190,
    );
  };

  const change = (
    id: number,
    value: number,
    callback: (x: Turn['versions'][0]) => Partial<Turn['versions'][0]>,
  ) =>
    setTurns((previous) =>
      previous.map((turn) =>
        turn.id === id
          ? {
              ...turn,
              versions: turn.versions.map((version, i) =>
                i === value ? { ...version, ...callback(version) } : version,
              ),
            }
          : turn,
      ),
    );

  const go = async (turn: Turn, value: number, before: Turn[], model?: string) => {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const mine = () => run.current === controller && !controller.signal.aborted;
    const { id } = turn;
    let n = 0;
    setError(null);
    setActivity({ shape: 'loop', label: labels.think });
    resume();

    const end = (steps: Step[], status: Step['status'] = 'done') =>
      steps.map((step) => (step.status === 'active' ? { ...step, status, ended: Date.now() } : step));

    try {
      let begun = false;

      for await (const piece of ask(turn.ask, {
        signal: controller.signal,
        model,
        files: turn.files,
        before: before.map((otherTurn) => ({
          ask: otherTurn.ask,
          answer: otherTurn.versions[otherTurn.at].text,
        })),

        sources: (sources) => {
          if (mine()) change(id, value, () => ({ sources }));
        },

        next: (next) => {
          if (mine()) change(id, value, () => ({ next }));
        },

        step: (label, done, shape, children) => {
          if (!mine()) return;
          const key = `s${n++}`;
          setActivity({ shape: shape ?? 'loop', label });

          change(id, value, (item) => ({
            steps: [
              ...end(item.steps),
              { id: key, label, done, shape, children, status: 'active', started: Date.now() },
            ],
          }));
        },
      })) {
        if (!mine()) return;
        if (!begun) {
          begun = true;
          setActivity({ shape: 'pencil', label: labels.write });
          change(id, value, (item) => ({ steps: end(item.steps) }));
        }

        change(id, value, (item) => ({ text: item.text + piece }));
        tellWater();
      }

      if (mine()) change(id, value, (item) => ({ status: 'done', steps: end(item.steps) }));
    } catch (reason) {
      if (!mine()) return;

      change(id, value, (item) => ({
        status: 'failed',
        error: messageOf(reason, labels.failed),
        steps: end(item.steps, 'failed'),
      }));
    } finally {
      if (run.current === controller) {
        run.current = null;
        setActivity(null);
      }
    }
  };

  const stop = () => {
    const turn = last;
    run.current?.abort();
    run.current = null;
    setActivity(null);

    if (turn)
      change(turn.id, turn.at, (item) => ({
        status: 'stopped',
        steps: item.steps.map((step) =>
          step.status === 'active' ? { ...step, status: 'stopped', ended: Date.now() } : step,
        ),
      }));
  };

  const blank = () => ({ text: '', status: 'streaming' as const, steps: [], sources: [] });

  const send = (text: string, files: File[] = [], origin?: DOMRect, model?: string) => {
    if (busy) stop();
    if (!started) {
      const h = stage.current!.clientHeight;
      setLow(1 - Math.min(0.34, 132 / Math.max(1, h)));
      if (dotted) sky.current?.drop(spot());
      setHere(false);
    }

    const turn: Turn = { id: Date.now(), ask: text, files, origin, versions: [blank()], at: 0 };
    setTurns((previous) => [...previous, turn]);
    void go(turn, 0, turns, model);
  };

  const again = (turn: Turn) => {
    const count = turn.versions.length;

    setTurns((all) =>
      all.map((otherTurn) =>
        otherTurn.id === turn.id
          ? { ...otherTurn, versions: [...otherTurn.versions, blank()], at: count }
          : otherTurn,
      ),
    );

    void go(turn, count, turns.slice(0, turns.indexOf(turn)));
  };

  /* The water begins under the last thing to press. */
  const [high, setHigh] = useState(0.64);

  useIsoLayoutEffect(() => {
    if (started || !rain) return;
    const element = stage.current!;

    const fit = () => {
      const target = tries.current ?? box.current;
      const from = element.offsetParent;
      let y = target?.offsetHeight ?? 0;

      /* Where it is going to be, also while it is still moving. */
      for (
        let node: HTMLElement | null = target;
        node && node !== element && node !== from;
        node = node.offsetParent as HTMLElement | null
      )
        y += node.offsetTop;

      if (target && element.offsetHeight)
        setHigh(Math.max(0.56, Math.min(0.9, (y + 30) / element.offsetHeight)));
    };

    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(element);
    if (dock.current) resizeObserver.observe(dock.current);
    return () => resizeObserver.disconnect();
  }, [started, rain]);

  const list = useMemo(() => ideas.slice(0, 4), [ideas]);

  const inner = (
    <>
      {started && (
        <motion.div
          className="pkm-talk-bar"
          initial={calm ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: leaving ? 0 : 1, y: 0 }}
          transition={glide}
        >
          <b>{turns[0].ask}</b>
          <button type="button" className="pkm-pill" data-small onClick={fresh}>
            <Ink shape="plus" size={16} weight={1.6} />
            {labels.new}
          </button>
        </motion.div>
      )}
      <div
        ref={scroll}
        className="pkm-talk-scroll"
        data-leaving={leaving || undefined}
        tabIndex={started ? 0 : -1}
        role="log"
        aria-label={labels.talk}
      >
        {turns.map((turn, index) => {
          const item = turn.versions[turn.at];
          const live = index === turns.length - 1;

          return (
            <article key={turn.id}>
              <Mine turn={turn} />
              {item.steps.length > 0 && (
                <div className="pkm-talk-steps">
                  <AgentSteps
                    key={turn.at}
                    steps={item.steps}
                    title={labels.think}
                    result={labels.worked}
                    running={item.status === 'streaming'}
                    writing={!!item.text}
                    stopped={item.status === 'stopped'}
                  />
                </div>
              )}
              {(item.text || item.status === 'failed' || item.status === 'stopped') && (
                <StreamingAnswer
                  key={turn.id + ':' + turn.at}
                  text={item.text}
                  status={item.status}
                  sources={item.sources}
                  error={item.error}
                  extra={
                    onFeedback && item.status === 'done' ? (
                      <AnswerFeedback
                        key={turn.at}
                        onSend={(feedback) => onFeedback({ ask: turn.ask, answer: item.text }, feedback)}
                      />
                    ) : undefined
                  }
                  onAgain={live && !busy ? () => again(turn) : undefined}
                  onWritten={() => change(turn.id, turn.at, () => ({ written: true }))}
                  version={
                    turn.versions.length > 1
                      ? {
                          at: turn.at + 1,
                          of: turn.versions.length,
                          onGo: (count) => {
                            if (!busy)
                              setTurns((all) =>
                                all.map((otherTurn) =>
                                  otherTurn.id === turn.id ? { ...otherTurn, at: count - 1 } : otherTurn,
                                ),
                              );
                          },
                        }
                      : undefined
                  }
                />
              )}
              {live && item.status === 'done' && item.written && !!item.next?.length && (
                <div className="pkm-talk-next" role="group" aria-label={labels.to}>
                  {item.next.slice(0, 3).map((value, i) => (
                    <motion.button
                      key={value}
                      type="button"
                      initial={calm ? false : { opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ ...glide, delay: i * 0.05 }}
                      onClick={(event) =>
                        send(value, [], event.currentTarget.getBoundingClientRect(), defaultModel)
                      }
                    >
                      <Ink shape="right" size={18} weight={1.6} />
                      <span>{value}</span>
                    </motion.button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
      <motion.div ref={dock} className="pkm-talk-dock" layout={calm ? false : 'position'} transition={glide}>
        {!started && (
          <div ref={head} className="pkm-talk-head">
            <Heading>
              <span className="pkm-talk-end">
                {title}
                {dotted && (
                  <span
                    ref={stopAt}
                    className="pkm-talk-stop"
                    data-here={here || undefined}
                    aria-hidden="true"
                  />
                )}
              </span>
            </Heading>
            {text && <p>{text}</p>}
          </div>
        )}
        {started && (
          <button
            type="button"
            className="pkm-tap pkm-talk-down"
            data-on={away || undefined}
            tabIndex={away ? 0 : -1}
            aria-hidden={!away || undefined}
            aria-label={labels.newest}
            onClick={resume}
          >
            <Ink shape="down" size={20} weight={1.6} />
          </button>
        )}
        <div ref={box} className="pkm-talk-box">
          <PromptBox
            placeholder={started ? labels.more : labels.first}
            models={models}
            defaultModel={defaultModel}
            tools={tools}
            activity={activity}
            error={error}
            onDismiss={() => setError(null)}
            onStop={stop}
            onSend={(sent) => send(sent.text, sent.files, sent.origin, sent.model)}
          />
        </div>
        {!started && list.length > 0 && (
          <div ref={tries} className="pkm-talk-ideas" role="group" aria-label={labels.to}>
            {list.map((value) => (
              <button
                key={value}
                type="button"
                className="pkm-pill"
                data-small
                onClick={(event) =>
                  send(value, [], event.currentTarget.getBoundingClientRect(), defaultModel)
                }
              >
                {value}
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </>
  );

  return (
    <section
      ref={stage}
      className={cx('pkm-base pkm-talk', className)}
      data-started={started || undefined}
      data-rain={rain || undefined}
      aria-label={labels.talk}
    >
      {rain ? (
        <Rain
          ref={sky}
          className="pkm-talk-room"
          level={started ? low : high}
          amount={started ? 0 : 0.8}
          umbrella={!started}
          one={false}
          roofs={[box]}
          around={[head, tries]}
        >
          {inner}
        </Rain>
      ) : (
        <div className="pkm-talk-room">{inner}</div>
      )}
    </section>
  );
}
