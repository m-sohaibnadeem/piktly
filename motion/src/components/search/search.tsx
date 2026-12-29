import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { placeIn } from '../../foundation/point';
import { glide, spring } from '../../foundation/springs';
import { safeLink } from '../../foundation/link';
import { useChange } from '../../foundation/base';
import { Tabs } from '../tabs/tabs';
import { REST, createLens, draw, type Aim } from './lens';
import { look, mark, type Found, type Hit, type Piece } from './look';
import './search.css';

export type { Found } from './look';

const WORDS = {
  search: 'Search',
  everything: 'All',
  recent: 'Recent',
  forget: 'Clear',
  suggested: 'Try',
  found: 'found',
  looking: 'Looking',
  nothing: (query: string) => `Nothing for “${query}”`,
  failed: 'The search didn’t work',
  again: 'Try again',
  all: (count: number) => `See all ${count}`,
  clear: 'Clear the text',
  close: 'Close',
  kinds: 'What to look in',
};

export type SearchWords = Partial<typeof WORDS>;

type Answer =
  | Found[]
  | {
      items: Found[];
      /** All there are, if you send only the first. */
      count: number;
    };

export type SearchProps = {
  /** What can be found, if it is all here already. */
  items?: Found[];
  /** Or ask your server. Its order is kept. Throw an Error if it fails. */
  find?: (query: string, signal: AbortSignal) => Promise<Answer>;
  /** Opened with `href`, or here. */
  onSelect?: (item: Found) => void;
  /** A page with all results: gives its address, or goes there itself. */
  all?: (query: string) => string | void;
  /** Words to try before anything is typed, and when nothing is found. */
  suggest?: string[];
  /** Remembers what was opened, in this browser, under this name. */
  remember?: string;
  /** Only the glass, until it is pressed. */
  compact?: boolean;
  /** The key that goes to it. `null` for none. */
  hotkey?: string | null;
  /** The most results to show. */
  limit?: number;
  /** How wide it opens, at most. */
  width?: number;
  words?: SearchWords;
  className?: string;
};

type Line = {
  key: string;
  at: 'head' | 'hit' | 'old' | 'try' | 'note' | 'all';
  h: number;
  y: number;
  hit?: Hit;
  text?: string;
  href?: string;
};

type Reply = { q: string; state: 'none' | 'busy' | 'ok' | 'bad'; list: Hit[]; count: number };
const FIELD = 44;
const TABS = 44;
const MOST = 400;
const pickable = (line: Line) => line.at !== 'head' && line.at !== 'note';

const Letters = ({ of }: { of: Piece[] }) =>
  of.map((piece, i) =>
    piece.main ? (
      <span key={i} data-main="">
        {piece.main.before}
        <b>{piece.s}</b>
        {piece.main.after}
      </span>
    ) : piece.on ? (
      <b key={i}>{piece.s}</b>
    ) : (
      piece.s
    ),
  );

const typing = (element: Element | null) =>
  element instanceof HTMLElement &&
  (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName));

/**
 * A search field with a real magnifying glass. It leaves the field, goes to the word it found, and shows it
 * larger.
 */
export function Search({
  items,
  find,
  onSelect,
  all,
  suggest,
  remember,
  compact,
  hotkey = '/',
  limit = 20,
  width = 520,
  words,
  className,
}: SearchProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [alive, setAlive] = useState(false);
  const [text, setText] = useState('');
  const query = text.trim();
  const [sel, setSel] = useState<string | null>(null);
  const [kind, setKind] = useState('');
  const [old, setOld] = useState<Found[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const home = useRef<SVGPathElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const lens = useRef<ReturnType<typeof createLens> | null>(null);
  const timer = useRef(0);

  /* What was found: here, or by the server. An answer to older letters stays, dimmed, until the new one is
     there. */
  const near = useMemo(() => (items && !find && query ? look(items, query) : null), [items, find, query]);

  const [far, setFar] = useState<Reply>({ q: '', state: 'none', list: [], count: 0 });
  const ask = useRef(find);

  useEffect(() => {
    ask.current = find;
  });

  const [turn, setTurn] = useState(0);
  const remote = !!find;

  useChange(`${remote} ${turn} ${query}`, () => {
    if (!remote) return;
    if (query) setFar({ ...far, state: 'busy' });
    else setFar({ q: '', state: 'none', list: [], count: 0 });
  });

  useEffect(() => {
    if (!remote) return;
    if (!query) return;
    const stop = new AbortController();

    const t = setTimeout(async () => {
      try {
        const result = await ask.current!(query, stop.signal);
        if (stop.signal.aborted) return;
        const got = Array.isArray(result) ? result : result.items;

        setFar({
          q: query,
          state: 'ok',
          list: got.map((otherFound) => mark(otherFound, query, false)!),
          count: Array.isArray(result) ? result.length : Math.max(result.count, got.length),
        });
      } catch {
        if (!stop.signal.aborted) setFar({ q: query, state: 'bad', list: [], count: 0 });
      }
    }, 140);

    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [remote, query, turn]);

  const state = !query ? 'none' : near ? 'ok' : far.state === 'none' ? 'busy' : far.state;
  const found = !query ? [] : (near ?? far.list);
  const [known, setKnown] = useState<string[]>([]);

  const kinds = useMemo(
    () => [
      ...new Set(
        [...(items && !find ? items.map((item) => item.kind) : []), ...known].filter(Boolean) as string[],
      ),
    ],
    [items, find, known],
  );

  const fresh = found
    .map((hit) => hit.item.kind)
    .filter((key): key is string => !!key && !kinds.includes(key));

  if (fresh.length) setKnown([...known, ...new Set(fresh)]);
  const within = kind && found.some((hit) => hit.item.kind === kind) ? kind : '';
  const mine = within ? found.filter((hit) => hit.item.kind === within) : found;
  const count = within || near ? mine.length : far.count;
  const tabs = open && kinds.length > 1 && found.length > 0;

  /* The lines, each with its place. */
  const lines: Line[] = [];

  let tall = 0;

  const add = (item: Omit<Line, 'y'>) => {
    lines.push({ ...item, y: tall });
    tall += item.h;
  };

  if (open) {
    const tries = () => {
      if (suggest?.length) {
        add({ key: 'h-try', at: 'head', h: 32, text: labels.suggested });
        suggest.forEach((value) => add({ key: 't-' + value, at: 'try', h: 40, text: value }));
      }
    };

    if (!query) {
      if (old.length) {
        add({ key: 'h-old', at: 'head', h: 32, text: labels.recent });

        old.forEach((otherFound) =>
          add({
            key: 'o-' + otherFound.id,
            at: 'old',
            h: 40,
            hit: { item: otherFound, title: [{ s: otherFound.title }], text: [], score: 0 },
            href: safeLink(otherFound.href),
          }),
        );
      } else tries();
    } else if (state === 'bad') add({ key: 'bad', at: 'note', h: 44, text: labels.failed });
    else if (state === 'ok' && !found.length) {
      add({ key: 'none', at: 'note', h: 40, text: labels.nothing(query) });
      tries();
    } else {
      mine.slice(0, limit).forEach((hit) =>
        add({
          key: hit.item.id,
          at: 'hit',
          h: hit.text.length ? 62 : 44,
          hit: hit,
          href: safeLink(hit.item.href),
        }),
      );

      if (all && mine.length) add({ key: 'all', at: 'all', h: 44, text: labels.all(count) });
    }
  }

  if (tall) tall += 10;
  const picks = lines.filter(pickable);

  const now =
    picks.find((pick) => pick.key === sel) ?? (state === 'ok' && found.length ? picks[0] : undefined);

  const stale = state === 'busy' && found.length > 0;

  /* The surface: the field itself, on top of the page while it is open. */
  const [box, setBox] = useState({ w: 0, vw: 0, vh: 0 });

  const [spot, setSpot] = useState({ end: false, x: 0, y: 0, rtl: false });
  const first = !box.w;

  useIsoLayoutEffect(() => {
    const visualViewport = window.visualViewport;

    const read = () =>
      setBox((previous) => {
        const item = {
          w: root.current!.offsetWidth,
          vw: document.documentElement.clientWidth,
          vh: visualViewport?.height ?? innerHeight,
        };

        return item.w === previous.w && item.vw === previous.vw && item.vh === previous.vh ? previous : item;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(root.current!);
    addEventListener('resize', read);
    visualViewport?.addEventListener('resize', read);

    return () => {
      resizeObserver.disconnect();
      removeEventListener('resize', read);
      visualViewport?.removeEventListener('resize', read);
    };
  }, []);

  const wide = Math.max(Math.min(width, box.vw - 16), compact ? 0 : Math.min(box.w, box.vw - 16));
  const shell = open || (alive && compact) ? wide : box.w;
  const top = FIELD + (tabs ? TABS : 0);
  const lift = open ? Math.min(0, Math.max(8 - spot.y, box.vh - 8 - Math.min(330, box.vh - 16) - spot.y)) : 0;
  const view = Math.min(tall, MOST, Math.max(120, box.vh - 8 - spot.y - lift - top));

  const show = () => {
    clearTimeout(timer.current);
    if (open) return;
    const rect = root.current!.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const full = Math.max(Math.min(width, vw - 16), compact ? 0 : Math.min(rect.width, vw - 16));

    setSpot({
      rtl,
      end: rtl ? rect.right - full >= 8 : rect.left + full > vw - 8,
      x: rect.left,
      y: rect.top,
    });

    if (remember)
      try {
        const value = JSON.parse(localStorage.getItem(remember) ?? '[]');

        if (Array.isArray(value))
          setOld(
            value
              .filter((candidate) => typeof candidate?.id === 'string' && typeof candidate.title === 'string')
              .slice(0, 5),
          );
      } catch {
        /* not ours, or not allowed */
      }

    const element = card.current!;

    if (element.showPopover && !element.matches(':popover-open')) {
      const had = document.activeElement === field.current;
      element.setAttribute('popover', 'manual');
      element.showPopover();
      if (had) field.current!.focus({ preventScroll: true });
    }

    setSel(null);
    setAlive(true);
    setOpen(true);
  };

  const enter = () => {
    show();

    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    });
  };

  const hide = useCallback(
    (back = false) => {
      setOpen(false);
      setSel(null);
      clearTimeout(timer.current);
      if (back && compact) requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));

      timer.current = window.setTimeout(() => {
        const element = card.current;
        const on = document.activeElement;
        const inside = element?.contains(on);
        if (element?.matches(':popover-open')) element.hidePopover();
        element?.removeAttribute('popover');
        if (inside) (on as HTMLElement).focus({ preventScroll: true });
        setAlive(false);
      }, 520);
    },
    [compact],
  );

  useEffect(() => () => clearTimeout(timer.current), []);
  const act = useRef({ enter, hide, open });

  useEffect(() => {
    act.current = { enter, hide, open };
  });

  useEffect(() => {
    if (!hotkey) return;

    const key = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== hotkey ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.defaultPrevented ||
        event.isComposing ||
        typing(document.activeElement) ||
        act.current.open ||
        document.querySelector('dialog:modal') ||
        !root.current!.offsetParent
      )
        return;

      event.preventDefault();
      act.current.enter();
    };

    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [hotkey]);

  useEffect(() => {
    if (!alive) return;

    const pin = (event: Event) => {
      if (card.current?.contains(event.target as Node)) return;
      const rect = root.current!.getBoundingClientRect();

      setSpot((previous) =>
        previous.x === rect.left && previous.y === rect.top
          ? previous
          : { ...previous, x: rect.left, y: rect.top },
      );
    };

    const away = (event: Event) => {
      if (act.current.open && !card.current?.contains(event.target as Node)) act.current.hide();
    };

    addEventListener('scroll', pin, true);
    addEventListener('resize', pin);
    addEventListener('pointerdown', away, true);
    addEventListener('focusin', away);

    return () => {
      removeEventListener('scroll', pin, true);
      removeEventListener('resize', pin);
      removeEventListener('pointerdown', away, true);
      removeEventListener('focusin', away);
    };
  }, [alive]);

  /* The glass. */
  useIsoLayoutEffect(() => {
    const item = createLens(line.current!, glass.current!, copy.current!);
    lens.current = item;

    return () => {
      item.stop();
      lens.current = null;
    };
  }, []);

  const aim = () => {
    const element = card.current!;
    const side = getComputedStyle(root.current!).direction === 'rtl';
    const span = open ? wide : box.w;
    const inset = compact && !open ? 21.2 : 24.2;
    const rest: Aim = { x: side ? span - inset : inset, y: 21.2, w: REST, h: REST, zoom: 1 };
    const looking = open && state === 'busy';
    home.current!.setAttribute('d', draw(rest.x, rest.y, REST, REST).line);
    const go = (a: Aim, next = false) => lens.current?.to(a, next, calm);

    if (!open || !now || looking) {
      go(rest, looking);
      return;
    }

    const row = element.querySelector<HTMLElement>(`[data-list] > [data-key="${CSS.escape(now.key)}"]`);

    if (!row) {
      go(rest);
      return;
    }

    const scroll = list.current!.scrollTop;

    const spotOf = (target: HTMLElement) => {
      const place = placeIn(target, row);
      return { x: place.x, y: place.y, w: target.offsetWidth, h: target.offsetHeight };
    };

    const word = row.querySelector<HTMLElement>('[data-main]');
    const holder = word?.closest<HTMLElement>('[data-line]');
    let otherAim: Aim | null = null;
    const base = top + now.y - scroll;

    if (word && holder) {
      const area = spotOf(word);
      const otherSpot = spotOf(holder);
      const left = Math.max(area.x, otherSpot.x);
      const right = Math.min(area.x + area.w, otherSpot.x + otherSpot.w);
      const zoom = holder.dataset.line === 'text' ? 1.2 : 1.12;

      if (right - left > 5)
        otherAim = {
          x: (left + right) / 2,
          y: base + area.y + area.h / 2,
          w: Math.max(28, (right - left) * zoom + 9),
          h: 28,
          zoom,
        };
    }

    if (!otherAim) {
      const area = spotOf(row.querySelector<HTMLElement>('[data-gut]')!);
      otherAim = { x: area.x + area.w / 2, y: base + area.y + area.h / 2, w: 28, h: 28, zoom: 1.18 };
    }

    go(otherAim.y > top + 4 && otherAim.y < top + view - 4 ? otherAim : rest);
  };

  const eye = useRef(aim);

  useIsoLayoutEffect(() => {
    eye.current = aim;
    aim();
  });

  useEffect(() => {
    let on = true;
    document.fonts?.ready.then(() => on && eye.current());

    return () => {
      on = false;
    };
  }, []);

  const none = state === 'ok' && !found.length;

  useEffect(() => {
    if (open && (none || state === 'bad')) lens.current?.no();
  }, [none, state, query, open]);

  useIsoLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
    lens.current?.scrolled(0);
  }, [query, within, open]);

  const type = (value: string) => {
    setText(value);
    setSel(null);
    if (!open) show();
  };

  const clear = () => {
    setText('');
    setSel(null);
    field.current?.focus({ preventScroll: true });
  };

  const store = (next: Found[]) => {
    setOld(next);

    if (remember)
      try {
        localStorage.setItem(remember, JSON.stringify(next));
      } catch {
        /* full, or not allowed */
      }
  };

  const forget = (otherFound: Found) => {
    store(old.filter((candidate) => candidate.id !== otherFound.id));
    setSel(null);
    field.current?.focus({ preventScroll: true });
  };

  const take = (otherLine: Line, link: boolean) => {
    if (otherLine.at === 'try') {
      setText(otherLine.text!);
      setSel(null);
      field.current?.focus({ preventScroll: true });
      return;
    }

    if (otherLine.at === 'all') {
      const to = safeLink(all!(query) || undefined);
      if (to && !link) location.assign(to);
      hide(true);
      return;
    }

    const otherFound = otherLine.hit!.item;
    const { id: value, title, kind: key, href } = otherFound;

    store(
      [{ id: value, title, kind: key, href }, ...old.filter((candidate) => candidate.id !== value)].slice(
        0,
        5,
      ),
    );

    onSelect?.(items?.find((item) => item.id === value) ?? otherFound);
    setText('');
    hide(true);
  };

  const step = (n: number) => {
    if (!picks.length) return;
    const i = now ? picks.indexOf(now) : -1;
    const to = i < 0 ? (n > 0 ? 0 : picks.length - 1) : (i + n + picks.length) % picks.length;
    const pick = picks[to];
    setSel(pick.key);
    const element = list.current!;
    const a = to ? pick.y - 6 : 0;
    const b = pick.y + pick.h + (to === picks.length - 1 ? 10 : 6) - view;

    if (a < element.scrollTop) element.scrollTo({ top: a, behavior: calm ? 'auto' : 'smooth' });
    else if (b > element.scrollTop) element.scrollTo({ top: b, behavior: calm ? 'auto' : 'smooth' });
  };

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      if (!open) show();
      else step(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Escape' && (open || text)) {
      event.preventDefault();
      event.stopPropagation();

      if (text) clear();
      else hide(true);
    } else if (event.key === 'Enter') {
      event.preventDefault();

      if (!open) show();
      else if (now && !stale) {
        const element = list.current!.querySelector<HTMLElement>(`[data-key="${CSS.escape(now.key)}"]`);

        element?.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey,
            shiftKey: event.shiftKey,
          }),
        );
      }
    } else if (event.key === 'Delete' && now?.at === 'old' && !text) {
      event.preventDefault();
      forget(now.hit!.item);
    }
  };

  const inside = (otherLine: Line): ReactNode =>
    otherLine.at === 'head' ? (
      <span data-line="title">{otherLine.text}</span>
    ) : (
      <>
        <i className="pkm-seek-gut" data-gut="">
          {otherLine.at === 'old' ? <Ink shape="clock" size={18} weight={1.4} /> : otherLine.hit?.item.icon}
        </i>
        <span className="pkm-seek-line">
          <span data-line="title">
            {otherLine.hit ? (
              <Letters of={otherLine.hit.title} />
            ) : otherLine.at === 'try' ? (
              <span data-main="">{otherLine.text}</span>
            ) : (
              otherLine.text
            )}
          </span>
          {otherLine.hit?.item.kind && otherLine.at === 'hit' && !within && (
            <small>{otherLine.hit.item.kind}</small>
          )}
        </span>
        {otherLine.at === 'hit' && !!otherLine.hit!.text.length && (
          <span className="pkm-seek-text" data-line="text">
            <Letters of={otherLine.hit!.text} />
          </span>
        )}
      </>
    );

  const label = labels.search;

  const says = !open
    ? ''
    : state === 'busy'
      ? labels.looking
      : state === 'bad'
        ? labels.failed
        : none
          ? labels.nothing(query)
          : query
            ? `${count} ${labels.found}`
            : '';

  const flow = calm || first ? { duration: 0 } : glide;
  const float = open || alive;
  const w = open ? wide : box.w;

  const x = open
    ? spot.end
      ? Math.max(8 + wide, Math.min(spot.x + box.w, box.vw - 8)) - spot.x - box.w
      : Math.max(8, Math.min(spot.x, box.vw - 8 - wide)) - spot.x
    : 0;

  const point = (y: number) => ({ opacity: 0, scale: 0.2, y: y * 0.2 - 22 });
  const from = { transformOrigin: spot.rtl ? 'calc(100% - 24px) 0' : '24px 0' };

  const gone = (y: number) => ({
    ...point(y),
    transition: { ...spring(520, 44), opacity: { duration: 0.14 } },
  });

  const come = { ...glide, opacity: { duration: 0.18 } };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        role="search"
        className={'pkm-seek' + (className ? ' ' + className : '')}
        data-compact={compact || undefined}
      >
        <motion.div
          ref={card}
          className="pkm-seek-card"
          data-open={open || undefined}
          initial={false}
          animate={{
            width: first ? '100%' : w,
            height: open ? top + view : FIELD,
            '--_c': open ? 26 : 22,
            x,
            y: lift,
          }}
          transition={flow}
          style={
            float
              ? {
                  position: 'fixed',
                  top: spot.y,
                  ...(spot.end ? { left: 'auto', right: box.vw - spot.x - box.w } : { left: spot.x }),
                }
              : { position: 'absolute', top: 0, left: 0 }
          }
        >
          <input
            ref={field}
            type="text"
            role="combobox"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={label}
            placeholder={label}
            aria-expanded={open && picks.length > 0}
            aria-controls={id + 'l'}
            aria-activedescendant={open && now ? id + now.key.replace(/\s/g, '_') : undefined}
            aria-autocomplete="list"
            inert={compact && !open}
            value={text}
            onChange={(event) => type(event.target.value)}
            onClick={show}
            onKeyDown={keys}
            style={{ paddingInlineEnd: query && open && count && state !== 'bad' ? 128 : 48 }}
          />
          <AnimatePresence initial={false}>
            {open && !!query && count > 0 && state !== 'bad' && (
              <motion.span
                key="n"
                className="pkm-seek-count"
                data-old={stale || undefined}
                aria-hidden="true"
                initial={{ opacity: 0, x: spot.rtl ? -14 : 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: spot.rtl ? -14 : 14, transition: { duration: 0.12 } }}
                transition={come}
              >
                <Figures value={count} size={14.5} weight={1.3} />
                <span>{labels.found}</span>
              </motion.span>
            )}
          </AnimatePresence>
          <button
            type="button"
            className="pkm-seek-end"
            tabIndex={open || text ? undefined : -1}
            aria-hidden={!(open || text) || undefined}
            data-key-only={!(open || text) || undefined}
            aria-label={text ? labels.clear : labels.close}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => (text ? clear() : open ? hide(true) : enter())}
          >
            <i data-off={open || !!text || compact || hotkey !== '/' || undefined} />
            <Ink
              shape={open || text ? 'cross' : hotkey === '/' && !compact ? 'slash' : null}
              size={18}
              weight={1.5}
            />
          </button>
          <div className="pkm-seek-all" style={first ? undefined : { width: shell }}>
            <AnimatePresence>
              {tabs && (
                <motion.div
                  key="tabs"
                  className="pkm-seek-tabs"
                  style={from}
                  initial={point(0)}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={gone(0)}
                  transition={come}
                  onPointerDown={(event) => event.preventDefault()}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  <Tabs
                    label={labels.kinds}
                    value={within || '*'}
                    onChange={(key) => {
                      setKind(key === '*' ? '' : key);
                      setSel(null);
                    }}
                    items={[
                      { id: '*', label: labels.everything },
                      ...kinds.map((key) => ({
                        id: key,
                        label: key,
                        disabled: !found.some((hit) => hit.item.kind === key),
                      })),
                    ]}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <motion.div
              ref={list}
              className="pkm-seek-list"
              id={id + 'l'}
              role="listbox"
              aria-label={label}
              aria-busy={state === 'busy' || undefined}
              data-old={stale || undefined}
              data-list=""
              initial={false}
              animate={{ y: top }}
              transition={flow}
              style={{ height: view }}
              onScroll={(event) => {
                lens.current?.scrolled(event.currentTarget.scrollTop);
                eye.current();
              }}
            >
              <AnimatePresence>
                {lines.map((otherLine, i) => {
                  const pick = pickable(otherLine);
                  const on = otherLine === now;
                  const href = otherLine.at === 'all' ? undefined : otherLine.href;
                  const Row = (href ? motion.a : motion.div) as typeof motion.a;

                  return (
                    <Row
                      key={otherLine.key}
                      data-key={otherLine.key}
                      data-at={otherLine.at}
                      data-on={on || undefined}
                      className="pkm-seek-row"
                      style={{ ...from, height: otherLine.h, zIndex: 40 - i }}
                      initial={point(otherLine.y)}
                      animate={{ opacity: 1, scale: 1, y: otherLine.y }}
                      exit={gone(otherLine.y)}
                      transition={come}
                      {...(pick
                        ? {
                            id: id + otherLine.key.replace(/\s/g, '_'),
                            role: 'option',
                            'aria-selected': on,
                            href,
                            tabIndex: -1,
                            draggable: false,
                            onPointerMove: (event: React.PointerEvent) => {
                              if (event.pointerType === 'mouse' && !on) setSel(otherLine.key);
                            },
                            onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
                            onClick: (event: React.MouseEvent) => {
                              if (!(event.metaKey || event.ctrlKey || event.shiftKey))
                                take(otherLine, !!href);
                              else if (!href) take(otherLine, false);
                            },
                          }
                        : { role: 'presentation' })}
                    >
                      {inside(otherLine)}
                      {otherLine.key === 'h-old' && (
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            store([]);
                            field.current?.focus({ preventScroll: true });
                          }}
                        >
                          {labels.forget}
                        </button>
                      )}
                      {otherLine.key === 'bad' && (
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => setTurn((previous) => previous + 1)}
                        >
                          {labels.again}
                        </button>
                      )}
                      {otherLine.at === 'old' && (
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-hidden="true"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            forget(otherLine.hit!.item);
                          }}
                        >
                          <Ink shape="cross" size={16} weight={1.4} />
                        </button>
                      )}
                    </Row>
                  );
                })}
              </AnimatePresence>
            </motion.div>
            <div ref={glass} className="pkm-seek-glass" aria-hidden="true" inert>
              <div ref={copy}>
                {lines.map(
                  (otherLine, i) =>
                    !!now &&
                    Math.abs(i - lines.indexOf(now)) < 3 && (
                      <div
                        key={otherLine.key}
                        className="pkm-seek-row"
                        data-at={otherLine.at}
                        style={{ height: otherLine.h, top: top + otherLine.y }}
                      >
                        {inside(otherLine)}
                      </div>
                    ),
                )}
              </div>
            </div>
            <svg className="pkm-seek-lens" aria-hidden="true">
              <path
                ref={home}
                data-rest=""
                d={draw(24.2, 21.2, REST, REST).line}
                data-away={(open && !!now && state !== 'busy') || undefined}
              />
              <path ref={line} d={draw(compact ? 21.2 : 24.2, 21.2, REST, REST).line} />
            </svg>
          </div>
          {compact && (
            <button
              ref={opener}
              type="button"
              className="pkm-seek-open"
              aria-label={label}
              aria-expanded={open}
              inert={open}
              onClick={enter}
            />
          )}
        </motion.div>
        <span className="pkm-sr" role="status">
          {says}
        </span>
      </div>
    </MotionConfig>
  );
}
