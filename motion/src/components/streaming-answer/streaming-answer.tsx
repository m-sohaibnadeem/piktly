import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion } from 'motion/react';
import { Ink, type InkShape } from '../../foundation/ink';
import { Nib, type NibHandle } from '../../foundation/nib';
import { Figures } from '../../foundation/numeral';
import { Fit, Written } from '../../foundation/written';
import { feel, glide, snap } from '../../foundation/springs';
import { WORD, type Block, type Inline } from './markdown';
import { highlight } from '../../foundation/highlight';
import { hostOf, webLink } from '../../foundation/link';
import { useCalm, useChange } from '../../foundation/base';
import { createReader } from './reader';
import './streaming-answer.css';

export type Source = {
  /** The number in the text: "[1]". */
  id: string;
  title: string;
  url: string;
  /** A line or two from the page. */
  note?: string;
};

export type StreamingAnswerProps = {
  /** Everything that has arrived so far, as Markdown. */
  text: string;
  status: 'streaming' | 'done' | 'stopped' | 'failed';
  sources?: Source[];
  /** What went wrong, when it failed. */
  error?: string;
  /** One more thing in the row under it, once it is written: `AnswerFeedback`. */
  extra?: ReactNode;
  /** Write a new version. */
  onAgain?: () => void;
  /** Pick up where it was cut off. */
  onContinue?: () => void;
  rating?: 'good' | 'bad' | null;
  onRate?: (r: 'good' | 'bad' | null) => void;
  /** Older and newer versions of the same answer. */
  version?: { at: number; of: number; onGo: (at: number) => void };
  /** Every word is on the page now, not only received. */
  onWritten?: () => void;
};

export function StreamingAnswer({
  text,
  status,
  sources = [],
  error,
  extra,
  onAgain,
  onContinue,
  rating,
  onRate,
  version,
  onWritten,
}: StreamingAnswerProps) {
  const live = status === 'streaming';
  const calm = useCalm();
  const [read] = useState(createReader);
  const blocks = useMemo(() => read(text, live), [read, text, live]);
  const total = blocks.reduce((sum, block) => sum + block.n, 0);

  /* Words arrive in gusts and are written at an even pace: faster when more is waiting, never ahead of what
     is there. */
  const [shown, setShown] = useState(live ? 0 : total);

  const penRef = useRef({ at: live ? 0 : total, total, live, run: 0, end: 0, stale: 0 });
  const [born, setBorn] = useState(live);
  const [run, setRun] = useState(0);
  const [flip, setFlip] = useState(0);
  const [cite, setCite] = useState<{ block: number; key: string; ids: string[] } | null>(null);

  /* Another version, not more of the same: it is written from the start. */
  useChange(text, (before) => {
    if (text.startsWith(before.slice(0, Math.max(0, before.length - 1)))) return;
    setShown(live ? 0 : total);
    setBorn(live);
    setRun(run + 1);
    setFlip(live ? 0 : flip + 1);
    setCite(null);
  });

  if (live && !born) setBorn(true);
  const seen = calm ? total : Math.min(shown, total);
  const written = !live && seen >= total;
  const nib = useRef<NibHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);

  useInsertionEffect(() => {
    const pen = penRef.current;
    if (pen.run !== run) Object.assign(pen, { run, at: live ? 0 : total, live });

    /* All of it is there: the rest is written in less than a second. */
    if (pen.live && !live) pen.end = Math.max(28, (total - pen.at) / 0.7);

    pen.total = total;
    pen.live = live;
  });

  useEffect(() => {
    const pen = penRef.current;
    if (written) return;
    if (calm) return;

    let raf = 0;
    let last = 0;

    const frame = (ms: number) => {
      const dt = Math.min(0.1, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      const left = pen.total - pen.at;

      if (left > 0) {
        pen.stale = 0;

        pen.at = Math.min(pen.total, pen.at + dt * (pen.live ? Math.max(11, left * 2.4) : pen.end));

        setShown(Math.floor(pen.at + 1e-6));
      } else pen.stale += dt;

      nib.current?.mood(pen.live && (pen.stale > 0.35 || pen.total === 0) ? 'wait' : 'write');

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [written, calm]);

  /* The pen goes to the end of the last word, and when it is done, down to draw the buttons. */
  const place = useCallback(() => {
    const element = box.current;
    const currentNib = nib.current;
    if (!element || !currentNib) return;
    const rect = element.getBoundingClientRect();
    const end = lastWord(body.current!);
    const w = element.clientWidth;

    if (!end) {
      currentNib.to(0, 20, 30);
      return;
    }

    const x = Math.min(end.right - rect.left, w - 12);
    currentNib.to(x, end.bottom - rect.top - (end.height - 11) / 2 + 1, w - x + 2, end.code);
  }, []);

  useLayoutEffect(() => {
    if (!written) place();
  }, [seen, written, place, blocks]);

  useEffect(() => {
    if (written) return;
    const resizeObserver = new ResizeObserver(place);
    resizeObserver.observe(box.current!);
    return () => resizeObserver.disconnect();
  }, [written, place]);

  const wrote = useRef(written);
  const told = useRef(onWritten);

  useInsertionEffect(() => {
    told.current = onWritten;
  });

  useEffect(() => {
    if (written && !wrote.current) {
      const currentNib = nib.current;
      const element = box.current;
      const target = foot.current;

      if (currentNib) {
        if (element && target) {
          const rect = element.getBoundingClientRect();
          const bounds = target.getBoundingClientRect();
          currentNib.to(bounds.left - rect.left + 4, bounds.top - rect.top + 28, 30);
        }

        const timer = setTimeout(() => currentNib.mood('gone'), 90);
        told.current?.();
        wrote.current = true;
        return () => clearTimeout(timer);
      }
    }

    wrote.current = written;
  }, [written]);

  /* A source opens between the lines, right under the words it belongs to. */
  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources]);

  const onCite = useCallback(
    (block: number, key: string, ids: string[]) =>
      setCite((previous) =>
        previous && previous.block === block && previous.key === key ? null : { block, key, ids },
      ),
    [],
  );

  /* Going to another version: the words are written over, and the box grows or shrinks with them. */
  const high = useRef(0);

  useLayoutEffect(() => {
    const element = body.current!;
    const h = element.offsetHeight;

    if (flip && high.current && high.current !== h) {
      const timeline = animate(
        element,
        { height: [high.current, h] },
        {
          ...glide,
          onComplete: () => {
            element.style.height = '';
          },
        },
      );

      high.current = h;

      return () => {
        timeline.stop();
        element.style.height = '';
      };
    }
  }, [flip]);

  useLayoutEffect(() => {
    high.current = body.current!.offsetHeight;
  });

  return (
    <MotionConfig reducedMotion="user">
      <div ref={box} className="pkm-answer" data-status={status} aria-busy={!written}>
        <div ref={body} className="pkm-writing" key={flip} data-flip={flip || undefined}>
          {blocks.map(({ block, n: count, from }, i) => {
            const show = Math.min(seen - from, count);
            if (show <= 0) return null;

            return (
              <Piece
                key={`${run}-${i}`}
                block={block}
                at={i}
                show={show >= count ? Infinity : show}
                born={born}
                sources={byId}
                open={cite?.block === i ? cite : null}
                onCite={onCite}
              />
            );
          })}
        </div>
        {(born || !written) && <Nib ref={nib} />}
        <Foot
          foot={foot}
          ready={written}
          drawn={!born}
          {...{ text, status, sources, error, extra, onAgain, onContinue, rating, onRate, version }}
        />
        <span className="pkm-sr" role="status">
          {status === 'streaming'
            ? 'Writing an answer'
            : status === 'failed'
              ? (error ?? 'The answer was cut off')
              : status === 'stopped'
                ? 'Stopped'
                : written && born
                  ? 'Answer ready'
                  : ''}
        </span>
      </div>
    </MotionConfig>
  );
}

/** The box of the last visible character. */
function lastWord(root: HTMLElement) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, (node) =>
    node.parentElement!.closest('[data-skip]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  );

  let textNode = walk.lastChild() as Text | null;
  while (walk.lastChild()) textNode = walk.currentNode as Text;
  while (textNode && !textNode.data.trim()) textNode = walk.previousNode() as Text | null;
  if (!textNode) return null;
  const end = textNode.data.trimEnd().length;
  const range = document.createRange();
  range.setStart(textNode, end - 1);
  range.setEnd(textNode, end);
  const { right, bottom, height } = [...range.getClientRects()].at(-1) ?? range.getBoundingClientRect();
  return { right, bottom, height, code: !!textNode.parentElement!.closest('pre') };
}

/* ---------- blocks ---------- */
type Open = { key: string; ids: string[] } | null;

type PieceProps = {
  block: Block;
  at: number;
  /** How many words may be seen. */
  show: number;
  born: boolean;
  sources: Map<string, Source>;
  open: Open;
  onCite: (block: number, key: string, ids: string[]) => void;
};

/** Counts words while it draws, so that a block can be shown up to any word. */
type Pen = {
  left: number;
  i: number;
  words: boolean;
  born: boolean;
  /** Where the open source goes: after this word. */
  slot: number;
  card: ReactNode;
  chip: (ids: string[], raw: string, key: string) => ReactNode;
};

const Piece = memo(
  function Piece({ block, at, show, born, sources, open, onCite }: PieceProps) {
    const root = useRef<HTMLDivElement>(null);
    const id = useId();
    const [slot, setSlot] = useState(-1);
    const [stay, setStay] = useState<Open>(null);
    const now = open ?? stay; // the card stays until it has closed
    if (open && open !== stay) setStay(open);

    /* Find the last word on the line of the number that was pressed. */
    const measure = useCallback(() => {
      const element = root.current;
      if (!element || !now) return;
      const chip = element.querySelector<HTMLElement>(`[data-cite="${now.key}"]`);
      if (!chip) return;
      if (chip.closest('td, th, h1, h2, h3, h4')) {
        setSlot(-2);
        return;
      }

      const words = [...element.querySelectorAll<HTMLElement>('[data-i]')];
      const index = words.indexOf(chip);

      const y = (target: HTMLElement) => {
        const clientRects = target.getClientRects();
        return clientRects[clientRects.length - 1];
      };

      const base = y(chip).bottom;
      let end = index;

      for (let j = index + 1; j < words.length; j++) {
        if (words[j].closest('li, p') !== chip.closest('li, p') || Math.abs(y(words[j]).bottom - base) > 9)
          break;

        end = j;
      }

      let word: HTMLElement | undefined = words[end];

      if (word.closest('a, del')) {
        setSlot(-2);
        return;
      }

      setSlot(Number(word.dataset.i));
      word = undefined;

      element.style.setProperty(
        '--at',
        `${chip.getBoundingClientRect().left + chip.offsetWidth / 2 - (chip.closest('li, p') as HTMLElement).getBoundingClientRect().left}px`,
      );
    }, [now]);

    useLayoutEffect(() => {
      if (open) measure();
    }, [open, measure]);

    if (!now && slot !== -1) setSlot(-1);

    useEffect(() => {
      if (!now) return;

      let w = root.current!.clientWidth;

      const resizeObserver = new ResizeObserver(() => {
        const width = root.current?.clientWidth ?? w;

        if (width !== w) {
          w = width;
          setStay(null);
          setSlot(-1);
          if (open) onCite(at, open.key, open.ids);
        }
      });

      resizeObserver.observe(root.current!);
      return () => resizeObserver.disconnect();
    }, [now, open, onCite, at]);

    const card =
      now && slot !== -1 ? (
        <Card
          id={id}
          on={!!open}
          sources={now.ids.map((value) => sources.get(value)).filter((source) => !!source)}
          line={slot >= 0}
          onGone={() => {
            setStay(null);
            setSlot(-1);
          }}
        />
      ) : null;

    const pen: Pen = {
      left: show,
      i: 0,
      words: born || !!now,
      born,
      slot,
      card,
      chip: (ids, raw, key) => {
        const known = ids.filter((value) => sources.has(value));
        if (!known.length) return raw;
        const on = open?.key === key;

        return (
          <button
            type="button"
            className="pkm-cite"
            data-cite={key}
            data-i={pen.i}
            aria-expanded={on}
            aria-controls={on ? id : undefined}
            aria-label={`Source ${known.join(', ')}: ${sources.get(known[0])!.title}`}
            onClick={() => onCite(at, key, known)}
          >
            <span>{known.join(' ')}</span>
          </button>
        );
      },
    };

    return (
      <div ref={root} className="pkm-piece">
        {draw(block, pen, show < Infinity)}
        {slot === -2 && card}
      </div>
    );
  },
  (a, b) =>
    a.block === b.block &&
    a.show === b.show &&
    a.born === b.born &&
    a.open === b.open &&
    a.sources === b.sources &&
    a.at === b.at,
);

function draw(block: Block, pen: Pen, going: boolean): ReactNode {
  if (block.t === 'p') return <p>{ink(block.kids, pen)}</p>;
  if (block.t === 'h') {
    const Heading = (['h2', 'h3', 'h4'] as const)[Math.min(2, Math.max(0, block.level - 2))];
    return <Heading>{ink(block.kids, pen)}</Heading>;
  }

  if (block.t === 'hr') {
    pen.left--;
    pen.i++;

    return (
      <svg className="pkm-rule" aria-hidden="true">
        <line x2="100%" y1="1" y2="1" pathLength={1} data-born={pen.born || undefined} />
      </svg>
    );
  }

  if (block.t === 'quote') return <blockquote>{several(block.kids, pen, going)}</blockquote>;
  if (block.t === 'code') {
    const all = pen.left === Infinity;
    let text = block.s;

    if (!all) {
      let count = 0;
      let end = 0;

      for (const match of text.matchAll(WORD)) {
        if (count++ >= pen.left) break;
        end = match.index + match[0].trimEnd().length;
      }

      text = text.slice(0, end);
    }

    const n = Math.max(1, block.s.match(WORD)?.length ?? 0);
    pen.left -= n;
    pen.i += n;
    return <Code text={text} whole={block.s} lang={block.lang} born={pen.born} />;
  }

  if (block.t === 'list') {
    const L = block.ordered ? 'ol' : 'ul';
    const items = [];

    for (let index = 0; index < block.items.length && pen.left > 0; index++) {
      const item = block.items[index];
      const from = pen.left;
      const at = pen.i;
      const kids = several(item.kids, pen, going, true);

      if (pen.i === at) {
        pen.i++;
        pen.left = from - 1;
      }

      items.push(
        <li
          key={index}
          data-born={pen.born || undefined}
          data-task={item.task === undefined ? undefined : item.task ? 'done' : 'open'}
        >
          {item.task === undefined ? (
            <i data-skip aria-hidden>
              {block.ordered ? `${block.start + index}.` : ''}
            </i>
          ) : (
            <>
              <Ink shape={item.task ? 'check' : null} size={16} weight={1.4} />
              <span className="pkm-sr" data-skip>
                {item.task ? 'Done: ' : 'To do: '}
              </span>
            </>
          )}
          <div>{kids}</div>
        </li>,
      );
    }

    return <L start={block.ordered && block.start !== 1 ? block.start : undefined}>{items}</L>;
  }

  const row = (list: Inline[][], key: number, head?: boolean) => {
    if (pen.left <= 0) return null;
    const from = pen.left;
    const at = pen.i;
    const C = head ? 'th' : 'td';

    const cells = list.map((inlines, index) => (
      <C key={index} scope={head ? 'col' : undefined} style={{ textAlign: block.align[index] }}>
        {pen.left > 0 && ink(inlines, pen)}
      </C>
    ));

    if (pen.i === at) {
      pen.i++;
      pen.left = from - 1;
    }

    return (
      <tr key={key} data-born={pen.born || undefined}>
        {cells}
      </tr>
    );
  };

  const head = row(block.head, -1, true);

  return (
    <Grow on={pen.born} className="pkm-table">
      <table>
        <thead>{head}</thead>
        <tbody>{block.rows.map((list, index) => row(list, index))}</tbody>
      </table>
    </Grow>
  );
}

const several = (kids: Block[], pen: Pen, going: boolean, tight = false) =>
  kids.map((kid, i) =>
    pen.left <= 0 ? null : tight && kid.t === 'p' ? (
      <p key={i}>{ink(kid.kids, pen)}</p>
    ) : (
      <Fragment key={i}>{draw(kid, pen, going)}</Fragment>
    ),
  );

function ink(nodes: Inline[], pen: Pen, path = ''): ReactNode[] {
  const out: ReactNode[] = [];

  const slot = (key: string) => {
    if (pen.card && pen.i - 1 === pen.slot) out.push(<Fragment key={'card' + key}>{pen.card}</Fragment>);
  };

  nodes.forEach((node, x) => {
    if (pen.left <= 0) return;
    const key = path + x;

    if (node.t === 'text') {
      const words = node.s.match(WORD);

      if (!words) {
        out.push(node.s);
        return;
      }

      if (!pen.words) {
        const take = words.slice(0, pen.left === Infinity ? undefined : pen.left);
        out.push(take.join(''));
        pen.left -= words.length;
        pen.i += words.length;
        return;
      }

      words.forEach((word, index) => {
        if (pen.left <= 0) return;
        const glue = /^\s/.exec(word) ? ' ' : '';
        if (glue) out.push(' ');

        out.push(
          <span key={`${key}.${index}`} className={pen.born ? 'pkm-w' : undefined} data-i={pen.i}>
            {glue ? word.trimStart() : word}
          </span>,
        );

        pen.left--;
        pen.i++;
        slot(`${key}.${index}`);
      });
    } else if (node.t === 'code') {
      out.push(
        <code key={key} className={pen.born ? 'pkm-w' : undefined} data-i={pen.i}>
          {node.s}
        </code>,
      );

      pen.left--;
      pen.i++;
      slot(key);
    } else if (node.t === 'cite') {
      out.push(<Fragment key={key}>{pen.chip(node.ids, node.raw, key)}</Fragment>);
      pen.left--;
      pen.i++;
      slot(key);
    } else if (node.t === 'br') out.push(<br key={key} />);
    else {
      const before = pen.left;
      const kids = ink(node.kids, pen, key + '-');

      if (before > 0)
        out.push(
          node.t === 'a' ? (
            node.href ? (
              <a
                key={key}
                href={node.href}
                target={/^https?:/.test(node.href) ? '_blank' : undefined}
                rel="noreferrer"
              >
                {kids}
              </a>
            ) : (
              <a key={key}>{kids}</a>
            )
          ) : node.t === 'b' ? (
            <strong key={key}>{kids}</strong>
          ) : node.t === 'i' ? (
            <em key={key}>{kids}</em>
          ) : (
            <del key={key}>{kids}</del>
          ),
        );
    }
  });

  return out;
}

/** A box that follows its contents instead of jumping a line at a time. */
function Grow({ children, className, on }: { children: ReactNode; className: string; on: boolean }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!on) return;
    const element = outer.current!;
    const target = inner.current!;
    element.style.height = `${Math.min(target.offsetHeight, 24)}px`;

    const resizeObserver = new ResizeObserver(() => {
      element.style.height = `${target.offsetHeight}px`;
    });

    resizeObserver.observe(target);
    return () => resizeObserver.disconnect();
  }, [on]);

  return (
    <div ref={outer} className={'pkm-grow ' + className}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

function useCopy() {
  const [state, set] = useState<'rest' | 'done' | 'failed'>('rest');
  const refObject = useRef(0);
  useEffect(() => () => clearTimeout(refObject.current), []);

  return [
    state,
    async (text: string) => {
      clearTimeout(refObject.current);

      try {
        await navigator.clipboard.writeText(text);
        set('done');
      } catch {
        set('failed');
      }

      refObject.current = window.setTimeout(() => set('rest'), 1800);
    },
  ] as const;
}

const COPY = { rest: 'copy', done: 'check', failed: 'cross' } as const;
const COPIED = { rest: 'Copy', done: 'Copied', failed: 'Couldn’t copy' };

function Code({ text, whole, lang, born }: { text: string; whole: string; lang: string; born: boolean }) {
  const lines = useMemo(() => highlight(text, lang), [text, lang]);
  const [state, copy] = useCopy();
  const ready = text.trimEnd() === whole.trimEnd();

  return (
    <Grow on={born} className="pkm-code">
      <div className="pkm-code-head" data-skip>
        <span>{lang || 'Code'}</span>
        <button
          type="button"
          onClick={() => copy(whole)}
          data-state={state}
          data-off={!ready || undefined}
          aria-label={`${COPIED[state]} code`}
        >
          <Ink shape={ready ? COPY[state] : null} size={16} weight={1.35} />
          <Fit text={COPIED[state]} />
        </button>
      </div>
      <pre tabIndex={0} role="region" aria-label={`${lang || ''} code`}>
        <code className="pkm-tokens">
          {lines.map((line, i) => (
            <span key={i} className="pkm-row" data-born={born || undefined}>
              {line.map((token, index) =>
                token.k ? (
                  <span key={index} data-k={token.k}>
                    {token.s}
                  </span>
                ) : (
                  token.s
                ),
              )}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </Grow>
  );
}

/** The page behind a number, opened between two lines. */
function Card({
  id,
  on,
  sources,
  line,
  onGone,
}: {
  id: string;
  on: boolean;
  sources: Source[];
  line: boolean;
  onGone: () => void;
}) {
  return (
    <motion.span
      id={id}
      data-skip
      role="group"
      aria-label="Source"
      className="pkm-card"
      data-line={line || undefined}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
      transition={{ ...glide, opacity: { duration: on ? 0.2 : 0.15 } }}
      onAnimationComplete={() => {
        if (!on) onGone();
      }}
      inert={!on}
    >
      <span className="pkm-card-in">
        {line && (
          <svg aria-hidden="true" width="14" height="10" viewBox="0 0 14 10">
            <motion.path
              d="M0 9.25C4.5 9.25 5 1 7 1S9.5 9.25 14 9.25"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.35, delay: 0.08 }}
            />
          </svg>
        )}
        {sources.map((source) => (
          <a key={source.id} href={webLink(source.url)} target="_blank" rel="noreferrer">
            <b>{source.title}</b>
            <small>{hostOf(source.url)}</small>
            {source.note && <span>{source.note}</span>}
          </a>
        ))}
      </span>
    </motion.span>
  );
}

/* ---------- what you can do with it ---------- */
type FootProps = Omit<StreamingAnswerProps, 'onWritten' | 'sources'> & {
  sources: Source[];
  foot: { current: HTMLDivElement | null };
  ready: boolean;
  /** It was already there: do not draw the buttons one by one. */
  drawn: boolean;
};

function Foot({
  foot,
  ready,
  drawn,
  text,
  status,
  sources,
  error,
  extra,
  onAgain,
  onContinue,
  rating,
  onRate,
  version,
}: FootProps) {
  const [state, copy] = useCopy();
  const [list, setList] = useState(false);
  const id = useId();
  const cut = status === 'stopped' || status === 'failed';

  if (!ready && list) setList(false);

  let order = 0;
  const step = () => (drawn ? 0 : 0.12 + 0.07 * order++);

  const Btn = ({
    shape,
    label,
    on,
    press,
    delay,
  }: {
    shape: InkShape;
    label: string;
    on?: boolean;
    press: () => void;
    delay: number;
  }) => (
    <motion.button
      type="button"
      className="pkm-do"
      aria-label={label}
      title={label}
      aria-pressed={on}
      whileTap={{ scale: 0.86 }}
      transition={snap}
      onClick={press}
    >
      <Ink shape={ready ? shape : null} size={18} weight={1.4} delay={delay} />
    </motion.button>
  );

  return (
    <div className="pkm-foot" data-ready={ready || undefined}>
      <AnimatePresence initial={false}>
        {ready && cut && (
          <motion.p
            key="cut"
            className="pkm-cut"
            data-bad={status === 'failed' || undefined}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={glide}
          >
            <span>
              <Ink shape={status === 'failed' ? 'cross' : 'rest'} size={18} weight={1.5} />
              <span>
                {status === 'failed' ? (error ?? 'The connection was lost.') : 'You stopped this answer.'}
              </span>
              {onContinue && (
                <button type="button" onClick={onContinue}>
                  Keep going
                </button>
              )}
            </span>
          </motion.p>
        )}
      </AnimatePresence>
      <div ref={foot} className="pkm-dos" data-extra={!!extra || undefined} inert={!ready}>
        {text && (
          <>
            {Btn({
              shape: COPY[state],
              label: state === 'rest' ? 'Copy answer' : COPIED[state],
              press: () => copy(text),
              delay: step(),
            })}
          </>
        )}
        {onRate &&
          status === 'done' &&
          (['good', 'bad'] as const).map((value) => (
            <Fragment key={value}>
              {Btn({
                shape: value,
                label: value === 'good' ? 'Good answer' : 'Bad answer',
                on: rating === value,
                press: () => onRate(rating === value ? null : value),
                delay: step(),
              })}
            </Fragment>
          ))}
        {onAgain && Btn({ shape: 'again', label: 'Write it again', press: onAgain, delay: step() })}
        {version && version.of > 1 && (
          <span className="pkm-version" role="group" aria-label={`Version ${version.at} of ${version.of}`}>
            <button
              type="button"
              aria-label="Older version"
              disabled={version.at <= 1}
              onClick={() => version.onGo(version.at - 1)}
            >
              <Ink shape={ready ? 'left' : null} size={18} weight={1.4} delay={step()} />
            </button>
            <span aria-hidden>
              <Figures value={version.at} size={14} weight={1.25} live /> of{' '}
              <Figures value={version.of} size={14} weight={1.25} live />
            </span>
            <button
              type="button"
              aria-label="Newer version"
              disabled={version.at >= version.of}
              onClick={() => version.onGo(version.at + 1)}
            >
              <Ink shape={ready ? 'right' : null} size={18} weight={1.4} delay={step()} />
            </button>
          </span>
        )}
        {extra && (
          <motion.div
            className="pkm-extra"
            initial={false}
            animate={{ opacity: ready ? 1 : 0 }}
            transition={{ delay: ready ? step() : 0, duration: 0.3 }}
          >
            {extra}
          </motion.div>
        )}
        {sources.length > 0 && (
          <button
            type="button"
            className="pkm-sources"
            aria-expanded={list}
            aria-controls={id}
            onClick={() => setList(!list)}
          >
            <Written text={`${sources.length} ${sources.length === 1 ? 'source' : 'sources'}`} />
            <span className="pkm-ghost">
              {sources.length} {sources.length === 1 ? 'source' : 'sources'}
            </span>
          </button>
        )}
      </div>
      <motion.ol
        id={id}
        className="pkm-list"
        inert={!list}
        initial={false}
        animate={{ height: list ? 'auto' : 0, opacity: list ? 1 : 0 }}
        transition={{ ...glide, opacity: { duration: 0.2 } }}
      >
        {sources.map((source) => (
          <li key={source.id}>
            <a href={webLink(source.url)} target="_blank" rel="noreferrer">
              <i>{source.id}</i>
              <b>{source.title}</b>
              <small>{hostOf(source.url)}</small>
            </a>
          </li>
        ))}
      </motion.ol>
    </div>
  );
}
