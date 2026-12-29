import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { messageOf } from '../../foundation/base';

/** The conversation itself: who says what, and what is still on its way. Nothing here is drawn. */
export type Who = 'you' | 'agent' | 'person';

export type ChatLink = { label: string; href: string };

/** What can come with an answer. */
export type ChatExtra = {
  /** Where it has it from: "Pricing". */
  from?: string;
  /** The page of that: "/pricing". */
  href?: string;
  /** Pages that say more. */
  links?: ChatLink[];
  /** What could be asked next. */
  next?: string[];
  /** It does not know: the only button is the one for a person. */
  person?: boolean;
};

export type ChatReply = ChatExtra & { text: string };
export type ChatLineData = ChatExtra & {
  id: number;
  who: Who;
  text: string;
  wait?: string;
  helped?: boolean;
};

export type ChatHelp = {
  signal: AbortSignal;
  /** Says what is being done until the first word is there: "Looking at your order". */
  wait: (text: string) => void;
  /** What comes with an answer that you give word by word. */
  add: (extra: ChatExtra) => void;
  /** Everything that was said before. */
  before: { who: Who; text: string }[];
  /** Who it is written to. A person has taken over: pass it on to them. */
  to: 'agent' | 'person';
};

export type ChatPerson = {
  name: string;
  /** Under the name: "From the team". */
  text?: string;
  /** The first thing they say. */
  hello?: string;
  /** Who looks over the edge: a `PaperFriend`. */
  friend?: ReactNode;
  tone?: string;
};

export type Ask = (text: string, help: ChatHelp) => Promise<string | ChatReply> | AsyncIterable<string>;
export type FindPerson = (before: ChatHelp['before'], signal: AbortSignal) => Promise<ChatPerson>;

export type Line = ChatLineData & {
  state: 'live' | 'done' | 'failed';
  /** It was there from the beginning. */
  old?: boolean;
  origin?: DOMRect;
  again?: () => void;
};

type Words = { wait: string; failed: string; ask: string; find: string; here: string; nobody: string };

const said = (lines: Line[]) =>
  lines.filter((line) => line.text && line.state === 'done').map(({ who, text }) => ({ who, text }));

const isStream = (it: ReturnType<Ask>): it is AsyncIterable<string> => Symbol.asyncIterator in it;

type Options = {
  first: ChatLineData[];
  onAsk: Ask;
  onPerson?: FindPerson;
  onLines?: (lines: ChatLineData[]) => void;
  onNew: () => void;
  words: Words;
};

export function useTalk({ first, onAsk, onPerson, onLines, onNew, words }: Options) {
  const [lines, setLines] = useState<Line[]>(() =>
    first.map((line) => ({ ...line, state: 'done', old: true })),
  );
  const [person, setPerson] = useState<ChatPerson | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef<AbortController | null>(null);
  const count = useRef(first.reduce((most, line) => Math.max(most, line.id), 0));
  useEffect(() => () => run.current?.abort(), []);

  const tell = useRef(onLines);
  useEffect(() => {
    tell.current = onLines;
  });
  const done = lines.every((line) => line.state !== 'live');
  useEffect(() => {
    if (done && lines.some((line) => !line.old))
      tell.current?.(
        lines
          .filter((line) => line.state === 'done')
          .map(({ id, who, text, from, href, links, next, person: asks, helped }) => ({
            id,
            who,
            text,
            from,
            href,
            links,
            next,
            person: asks,
            helped,
          })),
      );
  }, [lines, done]);

  const change = useCallback(
    (id: number, what: Partial<Line> | ((line: Line) => Partial<Line>)) =>
      setLines((old) =>
        old.map((line) =>
          line.id === id ? { ...line, ...(typeof what === 'function' ? what(line) : what) } : line,
        ),
      ),
    [],
  );

  const add = useCallback((line: Omit<Line, 'id'>) => {
    const id = ++count.current;
    setLines((old) => [...old, { ...line, id }]);
    return id;
  }, []);

  /** Runs one thing at a time, on one line that says how it goes. */
  const work = async (
    who: Who,
    wait: string,
    failed: string,
    job: (id: number, signal: AbortSignal) => Promise<void>,
  ) => {
    const id = add({ who, text: '', wait, state: 'live' });

    const go = async () => {
      const control = new AbortController();
      run.current = control;
      setBusy(true);
      try {
        await job(id, control.signal);
        if (!control.signal.aborted) {
          change(id, { state: 'done' });
          onNew();
        }
      } catch (reason) {
        if (control.signal.aborted) return;
        const again = () => {
          change(id, { state: 'live', text: '', wait, again: undefined });
          void go();
        };
        change(id, { state: 'failed', text: messageOf(reason, failed), again });
        onNew();
      } finally {
        if (run.current === control) {
          run.current = null;
          setBusy(false);
        }
      }
    };

    await go();
  };

  const send = (text: string, origin?: DOMRect) => {
    if (run.current) return;
    const before = said(lines);
    const to = person ? 'person' : 'agent';
    add({ who: 'you', text, state: 'done', origin });

    void work(to, words.wait, words.failed, async (id, signal) => {
      const mine = (what: Parameters<typeof change>[1]) => !signal.aborted && change(id, what);
      const got = onAsk(text, {
        signal,
        before,
        to,
        wait: (now) => mine({ wait: now }),
        add: (extra) => mine(extra),
      });

      if (isStream(got)) {
        for await (const piece of got) {
          if (signal.aborted) return;
          mine((line) => ({ text: line.text + piece }));
        }
        return;
      }
      const reply = await got;
      mine(typeof reply === 'string' ? { text: reply } : reply);
    });
  };

  const findPerson = (origin?: DOMRect) => {
    if (run.current || !onPerson || person) return;
    const before = said(lines);
    add({ who: 'you', text: words.ask, state: 'done', origin });

    void work('agent', words.find, words.nobody, async (id, signal) => {
      const found = await onPerson(before, signal);
      if (signal.aborted) return;
      change(id, { text: words.here.replace('{name}', found.name) });
      setPerson(found);
      if (found.hello) setTimeout(() => add({ who: 'person', text: found.hello!, state: 'done' }), 1300);
    });
  };

  /** What is there stays. A line without a word goes. */
  const stop = () => {
    run.current?.abort();
    run.current = null;
    setBusy(false);
    setLines((old) =>
      old
        .filter((line) => line.state !== 'live' || line.text)
        .map((line) => (line.state === 'live' ? { ...line, state: 'done' } : line)),
    );
  };

  /** Something that comes from outside: a person of your team writes. */
  const say = (text: string, who: 'agent' | 'person' = 'person') => {
    add({ who, text, state: 'done' });
    onNew();
  };

  return { lines, person, busy, send, findPerson, stop, say, change, setPerson };
}
