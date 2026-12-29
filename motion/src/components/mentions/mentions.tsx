import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { match } from '../../foundation/match';
import { glide, snap } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import { Face } from './face';
import {
  NARROW,
  asking,
  endOf,
  follow,
  loose,
  newKey,
  toDoc,
  toValue,
  word,
  type Doc,
  type Mark,
  type Mention,
  type MentionValue,
} from './text';
import { R, REACH, createBubble, dot, type Bubble, type Spot } from './bubble';
import './mentions.css';

export type { Mention, MentionValue } from './text';

export type MentionFieldProps = {
  /** Everyone and everything that can be meant, in the order you want them. */
  items: Mention[];
  /** Looks further than `items`, for example on your server. Called when the typing pauses. */
  search?: (text: string, o: { signal: AbortSignal }) => Promise<Mention[]>;
  value?: MentionValue;
  defaultValue?: MentionValue;
  onChange?: (value: MentionValue) => void;
  /**
   * Shows the send button. Return a promise: the field is only emptied when it has resolved. Throw an Error
   * to say what went wrong.
   */
  onSend?: (value: MentionValue) => unknown;
  /**
   * What the Enter key does. With `line`, ⌘ Enter or Ctrl Enter sends. On touch screens Enter is always a
   * new line.
   */
  enter?: 'send' | 'line';
  label?: string;
  placeholder?: string;
  sendLabel?: string;
  mentionLabel?: string;
  /** Said when no one fits. */
  none?: (text: string) => string;
  /** Rows before it scrolls. */
  rows?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  /** For a plain form: sends the text under this name. */
  name?: string;
  className?: string;
};

type Entry = { key: string; y: number; h: number } & (
  { kind: 'title'; text: string } | { kind: 'row'; item: Mention; at: number[] }
);

type Box = { x: number; y: number; h: number };

/** A face and a name on their way between the list and the text. */
type Flight = {
  id: number;
  item: Mention;
  back: boolean;
  face: Box;
  name: Box;
  key: number;
  /** The letters of the text that it flies to or from. */
  type: { font: string; letterSpacing: string; size: number };
};

const ROW = 44;
const TITLE = 30;
const PAD = 6;
const MOST = 40;
const EMPTY: MentionValue = { text: '', mentions: [] };

const typeOf = (element: Element): Flight['type'] => {
  const style = getComputedStyle(element);
  return { font: style.font, letterSpacing: style.letterSpacing, size: parseFloat(style.fontSize) };
};

const boxOf = (element: Element): Box => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left, y: rect.top, h: rect.height };
};

function useFound(items: Mention[], search: MentionFieldProps['search'], query: string | null) {
  const [far, setFar] = useState<{ q: string; state: 'busy' | 'done' | 'failed'; found: Mention[] }>({
    q: '',
    state: 'done',
    found: [],
  });

  const look = useRef(search);

  useInsertionEffect(() => {
    look.current = search;
  });

  const value = query?.trim() ?? '';
  const on = !!search && !!value;
  if (on && far.q !== value) setFar({ q: value, state: 'busy', found: far.found });

  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const found = await look.current!(value, { signal: stop.signal });
        if (!stop.signal.aborted) setFar({ q: value, state: 'done', found });
      } catch {
        if (!stop.signal.aborted) setFar({ q: value, state: 'failed', found: [] });
      }
    }, 160);

    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [on, value]);

  const closed = query === null;

  const entries = useMemo(() => {
    const out: Entry[] = [];
    let y = PAD;

    const row = (item: Mention, at: number[]) => {
      out.push({ kind: 'row', key: item.id, item, at, y, h: ROW });
      y += ROW;
    };

    if (closed) return out;
    if (!value) {
      let group: string | undefined;
      const order = [...new Set(items.map((item) => item.group))];

      for (const entry of order)
        for (const item of items.filter((mention) => mention.group === entry).slice(0, MOST)) {
          if (item.group && item.group !== group) {
            group = item.group;
            out.push({ kind: 'title', key: 'g/' + group, text: group, y, h: TITLE });
            y += TITLE;
          }

          row(item, []);
        }

      return out;
    }

    const known = new Set(items.map((item) => item.id));
    const all = [...items, ...(on ? far.found.filter((mention) => !known.has(mention.id)) : [])];

    all
      .map((item) => ({
        item,
        hit: match(value, item.name, [item.words, item.note].filter(Boolean).join(' ')),
      }))
      .filter(
        (item) => item.hit || (far.q === value && far.state === 'done' && far.found.includes(item.item)),
      )
      .sort((a, b) => (b.hit?.score ?? 0) - (a.hit?.score ?? 0))
      .slice(0, MOST)
      .forEach((item) => row(item.item, item.hit?.at ?? []));

    return out;
  }, [items, closed, value, on, far]);

  return { entries, state: on ? far.state : ('done' as const) };
}

/** A text field in which @ opens into everyone you can mean, and folds up into the one you choose. */
export function MentionField({
  items,
  search,
  value,
  defaultValue,
  onChange,
  onSend,
  enter = 'send',
  label = 'Message',
  placeholder = 'Write something, @ to mention',
  sendLabel = 'Send',
  mentionLabel = 'Mention someone',
  none = (text) => `No one called “${text}”`,
  rows = 8,
  disabled,
  autoFocus,
  name,
  className,
}: MentionFieldProps) {
  const id = useId();
  const calm = !!useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [doc, setDocState] = useState<Doc>(() => toDoc(value ?? defaultValue ?? EMPTY));
  const [given, setGiven] = useState(value);
  const now = useRef(doc);

  useInsertionEffect(() => {
    now.current = doc;
  });

  if (value && value !== given) {
    setGiven(value);
    if (value.text !== toValue(doc).text) setDocState(toDoc(value));
  }

  const [caret, setCaret] = useState<number | null>(null);
  const [shut, setShut] = useState<number | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [said, setSaid] = useState('');
  const [fresh, setFresh] = useState<number[]>([]);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const [problem, setProblem] = useState('');
  const alive = useRef(true);
  const timer = useRef(0);
  const locked = disabled || state === 'busy';

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  /* Each text that was once written, with its mentions: undo brings back the text, and this brings back who
     was meant. */
  const past = useRef(new Map<string, Mark[]>());

  const keep = (otherDoc: Doc) => {
    past.current.delete(otherDoc.text);
    past.current.set(otherDoc.text, otherDoc.marks);
    if (past.current.size > 200) past.current.delete(past.current.keys().next().value!);
  };

  const change = (next: Doc) => {
    keep(now.current);
    keep(next);
    now.current = next;
    setDocState(next);
    onChange?.(toValue(next));

    if (state === 'failed' || state === 'done') {
      clearTimeout(timer.current);
      setState('idle');
    }
  };

  /** Types for the person, so that undo works as if they had done it. */
  const type = (from: number, to: number, text: string, marks: Mark[]) => {
    const element = area.current!;
    const all = now.current.text.slice(0, from) + text + now.current.text.slice(to);
    keep(now.current);
    past.current.set(all, marks);
    element.focus({ preventScroll: true });
    element.setSelectionRange(from, to);
    let ok = false;

    try {
      ok = text ? document.execCommand('insertText', false, text) : document.execCommand('delete');
    } catch {
      /* not known here */
    }

    if (!ok || element.value !== all) {
      element.value = all;
      element.setSelectionRange(from + text.length, from + text.length);
    }

    if (now.current.text !== all) change({ text: all, marks });
    setCaret(element.selectionStart);
  };

  const ask = caret !== null && !locked ? asking(doc, caret) : null;
  const wanted = ask && ask.at !== shut ? ask : null;
  const { entries, state: far } = useFound(items, search, wanted?.query ?? null);
  const lost = !entries.length && far !== 'busy' && /\s/.test(wanted?.query ?? '');
  const open = wanted && !lost ? wanted : null;
  const list = entries.filter((entry): entry is Entry & { kind: 'row' } => entry.kind === 'row');
  const can = list.filter((e) => !e.item.disabled);
  const current = open ? (can.find((e) => e.key === sel) ?? can[0]) : undefined;

  /* Other words, another list: the first one in it is chosen again. */
  useChange(open ? open.at + open.query : '', () => {
    if (open?.query) setSel(null);
  });

  if (shut !== null && ask?.at !== shut) setShut(null);

  /* A mention is one thing: the caret stands before or after it, and a selection takes all of it. */
  const was = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const on = () => {
      const element = area.current;
      if (!element || document.activeElement !== element) return;
      let a = element.selectionStart;
      let b = element.selectionEnd;
      const [previousStart, previousEnd] = was.current;

      const inside = (count: number) =>
        now.current.marks.find((candidate) => count > candidate.at && count < endOf(candidate));

      const side = (count: number, position: number, otherMark: Mark) =>
        position <= otherMark.at
          ? endOf(otherMark)
          : position >= endOf(otherMark)
            ? otherMark.at
            : count - otherMark.at < endOf(otherMark) - count
              ? otherMark.at
              : endOf(otherMark);

      const same = a === b;
      const back = element.selectionDirection === 'backward';
      const nextMark = inside(a);
      const thisMark = inside(b);

      if (element.value === now.current.text && (nextMark || thisMark)) {
        if (same && nextMark)
          a = b =
            previousStart === previousEnd && Math.abs(a - previousStart) === 1
              ? side(a, previousStart, nextMark)
              : a - nextMark.at < endOf(nextMark) - a
                ? nextMark.at
                : endOf(nextMark);
        else {
          if (nextMark) a = back && a > previousStart ? endOf(nextMark) : nextMark.at;
          if (thisMark) b = !back && b < previousEnd ? thisMark.at : endOf(thisMark);
          if (a > b) a = b;
        }

        element.setSelectionRange(a, b, back ? 'backward' : 'forward');
      }

      was.current = [a, b];
      setCaret(a === b ? a : null);
    };

    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, []);

  const chip = (key: number) => ({
    face: words.current?.querySelector(`[data-face="${key}"]`),
    name: words.current?.querySelector(`[data-name="${key}"]`),
  });

  const layer = useRef<HTMLDivElement>(null);
  const refObject = useRef(0);
  const from = useRef<{ x: number; y: number } | null>(null);

  const pick = (item: Mention, after = '') => {
    if (!open) return;
    const element = area.current!;
    const { at } = open;
    const to = Math.max(element.selectionStart, at + 1);
    const mark: Mark = { key: newKey(), at, item };
    const tail = now.current.text.slice(to);
    const gap = after || (/^[\s.,!?;:)]/.test(tail) ? '' : ' ');
    const text = word(item) + gap;
    const by = text.length - (to - at);
    const row = layer.current?.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
    const face = row?.querySelector('.pkm-at-face');
    const target = row?.querySelector('[data-row-name]');

    if (face && target && !calm)
      setFlights((previous) => [
        ...previous,
        {
          id: ++refObject.current,
          item,
          back: false,
          face: boxOf(face),
          name: boxOf(target),
          key: mark.key,
          type: typeOf(words.current!),
        },
      ]);

    setFresh((previous) => [...previous.slice(-8), mark.key]);

    type(at, to, text, [
      ...now.current.marks.filter((candidate) => candidate.at < at),
      mark,
      ...now.current.marks
        .filter((candidate) => candidate.at >= to)
        .map((otherMark) => ({ ...otherMark, at: otherMark.at + by })),
    ]);

    if (!gap) {
      const c = at + text.length + (tail[0] === ' ' ? 1 : 0);
      element.setSelectionRange(c, c);
      setCaret(c);
    }

    setSel(null);
    setSaid(`${item.name} mentioned`);
  };

  /** Folds a mention back into its @, and the list opens where they were. */
  const undo = (otherMark: Mark) => {
    const item = chip(otherMark.key);

    if (item.face && item.name && !calm) {
      const flight: Flight = {
        id: ++refObject.current,
        item: otherMark.item,
        back: true,
        face: boxOf(item.face),
        name: boxOf(item.name),
        key: otherMark.key,
        type: typeOf(words.current!),
      };

      setFlights((previous) => [...previous.filter((candidate) => candidate.key !== otherMark.key), flight]);
    }

    const to = endOf(otherMark);
    const by = 1 - (to - otherMark.at);
    setShut(null);

    type(
      otherMark.at,
      to,
      '@',
      now.current.marks
        .filter((candidate) => candidate !== otherMark)
        .map((nextMark) => (nextMark.at > otherMark.at ? { ...nextMark, at: nextMark.at + by } : nextMark)),
    );

    setSel(otherMark.item.id);
    setSaid(`${otherMark.item.name} taken back`);
  };

  const drop = (otherMark: Mark) => {
    const by = otherMark.at - endOf(otherMark);

    type(
      otherMark.at,
      endOf(otherMark),
      '',
      now.current.marks
        .filter((candidate) => candidate !== otherMark)
        .map((nextMark) => (nextMark.at > otherMark.at ? { ...nextMark, at: nextMark.at + by } : nextMark)),
    );
  };

  const act = useRef({ undo, drop });

  useInsertionEffect(() => {
    act.current = { undo, drop };
  });

  useEffect(() => {
    const element = area.current!;

    const on = (event: InputEvent) => {
      if (element.selectionStart !== element.selectionEnd || !event.inputType.startsWith('delete')) return;
      const c = element.selectionStart;
      const ahead = event.inputType.includes('Forward');

      const found = now.current.marks.find((candidate) =>
        ahead ? candidate.at === c : endOf(candidate) === c,
      );

      if (!found || !/Content|Word/.test(event.inputType) || !event.cancelable) return;
      event.preventDefault();

      if (!ahead && event.inputType === 'deleteContentBackward') act.current.undo(found);
      else act.current.drop(found);
    };

    element.addEventListener('beforeinput', on);
    return () => element.removeEventListener('beforeinput', on);
  }, []);

  const write = (text: string) => {
    const element = area.current!;
    const c = element.selectionStart;
    const before = open;
    const next = { text, marks: past.current.get(text) ?? follow(now.current, text, c) };
    change(next);
    setCaret(c);

    // The whole name and then a space or a full stop: that is a choice too.
    if (before?.query && c === before.at + before.query.length + 2 && /[\s.,!?;:]/.test(text[c - 1])) {
      const query = before.query.toLowerCase();
      const exact = list.filter((e) => e.item.name.toLowerCase() === query && !e.item.disabled);

      if (exact.length === 1 && !list.some((e) => e.item.name.toLowerCase().startsWith(query + ' ')))
        pick(exact[0].item, text[c - 1]);
    }
  };

  const full = !!loose(doc.text).trim();

  const send = async () => {
    if (!onSend || !full || locked) return;
    const sent = toValue(now.current);
    const lead = sent.text.length - sent.text.trimStart().length;
    const text = sent.text.trim();
    setShut(null);

    try {
      const result = onSend({
        text,
        mentions: sent.mentions.map((mention) => ({ ...mention, at: mention.at - lead })),
      });

      if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
        setState('busy');
        await result;
      }

      if (!alive.current) return;
      const none = { text: '', marks: [] };
      past.current.clear();
      now.current = none;
      setDocState(none);
      setCaret(document.activeElement === area.current ? 0 : null);
      onChange?.(EMPTY);
      setState('done');
      timer.current = window.setTimeout(() => setState('idle'), 1300);
    } catch (reason) {
      if (!alive.current) return;
      setProblem(reason instanceof Error && reason.message ? reason.message : 'It wasn’t sent. Try again');
      setState('failed');
    }
  };

  const start = () => {
    const element = area.current!;
    const rect = button.current!.getBoundingClientRect();

    if (open) {
      setShut(open.at);
      element.focus({ preventScroll: true });
      return;
    }

    from.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    element.focus({ preventScroll: true });
    const a = element.selectionStart;
    const b = element.selectionEnd;
    const before = now.current.text[a - 1];
    const text = before && !/\s/.test(before) ? ' @' : '@';
    const by = text.length - (b - a);
    setShut(null);

    type(
      a,
      b,
      text,
      now.current.marks
        .filter((candidate) => endOf(candidate) <= a || candidate.at >= b)
        .map((otherMark) => (otherMark.at >= b ? { ...otherMark, at: otherMark.at + by } : otherMark)),
    );
  };

  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (open) {
      const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;

      if (step && can.length) {
        event.preventDefault();
        setSel(can[(can.indexOf(current!) + step + can.length) % can.length].key);
        return;
      }

      if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && current) {
        event.preventDefault();
        pick(current.item);
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setShut(open.at);
        return;
      }
    }

    if (event.key !== 'Enter' || !onSend) return;
    const cmd = event.metaKey || event.ctrlKey;

    if (cmd || (enter === 'send' && !event.shiftKey && !matchMedia('(hover: none)').matches)) {
      event.preventDefault();
      void send();
    }
  };

  /* What is drawn stands exactly where the letters of the field stand. */
  const place = useCallback(() => {
    const box = words.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const scale = rect.width / box.offsetWidth || 1;
    const rtl = getComputedStyle(box).direction === 'rtl';

    for (const element of box.querySelectorAll<HTMLElement>('[data-sign]')) {
      const key = element.dataset.sign;
      const bounds = element.getBoundingClientRect();

      const all = [...box.querySelector(`[data-name="${key}"]`)!.getClientRects()].filter(
        (right) => right.width,
      );

      const otherRect = all.find((right) => Math.abs(right.top - bounds.top) < 4) ?? bounds;
      const left = Math.min(bounds.left, otherRect.left);
      const r = Math.max(bounds.right, otherRect.right);

      const set = (target: HTMLElement | null, x: number, y: number, w?: number) => {
        if (target) {
          target.style.left = `${(x - rect.left) / scale}px`;
          target.style.top = `${(y - rect.top) / scale}px`;
          if (w) target.style.width = `${w / scale}px`;
        }
      };

      const mid = (bounds.top + bounds.bottom) / 2;
      set(box.querySelector(`[data-back="${key}"]`), rtl ? left : left - 2.5, mid, r - left + 2.5);
      set(box.querySelector(`[data-face="${key}"]`), (bounds.left + bounds.right) / 2 + (rtl ? -1 : 1), mid);
    }
  }, []);

  useIsoLayoutEffect(place, [doc, open?.at, place]);

  /* The line you write on stays in sight. */
  useIsoLayoutEffect(() => {
    const element = area.current!.closest('.pkm-at-text')!;
    if (caret === null || element.scrollHeight <= element.clientHeight) return;
    let left = caret;

    for (const target of words.current!.querySelectorAll(':scope > span:not([data-face])')) {
      const walk = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);

      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const long = node.nodeValue!.length;

        if (left > long) {
          left -= long;
          continue;
        }

        const range = document.createRange();
        range.setStart(node, left);

        const rect =
          [...range.getClientRects()][0] ??
          (range.setStart(node, Math.max(0, left - 1)),
          range.setEnd(node, left),
          range.getBoundingClientRect());

        const box = element.getBoundingClientRect();

        if (rect.bottom + 6 > box.bottom) element.scrollTop += rect.bottom + 6 - box.bottom;
        else if (rect.top - 6 < box.top) element.scrollTop -= box.top - rect.top + 6;

        return;
      }
    }

    if (caret === doc.text.length) element.scrollTop = element.scrollHeight;
  }, [doc.text, caret]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(place);
    resizeObserver.observe(words.current!);
    let on = true;
    void document.fonts?.ready.then(() => on && place());

    return () => {
      on = false;
      resizeObserver.disconnect();
    };
  }, [place]);

  const landing = new Set(flights.filter((flight) => !flight.back).map((flight) => flight.key));
  const parts: ReactNode[] = [];

  {
    let i = 0;

    const plain = (to: number) => {
      if (to > i) parts.push(<span key={'t' + i}>{doc.text.slice(i, to)}</span>);
      i = to;
    };

    const stops = [
      ...doc.marks.map((otherMark) => ({ at: otherMark.at, m: otherMark })),
      ...(open ? [{ at: open.at, m: null }] : []),
    ].sort((a, b) => a.at - b.at);

    for (const s of stops) {
      plain(s.at);

      if (s.m) {
        parts.push(
          <span key={s.m.key} className="pkm-at-word" data-kind={s.m.item.kind}>
            <span data-sign={s.m.key}>@</span>
            {NARROW}
            <span data-name={s.m.key} data-wait={landing.has(s.m.key) || undefined}>
              {word(s.m.item).slice(1 + NARROW.length)}
            </span>
          </span>,
        );

        i = endOf(s.m);
      } else {
        parts.push(
          <span key="ask" className="pkm-at-ask">
            <span data-ask>@</span>
          </span>,
        );

        i = s.at + 1;
        plain(caret ?? i);
      }
    }

    plain(doc.text.length);
  }

  const mark: InkShape =
    state === 'busy' ? 'loop' : state === 'done' ? 'check' : state === 'failed' ? 'again' : 'up';

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-at' + (className ? ' ' + className : '')}
        data-state={state}
        data-off={disabled || undefined}
        onPointerDown={(event) => {
          if (!(event.target as Element).closest('button, textarea, .pkm-at-layer')) {
            event.preventDefault();
            area.current!.focus();
          }
        }}
      >
        <div className="pkm-at-text" style={{ maxHeight: rows * 30 + 6 }}>
          <div className="pkm-at-full">
            <div ref={words} className="pkm-at-words" aria-hidden="true">
              {doc.marks.map((otherMark) => (
                <i
                  key={otherMark.key}
                  data-back={otherMark.key}
                  data-kind={otherMark.item.kind}
                  data-new={(fresh.includes(otherMark.key) && !calm) || undefined}
                />
              ))}
              {parts}
              {'\u200b'}
              {doc.marks.map((otherMark) => (
                <span
                  key={otherMark.key}
                  data-face={otherMark.key}
                  data-wait={landing.has(otherMark.key) || undefined}
                >
                  <Face item={otherMark.item} size={18} />
                </span>
              ))}
            </div>
            <textarea
              ref={area}
              rows={1}
              value={doc.text}
              aria-label={label}
              placeholder={placeholder}
              disabled={disabled}
              readOnly={state === 'busy'}
              autoFocus={autoFocus}
              enterKeyHint={onSend && enter === 'send' ? 'send' : undefined}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-controls={open ? id + 'l' : undefined}
              aria-activedescendant={current ? id + current.key : undefined}
              onChange={(event) => write(event.target.value)}
              onKeyDown={keys}
              onBlur={() => setCaret(null)}
              onFocus={(event) => setCaret(event.target.selectionStart)}
              onCopy={(event) => {
                const target = event.currentTarget;
                if (target.selectionStart === target.selectionEnd) return;
                event.preventDefault();

                event.clipboardData.setData(
                  'text/plain',
                  loose(target.value.slice(target.selectionStart, target.selectionEnd)),
                );
              }}
              onCut={(event) => {
                const target = event.currentTarget;
                const a = target.selectionStart;
                const b = target.selectionEnd;
                if (a === b || locked) return;
                event.preventDefault();
                event.clipboardData.setData('text/plain', loose(target.value.slice(a, b)));

                type(
                  a,
                  b,
                  '',
                  now.current.marks
                    .filter((candidate) => endOf(candidate) <= a || candidate.at >= b)
                    .map((otherMark) =>
                      otherMark.at >= b ? { ...otherMark, at: otherMark.at - (b - a) } : otherMark,
                    ),
                );
              }}
            />
          </div>
        </div>
        <div className="pkm-at-tools">
          <button
            ref={button}
            type="button"
            className="pkm-at-start"
            aria-label={mentionLabel}
            disabled={locked}
            data-open={!!open || undefined}
            onPointerDown={(event) => event.preventDefault()}
            onClick={start}
          >
            <Ink shape="at" size={20} weight={1.6} />
          </button>
          <span className="pkm-at-problem" role="alert">
            {state === 'failed' ? problem : ''}
          </span>
          {onSend && (
            <motion.button
              type="button"
              className="pkm-at-send"
              aria-label={state === 'failed' ? `${sendLabel}, try again` : sendLabel}
              aria-busy={state === 'busy' || undefined}
              aria-disabled={!full || locked || undefined}
              data-ready={(full && !disabled) || state === 'busy' || state === 'done' || undefined}
              whileTap={full && !locked ? { scale: 0.92 } : undefined}
              transition={snap}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => void send()}
            >
              <Ink shape={mark} size={20} weight={1.7} />
            </motion.button>
          )}
        </div>
        {name && <input type="hidden" name={name} value={toValue(doc).text} />}
        <span className="pkm-sr" role="status">
          {open
            ? list.length
              ? `${list.length} found`
              : far === 'busy'
                ? 'Looking'
                : none(open.query)
            : said}
        </span>
        <Layer
          {...{
            id,
            open,
            entries: open ? entries : [],
            current,
            busy: far === 'busy',
            say:
              open && !entries.length
                ? far === 'busy'
                  ? 'Looking'
                  : far === 'failed'
                    ? 'That search didn’t work'
                    : none(open.query)
                : '',
            flights,
            calm,
            layerRef: layer,
            wordsRef: words,
            fromRef: from,
            place,
          }}
          meant={new Set(doc.marks.map((otherMark) => otherMark.item.id))}
          onPick={pick}
          onChoose={setSel}
          onLanded={(flight) =>
            setFlights((previous) => previous.filter((candidate) => candidate !== flight))
          }
        />
      </div>
    </MotionConfig>
  );
}

type LayerProps = {
  id: string;
  open: { at: number; query: string } | null;
  entries: Entry[];
  current?: Entry;
  busy: boolean;
  say: string;
  flights: Flight[];
  calm: boolean;
  layerRef: React.RefObject<HTMLDivElement | null>;
  wordsRef: React.RefObject<HTMLDivElement | null>;
  place: () => void;
  fromRef: React.RefObject<{ x: number; y: number } | null>;
  meant: Set<string>;
  onPick: (i: Mention) => void;
  onChoose: (id: string) => void;
  onLanded: (f: Flight) => void;
};

/** The @ itself, grown. It lies above the page, so nothing can cut it off. */
function Layer(ref: LayerProps) {
  const { open, flights } = ref;
  const [up, setUp] = useState(false);
  if (open && !up) setUp(true);

  return up || flights.length ? <Open {...ref} gone={() => setUp(false)} key="open" /> : null;
}

function Open({
  id,
  open,
  entries,
  current,
  busy,
  say,
  flights,
  calm,
  layerRef,
  wordsRef,
  place,
  fromRef,
  meant,
  onPick,
  onChoose,
  onLanded,
  gone,
}: LayerProps & { gone: () => void }) {
  const spot = useRef<SVGCircleElement>(null);
  const card = useRef<SVGRectElement>(null);
  const refObject = useRef<SVGPathElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLSpanElement>(null);
  const bubble = useRef<Bubble>(null);
  const last = useRef({ x: 0, y: 0 });
  const down = useRef<boolean | null>(null);

  /* Where the names go when the list closes: to the point that it came from. */
  const [gap, setGap] = useState(0);

  const [away, setAway] = useState(false);
  const done = useRef(gone);

  useInsertionEffect(() => {
    done.current = gone;
  });

  const landed = useRef(onLanded);

  useInsertionEffect(() => {
    landed.current = onLanded;
  });

  const landing = flights.find((flight) => !flight.back);
  const inner = entries.length ? entries.at(-1)!.y + entries.at(-1)!.h + PAD : say ? 54 : 0;
  const [high, setHigh] = useState(inner);
  const seen = useRef(false);

  const aim = useCallback((): Spot => {
    const element = wordsRef.current?.querySelector(
      open ? '[data-ask]' : landing ? `[data-sign="${landing.key}"]` : 'none',
    );

    const rtl = !!wordsRef.current && getComputedStyle(wordsRef.current).direction === 'rtl';

    if (element) {
      const rect = element.getBoundingClientRect();
      last.current = { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
    }

    const { x: cx, y: cy } = last.current;
    if (!open) return dot(cx, cy);
    const visualViewport = window.visualViewport;
    const top = visualViewport?.offsetTop ?? 0;
    const bottom = top + (visualViewport?.height ?? innerHeight);
    const vw = document.documentElement.clientWidth;
    const below = bottom - cy - REACH - 10;
    const above = cy - REACH - 10 - top;
    const want = Math.min(inner, 6 * ROW + 26);
    if (down.current === null) down.current = below >= Math.min(want, 230) || below >= above;
    const h = Math.max(54, Math.min(want, down.current ? below : above));
    const w = Math.min(320, vw - 16);
    const x = Math.min(Math.max(rtl ? cx + 25 - w : cx - 25, 8), vw - 8 - w);
    return { cx, cy, x: Math.min(x, cx - R), y: down.current ? cy + REACH : cy - REACH - h, w, h };
  }, [open, landing, inner, wordsRef]);

  useIsoLayoutEffect(() => {
    const element = layerRef.current!;
    if (element.showPopover && !element.matches(':popover-open')) element.showPopover();
    const otherSpot = aim();
    const currentFrom = fromRef.current;
    fromRef.current = null;

    bubble.current = createBubble(
      {
        spot: spot.current!,
        card: card.current!,
        neck: refObject.current!,
        list: list.current!,
        sign: sign.current!,
      },
      currentFrom ? dot(currentFrom.x, currentFrom.y) : dot(otherSpot.cx, otherSpot.cy),
    );

    return () => {
      bubble.current?.stop();
      bubble.current = null;
    };
  }, []);

  useIsoLayoutEffect(() => {
    const currentBubble = bubble.current;
    if (!currentBubble) return;
    if (!open) return;
    setAway(false);
    const otherSpot = aim();
    setGap(down.current ? -REACH : otherSpot.h + REACH);
    setHigh(otherSpot.h);
    currentBubble.to(otherSpot, { jump: calm && seen.current ? true : calm });
    seen.current = true;
  }, [open, aim, calm]);

  const target = useRef(aim);

  useInsertionEffect(() => {
    target.current = aim;
  });

  const shutting = !open;

  useIsoLayoutEffect(() => {
    if (!shutting) return;
    down.current = null;
    bubble.current?.to(target.current(), { jump: calm });

    const timer = setTimeout(
      () => {
        setAway(true);
        done.current();
      },
      calm ? 0 : 460,
    );

    return () => clearTimeout(timer);
  }, [shutting, calm]);

  useEffect(() => {
    const on = (event?: Event) => {
      if (event?.target instanceof Node && list.current?.contains(event.target)) return;
      const otherSpot = aim();
      bubble.current?.to(otherSpot, { jump: open ? true : false });
    };

    const visualViewport = window.visualViewport;
    addEventListener('scroll', on, { capture: true, passive: true });
    addEventListener('resize', on);
    visualViewport?.addEventListener('resize', on);

    return () => {
      removeEventListener('scroll', on, { capture: true });
      removeEventListener('resize', on);
      visualViewport?.removeEventListener('resize', on);
    };
  }, [aim, open]);

  /* The chosen row is always in sight. */
  useIsoLayoutEffect(() => {
    const element = list.current?.firstElementChild as HTMLElement | null;
    if (!element || !current) return;
    const first = entries.find((entry) => entry.kind === 'row') === current;
    const top = first ? 0 : current.y - PAD;

    if (top < element.scrollTop) element.scrollTo({ top, behavior: 'instant' });
    else if (current.y + current.h + PAD > element.scrollTop + high)
      element.scrollTo({ top: current.y + current.h + PAD - high, behavior: 'instant' });
  }, [current?.key, current?.y, high]);

  const out = useRef(new Set<number>());

  useIsoLayoutEffect(() => {
    place();

    for (const flight of flights) {
      if (out.current.has(flight.id)) continue;
      const element = layerRef.current!.querySelector<HTMLElement>(`[data-flight="${flight.id}"]`);
      if (!element) continue;
      out.current.add(flight.id);
      const [face, node] = element.children as unknown as HTMLElement[];
      let otherBox: Box;
      let nextBox: Box;
      let grow = 1;
      const box = wordsRef.current!;
      const size = parseFloat(getComputedStyle(box).fontSize);

      if (flight.back) {
        const found = entries.find((entry) => entry.key === flight.item.id);
        const otherSpot = bubble.current!.aim();

        if (!found || !open) {
          landed.current(flight);
          continue;
        }

        const rtl = getComputedStyle(box).direction === 'rtl';
        const y = otherSpot.y + found.y + ROW / 2 - (list.current!.firstElementChild?.scrollTop ?? 0);

        const row = layerRef.current!.querySelector(
          `[data-id="${CSS.escape(flight.item.id)}"] [data-row-name]`,
        ) as HTMLElement | null;

        const w = row?.offsetWidth ?? 60;
        otherBox = { x: rtl ? otherSpot.x + otherSpot.w - 38 : otherSpot.x + 12, y: y - 13, h: 26 };

        nextBox = {
          x: rtl ? otherSpot.x + otherSpot.w - 49 - w : otherSpot.x + 49,
          y: y - flight.name.h / 2,
          h: flight.name.h,
        };

        grow = 16 / size;
      } else {
        const otherElement = box.querySelector(`[data-face="${flight.key}"]`);
        const nextElement = box.querySelector(`[data-name="${flight.key}"]`);

        if (!otherElement || !nextElement) {
          landed.current(flight);
          continue;
        }

        otherBox = boxOf(otherElement);
        nextBox = boxOf(nextElement);
      }

      const go = { duration: 420, easing: 'cubic-bezier(.3, .9, .25, 1)', fill: 'both' as const };
      const scale = flight.back ? 1 : 16 / size;

      const lift = (from: Box, to: Box, scaleFrom: number, scaleTo: number, otherElement: HTMLElement) =>
        otherElement.animate(
          [
            { transform: `translate(${from.x}px, ${from.y}px) scale(${scaleFrom})` },
            { transform: `translate(${to.x}px, ${to.y}px) scale(${scaleTo})` },
          ],
          go,
        );

      lift(flight.face, otherBox, flight.face.h / 26, otherBox.h / 26, face);

      lift(flight.name, nextBox, scale, grow, node).finished.then(
        () => landed.current(flight),
        () => {},
      );
    }
  }, [flights]);

  const flown = new Set(flights.filter((flight) => flight.back).map((flight) => flight.item.id));
  const spring = calm ? { duration: 0 } : glide;
  const more = inner > high + 1;

  return (
    <div ref={layerRef} className="pkm-at-layer" popover="manual" data-open={!!open || undefined}>
      <svg
        className="pkm-at-shape"
        data-away={(away && !open) || undefined}
        data-fold={!open || undefined}
        aria-hidden="true"
      >
        <g>
          <path ref={refObject} />
          <rect ref={card} />
          <circle ref={spot} />
        </g>
      </svg>
      <div ref={list} className="pkm-at-list" onPointerDown={(event) => event.preventDefault()}>
        <div
          id={id + 'l'}
          role="listbox"
          aria-label="People and things to mention"
          data-more={more || undefined}
          style={{ height: open ? high : undefined }}
        >
          <div style={{ height: inner }}>
            {current && (
              <motion.i
                className="pkm-at-here"
                initial={{ y: current.y, opacity: 0 }}
                animate={{ y: current.y, opacity: open ? 1 : 0 }}
                transition={
                  calm ? { duration: 0 } : { ...snap, opacity: { duration: 0.14, delay: gap ? 0 : 0.12 } }
                }
              />
            )}
            <AnimatePresence custom={gap}>
              {entries.map((entry, i) => (
                <motion.div
                  key={entry.key}
                  {...(entry.kind === 'row'
                    ? {
                        id: id + entry.key,
                        'data-id': entry.key,
                        role: 'option',
                        'aria-selected': entry === current,
                        'aria-disabled': entry.item.disabled || undefined,
                      }
                    : { role: 'presentation' })}
                  className={'pkm-at-' + entry.kind}
                  data-kind={entry.kind === 'row' ? entry.item.kind : undefined}
                  style={{ height: entry.h }}
                  custom={gap}
                  variants={{
                    in: {
                      y: entry.y,
                      scale: 1,
                      opacity: 1,
                      transition: {
                        ...spring,
                        delay: calm ? 0 : Math.min(i, 7) * 0.018,
                        opacity: { duration: 0.16, delay: calm ? 0 : 0.03 + Math.min(i, 7) * 0.018 },
                      },
                    },
                    out: (g: number) => ({
                      y: g - entry.h / 2,
                      scale: 0.4,
                      opacity: 0,
                      transition: {
                        duration: calm ? 0 : 0.18,
                        ease: [0.4, 0, 0.6, 1],
                        opacity: { duration: calm ? 0 : 0.15 },
                      },
                    }),
                  }}
                  initial={
                    flown.has(entry.key)
                      ? { y: entry.y, scale: 1, opacity: 1 }
                      : {
                          y: (gap > 0 ? high + REACH : -REACH) - entry.h / 2,
                          scale: 0.4,
                          opacity: 0,
                        }
                  }
                  animate="in"
                  exit="out"
                  onPointerMove={() => {
                    if (entry.kind === 'row' && !entry.item.disabled && entry !== current)
                      onChoose(entry.key);
                  }}
                  onClick={() => {
                    if (entry.kind === 'row' && !entry.item.disabled) onPick(entry.item);
                  }}
                >
                  {entry.kind === 'row' ? (
                    <>
                      <span data-hide={flown.has(entry.key) || undefined}>
                        <Face item={entry.item} size={26} />
                      </span>
                      <b data-hide={flown.has(entry.key) || undefined}>
                        <span data-row-name>
                          {[...entry.item.name].map((letter, j) =>
                            entry.at.includes(j) ? <mark key={j}>{letter}</mark> : letter,
                          )}
                        </span>
                      </b>
                      {entry.item.note && <small>{entry.item.note}</small>}
                      {meant.has(entry.key) && (
                        <span className="pkm-at-tick">
                          <Ink shape="check" size={16} weight={1.6} />
                        </span>
                      )}
                    </>
                  ) : (
                    entry.text
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            {say && (
              <motion.p
                className="pkm-at-none"
                initial={{ opacity: 0, y: -REACH }}
                animate={{ opacity: 1, y: 0 }}
                transition={spring}
              >
                {say}
              </motion.p>
            )}
          </div>
        </div>
      </div>
      <span ref={sign} className="pkm-at-ring" aria-hidden="true" data-off={!open || undefined}>
        <Ink shape={open ? (busy ? 'loop' : 'at') : 'at'} size={19} weight={1.55} />
      </span>
      {flights.map((flight) => (
        <span
          key={flight.id}
          data-flight={flight.id}
          className="pkm-at-flight"
          data-kind={flight.item.kind}
          aria-hidden="true"
        >
          <span
            style={{
              transform: `translate(${flight.face.x}px, ${flight.face.y}px) scale(${flight.face.h / 26})`,
            }}
          >
            <Face item={flight.item} size={26} />
          </span>
          <span
            style={{
              font: flight.type.font,
              letterSpacing: flight.type.letterSpacing,
              lineHeight: `${flight.name.h}px`,
              transform: `translate(${flight.name.x}px, ${flight.name.y}px) scale(${flight.back ? 1 : 16 / flight.type.size})`,
            }}
          >
            {flight.item.name.replace(/\s+/g, '\u00a0')}
          </span>
        </span>
      ))}
    </div>
  );
}

/** What was written, with the same mentions in it. */
export function MentionText({ value, className }: { value: MentionValue; className?: string }) {
  const { text, marks } = useMemo(() => toDoc(value), [value]);
  const out: ReactNode[] = [];
  let i = 0;

  for (const mark of marks) {
    out.push(
      loose(text.slice(i, mark.at)),
      <span key={mark.at} className="pkm-at-said" data-kind={mark.item.kind}>
        <span className="pkm-at-sign">
          @<Face item={mark.item} size={18} />
        </span>
        {NARROW}
        <span>{mark.item.name.replace(/\s+/g, '\u00a0')}</span>
        {NARROW}
      </span>,
    );

    i = endOf(mark);
  }

  return (
    <span className={'pkm-at-shown' + (className ? ' ' + className : '')}>
      {out}
      {loose(text.slice(i))}
    </span>
  );
}
