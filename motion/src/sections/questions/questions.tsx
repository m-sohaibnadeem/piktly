import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { cx, messageOf, useSeen, useServed } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { glide } from '../../foundation/springs';
import { Fit, Written } from '../../foundation/written';
import { createUnravel, type Unravel } from './unravel';
import './questions.css';

export type Question = {
  q: string;
  a: ReactNode;
  /** With this in the address, the question is open: /help#prices */
  id?: string;
};

const WORDS = {
  other: 'Something else',
  ask: 'Ask',
  hint: 'Write it in your own words.',
  maybe: 'It may be up there already.',
  wait: 'Looking it up.',
  fail: 'That didn’t get through. Your question is still here.',
};

export type QuestionsWords = typeof WORDS;

export type QuestionsProps = {
  items: Question[];
  /**
   * People can ask something of their own. Return the answer, from your help pages, an assistant or a
   * person: it is written like the others.
   */
  onAsk?: (question: string) => Promise<ReactNode>;
  /** Several may be open at once. */
  many?: boolean;
  /** The first one is open. */
  defaultOpen?: number[];
  onOpen?: (open: number[]) => void;
  /** The level of the headings. */
  level?: 2 | 3 | 4;
  words?: Partial<QuestionsWords>;
  className?: string;
};

type Asked = { n: number; q: string; a: ReactNode; busy: boolean };

const split = (query: string) => {
  const match = /^([\s\S]*?)\s*([?？؟]?)$/.exec(query.trim())!;
  const cut = match[1].lastIndexOf(' ') + 1;
  return { before: match[1].slice(0, cut), last: match[1].slice(cut), mark: match[2] };
};

const EMPTY = new Set(
  'the and for are you can does how what when where which who why with that this from have has not our your will was get got any all about there them they into than then its'.split(
    ' ',
  ),
);

const wordsOf = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter((word) => !EMPTY.has(word));

const same = (a: string, b: string) =>
  a.startsWith(b) ||
  (b.length > 4 && a.length > 3 && b.startsWith(a)) ||
  (a.length > 4 && b.length > 4 && a.slice(0, 5) === b.slice(0, 5));

/**
 * Every question mark is a thread. Press a question, and its point runs through the answer, pulls the
 * thread out of the question mark, and becomes the full stop.
 */
export function Questions({
  items,
  onAsk,
  many,
  defaultOpen = [],
  onOpen,
  level = 3,
  words,
  className,
}: QuestionsProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const work = useRef<Unravel | null>(null);
  const served = useServed();
  const seen = useSeen(root, 0.15);
  const [open, setOpen] = useState(defaultOpen);
  const [live, setLive] = useState(false);
  const [asked, setAsked] = useState<Asked[]>([]);
  const [text, setText] = useState('');
  const [bad, setBad] = useState('');
  const count = useRef(0);
  const now = useRef(open);

  useIsoLayoutEffect(() => {
    now.current = open;
  });

  const Heading = `h${level}` as 'h3';
  const key = items.map((item) => item.q).join('\n');
  const all: (Question & { busy?: boolean; n?: number })[] = [...items, ...asked];
  const busy = asked.some((candidate) => candidate.busy);

  const put = (next: number[]) => {
    setOpen(next);
    onOpen?.(next);
  };

  const press = (i: number) =>
    put(open.includes(i) ? open.filter((position) => position !== i) : many ? [...open, i] : [i]);

  useIsoLayoutEffect(() => {
    const unravel = createUnravel(root.current!);
    work.current = unravel;
    unravel.fit();
    unravel.set((i) => now.current.includes(i), true);
    setLive(true);
    const resizeObserver = new ResizeObserver(() => unravel.fit());
    resizeObserver.observe(root.current!);
    void document.fonts?.ready.then(() => work.current === unravel && unravel.fit());

    return () => {
      resizeObserver.disconnect();
      unravel.end();
      work.current = null;
    };
  }, [key]);

  useIsoLayoutEffect(() => {
    work.current?.fit();
  }, [asked, text]);

  useIsoLayoutEffect(() => {
    work.current?.wait((i) => !!asked[i - items.length]?.busy);
    work.current?.set((i) => open.includes(i));
  }, [open, asked]);

  useIsoLayoutEffect(() => {
    if (seen) work.current?.show(served);
  }, [seen, key]);

  useEffect(() => {
    const look = () => {
      const i = items.findIndex((item) => item.id && location.hash === '#' + item.id);
      if (i >= 0 && !now.current.includes(i)) setOpen((previous) => (many ? [...previous, i] : [i]));
    };

    look();
    addEventListener('hashchange', look);
    return () => removeEventListener('hashchange', look);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const keys = (event: KeyboardEvent) => {
    const list = [...root.current!.querySelectorAll<HTMLElement>('[data-one] button[aria-expanded]')];

    if (event.target === area.current) {
      if (event.key === 'ArrowUp' && !text.includes('\n') && area.current!.selectionStart === 0) {
        event.preventDefault();
        list[list.length - 1]?.focus();
      }

      return;
    }

    const i = list.indexOf(event.target as HTMLElement);
    if (i < 0) return;
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();

    if (to === list.length && area.current) area.current.focus();
    else list[(to + list.length) % list.length].focus();
  };

  /* While you write, the questions that are not like yours step back. */
  const mine = wordsOf(text);

  const like = all.map((it) => {
    const there = wordsOf(it.q + ' ' + (typeof it.a === 'string' ? it.a : ''));
    return mine.filter((value) => there.some((candidate) => same(candidate, value))).length;
  });

  const found = mine.length > 0 && like.some((k) => k > 0);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const said = text.trim().replace(/\s+/g, ' ');
    if (!onAsk || !said || busy) return;
    const query = /[?？؟]$/.test(said) ? said : said + '?';
    const number = ++count.current;
    const at = all.length;
    const element = form.current!;
    const high = element.offsetHeight;
    setBad('');
    setText('');
    setAsked((previous) => [...previous, { n: number, q: query, a: null, busy: true }]);

    /* Your question stays where you wrote it, and an empty one comes out from under it. */
    if (!calm)
      requestAnimationFrame(() =>
        animate(element, { y: [-high * 0.55, 0], opacity: [0, 1] }, glide).then(() => {
          element.style.transform = '';
        }),
      );

    try {
      const result = await onAsk(query);
      if (!root.current) return;

      setAsked((previous) =>
        previous.map((otherAsked) =>
          otherAsked.n === number ? { ...otherAsked, a: result, busy: false } : otherAsked,
        ),
      );

      requestAnimationFrame(() => put(many ? [...now.current, at] : [at]));
    } catch (reason) {
      if (!root.current) return;
      setAsked((previous) => previous.filter((candidate) => candidate.n !== number));
      setText(said);
      setBad(messageOf(reason, labels.fail));
      area.current?.focus();
    }
  };

  const hint = bad || (busy ? labels.wait : found ? labels.maybe : labels.hint);
  const mirror = split(text || labels.other);

  const row = (item: ReturnType<typeof split>) => (
    <span>
      {item.before}
      <span className="pkm-qa-end">
        {item.last}
        <span data-mark="" aria-hidden={item.mark ? undefined : true}>
          {item.mark || '?'}
        </span>
      </span>
    </span>
  );

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-qa', className)}
      data-live={live || undefined}
      onKeyDown={keys}
    >
      {all.map((it, i) => {
        const on = open.includes(i);

        return (
          <div
            key={it.n ?? it.id ?? it.q}
            className="pkm-qa-one"
            id={it.id}
            data-one
            data-own={it.n ? '' : undefined}
            data-on={on || undefined}
            data-off={found && !like[i] && !on ? '' : undefined}
          >
            <Heading>
              <button
                type="button"
                id={`${id}${i}q`}
                aria-expanded={on}
                aria-controls={`${id}${i}a`}
                aria-busy={it.busy || undefined}
                onClick={() => !it.busy && press(i)}
                onPointerEnter={() => work.current?.hop(i)}
                onFocus={() => work.current?.hop(i)}
              >
                {row(split(it.q))}
              </button>
            </Heading>
            <Fold open={on} id={`${id}${i}a`}>
              <div className="pkm-qa-text" role="region" aria-labelledby={`${id}${i}q`} data-words="">
                {it.a}
              </div>
            </Fold>
            <svg data-thread="" aria-hidden="true">
              <path />
              <circle r="0" />
            </svg>
          </div>
        );
      })}
      {onAsk && (
        <form
          ref={form}
          className="pkm-qa-one pkm-qa-ask"
          data-one=""
          data-asks=""
          data-empty={text ? undefined : ''}
          onSubmit={send}
        >
          <label className="pkm-qa-write">
            <span aria-hidden="true">{row(mirror)}</span>
            <textarea
              ref={area}
              rows={1}
              value={text}
              aria-label={labels.other}
              aria-describedby={id + 'h'}
              enterKeyHint="send"
              onChange={(event) => {
                setText(event.target.value.replace(/\n/g, ' '));
                setBad('');
              }}
              onFocus={() => work.current?.hop(all.length)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send();
                }
              }}
            />
          </label>
          <div className="pkm-qa-foot">
            <p data-bad={bad ? '' : undefined}>
              <Written text={hint} />
              <span id={id + 'h'} className="pkm-sr" role="status">
                {hint}
              </span>
            </p>
            <button
              type="submit"
              className="pkm-pill"
              data-small=""
              data-strong=""
              disabled={!text.trim() || busy}
              aria-label={labels.ask}
            >
              <Fit text={labels.ask} />
            </button>
          </div>
          <svg data-thread="" aria-hidden="true">
            <path />
            <circle r="0" />
          </svg>
        </form>
      )}
    </div>
  );
}
