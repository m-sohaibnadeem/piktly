import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, SHAPES, type InkShape } from '../../foundation/ink';
import { Nib, type NibHandle } from '../../foundation/nib';
import { Fit, Written } from '../../foundation/written';
import { corner, feel, glide, snap } from '../../foundation/springs';
import { match } from '../../foundation/match';
import './command-menu.css';

export type Command = {
  id: string;
  label: string;
  /** A name of an ink icon, or any icon of your own. */
  icon?: InkShape | ReactNode;
  /** A few soft words after the label. */
  note?: string;
  /** Other words people may type for it: "dark night colour". */
  words?: string;
  /** The heading it stands under. */
  group?: string;
  /** "⌘D". It is only a label: your app listens for the keys. */
  keys?: string;
  /** This is how it is set now. */
  checked?: boolean;
  disabled?: boolean;
  /** Red. */
  danger?: boolean;
  /** Asks once more, with these words. */
  sure?: string;
  onSelect?: () => unknown;
  /** Said in the button while it works: "Sending". */
  doing?: string;
  /** Said in the button when it has worked. If `onSelect` returns a promise, only after that. */
  done?: string;
  failed?: string;
  /** Stay open, for something you may want to change twice. */
  stay?: boolean;
  /** Opens more commands in the same surface. */
  items?: Command[];
  /** What the field says then: "Move to which folder?" */
  ask?: string;
};

/** Words of an answer, or the ids of commands that would do what was asked. */
export type AnswerPart = string | { run: string[] };

export type CommandMenuProps = {
  commands: Command[];
  /** In the button. */
  label?: string;
  /** In the field, when it is open. The same as the label if you leave it out. */
  placeholder?: string;
  /** Only the icon. */
  compact?: boolean;
  /** With ⌘ on a Mac, and Ctrl elsewhere. `null` for none. */
  hotkey?: string | null;
  /** Look somewhere else too, such as on your server. */
  search?: (text: string, about: { page: string | null; signal: AbortSignal }) => Promise<Command[]>;
  /** Let an AI answer what is typed. Plain text. */
  ask?: (question: string, about: { signal: AbortSignal }) => Promise<string> | AsyncIterable<AnswerPart>;
  /** Keep the last used ones in this browser, under this name. */
  remember?: string;
  onOpenChange?: (open: boolean) => void;
};

type Face = { shape: InkShape; text?: string } | null;
type Rect = { x: number; y: number; w: number; h: number };
type Item = { c: Command; path: Command[]; key: string; at?: number[]; score: number };

type Entry = { key: string; y: number; h: number } & (
  | { kind: 'title'; text: string }
  | { kind: 'say'; text: string }
  | {
      kind: 'row';
      label: string;
      icon?: Command['icon'];
      end?: ReactNode;
      item?: Item;
      look?: 'ask';
      disabled?: boolean;
      pick: () => void;
    }
);

type Asked = { q: string; text: string; run: string[]; state: 'wait' | 'done' | 'stopped' | 'failed' };
const FIELD = 60;
const IN = { x: 11, y: 8 };
const ROW = 46;
const TITLE = 34;
const MANY = 40;
const nothing = () => () => {};
const isMac = () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

const icon = (i: Command['icon'], size = 20) =>
  typeof i === 'string' && i in SHAPES ? <Ink shape={i as InkShape} size={size} weight={1.5} still /> : i;

const all = (list: Command[], path: Command[] = []): Item[] =>
  list.flatMap((command) => [
    { c: command, path, key: [...path, command].map((otherCommand) => otherCommand.id).join('/'), score: 0 },
    ...(command.items ? all(command.items, [...path, command]) : []),
  ]);

export function CommandMenu({
  commands,
  label = 'Search',
  placeholder = label,
  compact,
  hotkey = 'k',
  search,
  ask,
  remember,
  onOpenChange,
}: CommandMenuProps) {
  const [mode, setMode] = useState<'shut' | 'open' | 'closing'>('shut');
  const [face, setFace] = useState<Face>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const before = useRef<HTMLElement | null>(null);
  const alive = useRef(true);
  const timer = useRef(0);
  const run = useRef(0);
  const id = useId();
  const mac = useSyncExternalStore(nothing, isMac, () => null);
  const tell = useRef(onOpenChange);

  useInsertionEffect(() => {
    tell.current = onOpenChange;
  });

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const open = useCallback(() => {
    before.current =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : trigger.current;

    clearTimeout(timer.current);
    run.current++;

    if (remember)
      try {
        const result = JSON.parse(localStorage.getItem(remember) ?? '[]');
        if (Array.isArray(result)) setRecent(result.filter((reason) => typeof reason === 'string'));
      } catch {
        /* not allowed here */
      }

    flushSync(() => {
      setFace(null);
      setMode('open');
    });

    tell.current?.(true); // at once, so that a phone lets the field take the keyboard
  }, [remember]);

  const close = useCallback(() => {
    setMode((previous) => (previous === 'open' ? 'closing' : previous));
    const element = before.current;
    (element?.isConnected ? element : trigger.current)?.focus({ preventScroll: true });
    tell.current?.(false);
  }, []);

  const now = useRef(mode);

  useInsertionEffect(() => {
    now.current = mode;
  });

  useEffect(() => {
    if (!hotkey) return;

    const on = (event: globalThis.KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== hotkey.toLowerCase() ||
        !(isMac() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)
      )
        return;

      event.preventDefault();
      if (event.repeat) return;
      if (now.current === 'open') close();
      else open();
    };

    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [hotkey, open, close]);

  const used = (key: string) =>
    setRecent((previous) => {
      const next = [key, ...previous.filter((value) => value !== key)].slice(0, 12);

      if (remember)
        try {
          localStorage.setItem(remember, JSON.stringify(next));
        } catch {
          /* full, or not allowed */
        }

      return next;
    });

  /* What you chose happens now. The button says so when it is true, not before. */
  const act = (command: Command, key: string) => {
    if (!command.danger) used(key);
    if (!command.stay) close();
    const mine = ++run.current;
    let out: unknown;

    const say = (item: Face) => {
      if (!alive.current || run.current !== mine) return;
      setFace(item);
      clearTimeout(timer.current);

      if (item && item.shape !== 'loop')
        timer.current = window.setTimeout(() => setFace(null), item.shape === 'cross' ? 3600 : 2200);
    };

    const bad = () => say({ shape: 'cross', text: command.failed ?? 'That didn’t work' });
    const good = () => say(command.done ? { shape: 'check', text: command.done } : null);

    try {
      out = command.onSelect?.();
    } catch {
      bad();
      return;
    }

    if (out instanceof Promise) {
      const t = setTimeout(() => say({ shape: 'loop', text: command.doing ?? command.label }), 220);

      out.then(
        () => {
          clearTimeout(t);
          good();
        },
        () => {
          clearTimeout(t);
          bad();
        },
      );
    } else good();
  };

  const keys = hotkey && mac !== null ? (mac ? '⌘' : 'Ctrl ') + hotkey.toUpperCase() : '';

  return (
    <MotionConfig reducedMotion="user">
      <span className="pkm-cmd">
        <button
          ref={trigger}
          type="button"
          className="pkm-cmd-button"
          data-compact={compact || undefined}
          data-away={mode !== 'shut' || undefined}
          data-face={face?.shape}
          aria-haspopup="dialog"
          aria-expanded={mode === 'open'}
          aria-label={label}
          aria-keyshortcuts={keys ? (mac ? 'Meta+' : 'Control+') + hotkey!.toUpperCase() : undefined}
          onClick={() => (mode === 'open' ? close() : open())}
        >
          <span className="pkm-cmd-mark">
            <Ink shape={face?.shape ?? 'search'} size={18} weight={1.6} still={!face} />
          </span>
          {!compact && (
            <>
              <span className="pkm-cmd-label">
                <Written text={face?.text ?? label} />
              </span>
              {hotkey && <kbd data-off={!!face || undefined}>{keys}</kbd>}
            </>
          )}
        </button>
        <span className="pkm-sr" role="status">
          {face ? (face.shape === 'loop' ? `${face.text}, working on it` : face.text) : ''}
        </span>
        {mode !== 'shut' && (
          <Palette
            {...{
              id,
              commands,
              label,
              placeholder,
              compact,
              keys,
              face,
              recent,
              trigger,
              search,
              ask,
              act,
              close,
            }}
            open={mode === 'open'}
            onShut={() => setMode('shut')}
          />
        )}
      </span>
    </MotionConfig>
  );
}

type PaletteProps = Pick<CommandMenuProps, 'commands' | 'compact' | 'search' | 'ask'> & {
  id: string;
  label: string;
  placeholder: string;
  keys: string;
  face: Face;
  recent: string[];
  trigger: React.RefObject<HTMLButtonElement | null>;
  act: (c: Command, key: string) => void;
  close: () => void;
  open: boolean;
  onShut: () => void;
};

/** The button, grown. It is one surface all the way: the icon, the words and the keys are the same ones. */
function Palette({
  id,
  commands,
  label,
  placeholder,
  compact,
  keys,
  face,
  recent,
  trigger,
  search,
  ask,
  act,
  close,
  open,
  onShut,
}: PaletteProps) {
  const calm = useReducedMotion();
  const layer = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [where, setWhere] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [fly, setFly] = useState({ y: -FIELD / 2, slow: true });
  const [asked, setAsked] = useState<Asked | null>(null);
  const [answered, setAnswered] = useState(false);
  const [tall, setTall] = useState(0);
  const stop = useRef<AbortController | null>(null);
  const [crumbWide, setCrumbWide] = useState(0);
  const [crumbFrom, setCrumbFrom] = useState(0);
  const ready = useRef(0);

  /* Where it is, and where it goes. */
  const place = useCallback(() => {
    const visualViewport = window.visualViewport;
    const w = document.documentElement.clientWidth;
    const h = visualViewport?.height ?? innerHeight;
    const small = w < 560 || h < 560;
    const rect = trigger.current?.getBoundingClientRect();
    const roof = visualViewport?.offsetTop ?? 0;
    const wide = Math.min(640, w - (small ? 16 : 32));

    const seen =
      !!rect &&
      rect.width > 0 &&
      rect.bottom > 0 &&
      rect.top < innerHeight &&
      rect.right > 0 &&
      rect.left < w;

    // It opens around its button. Only a button that is out of sight opens it in the middle.
    const gap = 8;

    const side = !seen
      ? 0.5
      : (rect.left + rect.right) / 2 < w * 0.4
        ? 0
        : (rect.left + rect.right) / 2 > w * 0.6
          ? 1
          : 0.5;

    const x = seen
      ? Math.min(
          Math.max(rect.left - IN.x - (wide - rect.width - 2 * IN.x) * side, Math.min(gap, rect.left)),
          Math.max(w - gap, rect.right) - wide,
        )
      : (w - wide) / 2;

    const top = seen
      ? Math.max(
          roof + Math.min(8, Math.max(0, rect.top - roof)),
          Math.min(rect.top - IN.y, roof + h - 14 - FIELD - 320),
        )
      : roof + (small ? 10 : Math.min(h * 0.14, 130));

    return {
      seen,
      home: seen
        ? ({ x: rect.left, y: rect.top, w: rect.width, h: rect.height } as Rect)
        : { x: w / 2 - 24, y: top, w: 48, h: 48 },
      x,
      y: top,
      w: wide,
      max: Math.max(120, Math.min(440, roof + h - top - FIELD - 14)),
    };
  }, [trigger]);

  const [geo, setGeo] = useState(place);
  const [here, setHere] = useState(false);
  const [jump, setJump] = useState(false);

  useIsoLayoutEffect(() => {
    const element = layer.current!;
    if (element.showPopover && !element.matches(':popover-open')) element.showPopover();
  }, []);

  useIsoLayoutEffect(() => {
    if (open) {
      setGeo(place());
      setJump(false);
      setHere(true);
      setQuery('');
      setWhere([]);
      setSel(null);
      setArmed(null);
      setAsked(null);
      setFly({ y: -FIELD / 2, slow: true });
      field.current?.focus({ preventScroll: true });
    } else {
      setGeo(place());
      setJump(false);
      setHere(false);
      stop.current?.abort();
      setFly({ y: -FIELD / 2, slow: false });
    }
  }, [open, place]);

  useEffect(() => {
    const on = () => {
      setJump(true);
      setGeo(place());
    };

    const visualViewport = window.visualViewport;
    addEventListener('resize', on);
    visualViewport?.addEventListener('resize', on);

    const back = () => {
      if (!open) on();
    };

    addEventListener('scroll', back, { passive: true });

    return () => {
      removeEventListener('resize', on);
      visualViewport?.removeEventListener('resize', on);
      removeEventListener('scroll', back);
    };
  }, [place, open]);

  useEffect(() => {
    const element = layer.current!;

    const hold = (event: Event) => {
      const target = list.current;

      if (!target?.contains(event.target as Node) || target.scrollHeight <= target.clientHeight)
        event.preventDefault();
    };

    element.addEventListener('wheel', hold, { passive: false });
    element.addEventListener('touchmove', hold, { passive: false });

    return () => {
      element.removeEventListener('wheel', hold);
      element.removeEventListener('touchmove', hold);
      stop.current?.abort();
    };
  }, []);

  /* What can be chosen here. */
  const pages = useMemo(() => {
    const out: Command[] = [];
    let at = commands;

    for (const word of where) {
      const command = at.find((candidate) => candidate.id === word);
      if (!command?.items) break;
      out.push(command);
      at = command.items;
    }

    return out;
  }, [commands, where]);

  const page = pages.at(-1);
  const text = query.trim();
  const root = where.length ? pages.map((command) => command.id).join('/') + '/' : '';
  const flat = useMemo(() => all(commands), [commands]);

  const [far, setFar] = useState<{
    q: string;
    page: string | null;
    list: Command[];
    state: 'idle' | 'busy' | 'failed';
  }>({ q: '', page: null, list: [], state: 'idle' });

  const look = useRef(search);

  useInsertionEffect(() => {
    look.current = search;
  });

  const pageId = page?.id ?? null;
  const [again, setAgain] = useState(0);

  useEffect(() => {
    if (!look.current || !open) return;
    if (!text) {
      setFar({ q: '', page: pageId, list: [], state: 'idle' });
      return;
    }

    const controller = new AbortController();
    setFar((previous) => ({ ...previous, state: 'busy' }));

    const timer = setTimeout(() => {
      Promise.resolve()
        .then(() => look.current!(text, { page: pageId, signal: controller.signal }))
        .then(
          (otherCommands) => {
            if (!controller.signal.aborted)
              setFar({ q: text, page: pageId, list: otherCommands, state: 'idle' });
          },
          () => {
            if (!controller.signal.aborted) setFar({ q: text, page: pageId, list: [], state: 'failed' });
          },
        );
    }, 160);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, pageId, open, again]);

  const found = useMemo<Item[]>(() => {
    if (!text)
      return whereItems(
        pages.map((command) => command.id),
        flat,
        recent,
      );

    const near = flat
      .filter((item) => item.key.startsWith(root))
      .flatMap((item) => {
        const otherMatch = match(
          text,
          item.c.label,
          [item.c.words, item.c.group, ...item.path.slice(pages.length).map((command) => command.label)].join(
            ' ',
          ),
        );

        return otherMatch
          ? [
              {
                ...item,
                at: otherMatch.at,
                score:
                  otherMatch.score +
                  (recent.includes(item.key) ? 6 : 0) -
                  (item.path.length - pages.length) * 4,
              },
            ]
          : [];
      })
      .sort((a, b) => b.score - a.score);

    /* What came for other letters stays only as long as it still fits. */
    const more = (far.page === pageId ? far.list : []).flatMap((command) => {
      const otherMatch = match(text, command.label, [command.words, command.note, command.group].join(' '));

      return otherMatch || far.q === text
        ? [{ c: command, path: [], key: 'far/' + command.id, at: otherMatch?.at ?? [], score: 0 }]
        : [];
    });

    return [...near, ...more];
  }, [flat, text, pages, root, recent, far, pageId]);

  const go = (item: Item, y: number) => {
    setFly({ y: y + ROW / 2 - (list.current?.scrollTop ?? 0), slow: false });
    setCrumbFrom(y - (list.current?.scrollTop ?? 0) + FIELD / 2 + ROW / 2);
    setWhere([...item.path, item.c].map((command) => command.id));
    setQuery('');
    setSel(null);
    setArmed(null);
  };

  const up = () => {
    const key = where.join('/');
    const at = layOut(whereItems(where.slice(0, -1), flat, recent), false).find((entry) => entry.key === key);
    const y = at?.y ?? 0;
    setFly({ y: y + ROW / 2, slow: false });
    setCrumbFrom(y + FIELD / 2 + ROW / 2);
    setWhere(where.slice(0, -1));
    setQuery('');
    setSel(key);
    setArmed(null);
  };

  const choose = (item: Item, y: number) => {
    const command = item.c;
    if (command.disabled) return;
    if (command.items) {
      go(item, y);
      return;
    }

    if (command.sure && armed !== item.key) {
      setArmed(item.key);
      ready.current = performance.now();
      return;
    }

    if (command.sure && performance.now() - ready.current < 300) return;
    setArmed(null);
    act(command, item.key);
  };

  const question = async (value: string) => {
    if (!ask) return;
    stop.current?.abort();
    const controller = new AbortController();
    stop.current = controller;

    const mine = (callback: (x: Asked) => Asked) => {
      if (stop.current === controller) setAsked((previous) => (previous ? callback(previous) : previous));
    };

    setAnswered(false);
    setTall(0);
    setSel(null);
    setAsked({ q: value, text: '', run: [], state: 'wait' });

    try {
      const out = ask(value, { signal: controller.signal });

      if (Symbol.asyncIterator in out) {
        for await (const answerPart of out) {
          if (controller.signal.aborted) return;

          mine((otherAsked) =>
            typeof answerPart === 'string'
              ? { ...otherAsked, text: otherAsked.text + answerPart }
              : { ...otherAsked, run: answerPart.run },
          );
        }
      } else {
        const result = await out;
        mine((otherAsked) => ({ ...otherAsked, text: result }));
      }

      if (!controller.signal.aborted)
        mine((otherAsked) => ({
          ...otherAsked,
          state: otherAsked.text.trim() || otherAsked.run.length ? 'done' : 'failed',
        }));
    } catch (reason) {
      if (!controller.signal.aborted)
        mine((otherAsked) => ({
          ...otherAsked,
          state: 'failed',
          text: otherAsked.text || (reason instanceof Error && reason.message) || 'That didn’t work.',
        }));
    }
  };

  const halt = () => {
    stop.current?.abort();

    setAsked((previous) =>
      previous && previous.state === 'wait' ? { ...previous, state: 'stopped' } : previous,
    );

    field.current?.focus({ preventScroll: true });
  };

  const leave = () => {
    stop.current?.abort();
    setFly({ y: -FIELD / 2, slow: false });
    setAsked(null);
    setSel(null);
  };

  const type = (value: string) => {
    setFly({ y: -FIELD / 2, slow: false });
    setQuery(value);
    setSel(null);
    setArmed(null);
    if (asked) leave();
    if (list.current) list.current.scrollTop = 0;
  };

  /* Every row has its place. When the list changes they glide to their new ones. */
  const [copied, setCopied] = useState(false);

  const waiting = asked?.state === 'wait' || (!!asked && !answered);
  const entries: Entry[] = [];

  if (!here) {
    /* everything goes back into the icon */
  } else if (asked) {
    let y = tall;

    const add = (
      key: string,
      name: string,
      i: Command['icon'],
      pick: () => void,
      item?: Item,
      end?: ReactNode,
    ) => {
      entries.push({ key, kind: 'row', y, h: ROW, label: name, icon: i, pick, item, end });
      y += ROW;
    };

    if (!waiting) {
      if (asked.state !== 'failed')
        for (const value of asked.run) {
          const item = flat.find((candidate) => candidate.key === value || candidate.c.id === value);

          if (item) {
            const at = y;
            add('do/' + item.key, item.c.label, item.c.icon, () => choose(item, at), item, end(item, true));
          }
        }

      if (asked.state !== 'failed' && asked.text.trim())
        add('copy', copied ? 'Copied' : 'Copy the answer', copied ? 'check' : 'copy', () => {
          void navigator.clipboard?.writeText(asked.text.trim()).then(
            () => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            },
            () => {},
          );
        });

      if (asked.state !== 'done') add('again', 'Ask again', 'again', () => void question(asked.q));
    }
  } else {
    const askRow = (y: number): Entry => ({
      key: 'ask',
      kind: 'row',
      y,
      h: ROW,
      label: `Ask “${text}”`,
      icon: 'ask',
      look: 'ask',
      pick: () => {
        setFly({ y: y + ROW / 2, slow: false });
        void question(text);
      },
    });

    const first = !!ask && !!text && (/[?？]$/.test(text) || text.split(/\s+/).length > 3 || !found.length);

    entries.push(
      ...layOut(found, !!text, first ? ROW : 0).map((entry) =>
        entry.kind === 'row'
          ? { ...entry, end: end(entry.item!, !!text), pick: () => choose(entry.item!, entry.y) }
          : entry,
      ),
    );

    let y = Math.max(first ? ROW : 0, ...entries.map((entry) => entry.y + entry.h));

    if (ask && text) {
      if (first) entries.unshift(askRow(0));
      else {
        entries.push(askRow(y));
        y += ROW;
      }
    }

    if (search && text && far.state === 'failed') {
      entries.push({
        key: 'far-again',
        kind: 'row',
        y,
        h: ROW,
        label: 'Part of the search didn’t work. Try again',
        icon: 'again',
        pick: () => setAgain((previous) => previous + 1),
      });

      y += ROW;
    }

    if (!entries.length)
      entries.push({
        key: 'none',
        kind: 'say',
        y,
        h: 56,
        text: far.state === 'busy' ? 'Looking' : text ? `Nothing for “${text}”` : 'Nothing here yet',
      });
  }

  function end(item: Item, searching: boolean): ReactNode {
    const from =
      item.path
        .slice(searching && !asked ? pages.length : 0)
        .map((command) => command.label)
        .join(' › ') || item.c.group;

    if (item.c.checked) return <Ink shape="check" size={18} weight={1.6} />;
    if (item.c.items) return <Ink shape="right" size={16} weight={1.5} />;
    if (searching && from) return <small>{from}</small>;
    return item.c.keys ? <kbd>{item.c.keys}</kbd> : null;
  }

  const rows = entries.filter((entry): entry is Entry & { kind: 'row' } => entry.kind === 'row');
  const current = rows.find((row) => row.key === sel) ?? rows[0];

  const deep = entries.length
    ? Math.max(...entries.map((entry) => entry.y + entry.h)) + 8
    : asked
      ? tall + 8
      : 0;

  const high = here ? Math.min(deep, geo.max) : 0;

  const move = (d: number, to?: number) => {
    if (!rows.length) return;
    const i = to ?? (rows.indexOf(current!) + d + rows.length) % rows.length;
    const row = rows[i];
    setSel(row.key);
    setArmed(null);
    const element = list.current!;
    const top = i === 0 ? 0 : row.y - 8;

    if (top < element.scrollTop) element.scrollTo({ top });
    else if (row.y + row.h + 8 > element.scrollTop + high)
      element.scrollTo({ top: row.y + row.h + 8 - high });
  };

  const press = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;

    const eat = () => {
      event.preventDefault();
      event.stopPropagation();
    };

    if (event.key === 'ArrowDown' || (event.ctrlKey && event.key === 'n')) {
      eat();
      move(1);
    } else if (event.key === 'ArrowUp' || (event.ctrlKey && event.key === 'p')) {
      eat();
      move(-1);
    } else if (event.key === 'PageDown' || event.key === 'PageUp') {
      eat();
      const i = rows.indexOf(current!);
      move(0, Math.max(0, Math.min(rows.length - 1, i + (event.key === 'PageDown' ? 7 : -7))));
    } else if (event.key === 'Escape') {
      eat();

      if (armed) setArmed(null);
      else if (asked) leave();
      else if (where.length) up();
      else close();
    } else if (event.key === 'Backspace' && !query && where.length) {
      eat();
      if (!event.repeat) up();
    } else if (event.key === 'Enter' && event.target === field.current) {
      eat();
      if (event.repeat) return;
      if (current && performance.now() - shownAt.current > 350) current.pick();
    } else if (event.key === 'Tab') {
      eat();

      const elements = [
        ...layer.current!.querySelectorAll<HTMLElement>('input, button:not([tabindex="-1"])'),
      ];

      elements[
        (elements.indexOf(document.activeElement as HTMLElement) +
          (event.shiftKey ? -1 : 1) +
          elements.length) %
          elements.length
      ]?.focus();
    }
  };

  const shownAt = useRef(0);

  useEffect(() => {
    if (answered) shownAt.current = performance.now();
  }, [answered]);

  useEffect(() => {
    if (!waiting && asked) setFly({ y: tall - 10, slow: true });
  }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = asked?.state === 'wait';

  const box = here
    ? { left: geo.x, top: geo.y, width: geo.w, height: FIELD + high, borderRadius: corner(26) }
    : {
        left: geo.home.x,
        top: geo.home.y,
        width: geo.home.w,
        height: geo.home.h,
        borderRadius: corner(geo.home.h / 2),
      };

  const [start] = useState(() => ({
    left: geo.home.x,
    top: geo.home.y,
    width: geo.home.w,
    height: geo.home.h,
    borderRadius: corner(geo.home.h / 2),
  }));

  const flow = calm || jump ? { duration: 0 } : glide;
  const say = page?.ask ?? (page ? `Search in ${page.label}` : placeholder);
  const pad = 56 + (page ? crumbWide + 10 : 0);

  const mark: InkShape = here
    ? page || asked
      ? 'left'
      : far.state === 'busy' && text
        ? 'loop'
        : 'search'
    : (face?.shape ?? 'search');

  return (
    <div
      ref={layer}
      popover="manual"
      className="pkm-cmd-layer"
      data-open={open || undefined}
      onKeyDown={press}
    >
      <motion.div
        className="pkm-cmd-dim"
        initial={{ opacity: 0 }}
        animate={{ opacity: here ? 1 : 0 }}
        transition={{ duration: calm ? 0 : 0.25 }}
        onPointerDown={(event) => {
          event.preventDefault();
          close();
        }}
      />
      <motion.div
        className="pkm-cmd-box"
        role="dialog"
        aria-modal={open || undefined}
        aria-label={label}
        data-open={here || undefined}
        initial={{ ...start, opacity: geo.seen ? 1 : 0 }}
        animate={{ ...box, opacity: here || geo.seen ? 1 : 0 }}
        transition={flow}
        onAnimationComplete={() => {
          if (!open) onShut();
        }}
        onPointerDown={(event) => {
          if (event.target !== field.current) event.preventDefault();
        }}
      >
        <motion.div
          className="pkm-cmd-field"
          initial={false}
          animate={{ height: here ? FIELD : geo.home.h }}
          transition={flow}
        >
          <motion.button
            type="button"
            className="pkm-cmd-mark"
            tabIndex={page || asked ? undefined : -1}
            aria-label="Back"
            aria-hidden={!(page || asked) || undefined}
            disabled={!(page || asked)}
            initial={{ insetInlineStart: compact ? (geo.home.w - 18) / 2 : 14 }}
            animate={{ insetInlineStart: here ? 14 + IN.x : compact ? (geo.home.w - 18) / 2 : 14 }}
            transition={flow}
            onClick={() => {
              if (asked) leave();
              else up();

              field.current?.focus({ preventScroll: true });
            }}
          >
            <Ink shape={mark} size={18} weight={1.6} still={!!here || !face} />
          </motion.button>
          <AnimatePresence initial={false} custom={crumbFrom}>
            {page && here && (
              <motion.span
                key={root}
                className="pkm-cmd-crumb"
                ref={(element) => {
                  if (element && element.offsetWidth !== crumbWide) setCrumbWide(element.offsetWidth);
                }}
                custom={crumbFrom}
                variants={{ away: (y: number) => ({ y, transition: { ...glide } }) }}
                initial="away"
                animate={{ y: 0 }}
                exit="away"
                transition={glide}
              >
                <i />
                {page.label}
              </motion.span>
            )}
          </AnimatePresence>
          <motion.span
            className="pkm-cmd-hint"
            initial={{ insetInlineStart: 42 }}
            animate={{ insetInlineStart: here ? pad : 42 }}
            transition={flow}
            data-off={(here && !!query) || (compact && !here) || undefined}
            aria-hidden
          >
            <Written text={here ? say : (face?.text ?? label)} />
          </motion.span>
          <input
            ref={field}
            type="text"
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls={id + 'l'}
            aria-activedescendant={current ? id + current.key : undefined}
            aria-autocomplete="list"
            aria-label={say}
            value={query}
            style={{ paddingInlineStart: pad }}
            onChange={(event) => type(event.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint={asked || !text ? 'go' : 'search'}
            tabIndex={open ? undefined : -1}
          />
          {keys && !compact && <kbd data-off={here || undefined}>{keys}</kbd>}
          <button
            type="button"
            className="pkm-cmd-end"
            tabIndex={open ? undefined : -1}
            aria-label={busy ? 'Stop' : 'Close'}
            onClick={() => (busy ? halt() : close())}
          >
            <Ink shape={here ? (busy ? 'stop' : 'cross') : null} size={18} weight={1.6} />
          </button>
        </motion.div>
        <div
          ref={list}
          className="pkm-cmd-list"
          style={{ width: geo.w, height: high || undefined }}
          data-more={deep > geo.max || undefined}
        >
          <div style={{ height: deep }} />
          {current && !waiting && (
            <motion.i
              className="pkm-cmd-here"
              data-danger={(armed === current.key && here) || undefined}
              data-ask={current.look}
              initial={{ y: current.y, opacity: 0 }}
              animate={{ y: current.y, opacity: here ? 1 : 0 }}
              transition={
                calm
                  ? { duration: 0 }
                  : { ...snap, opacity: { duration: 0.14, delay: fly.slow && here ? 0.14 : 0 } }
              }
            />
          )}
          {asked && here && <Reply key={asked.q} {...{ asked }} onTall={setTall} onWritten={setAnswered} />}
          <div id={id + 'l'} role="listbox" aria-label={label}>
            <AnimatePresence initial custom={fly}>
              {entries.map((entry, i) => (
                <motion.div
                  key={entry.key}
                  {...(entry.kind === 'row'
                    ? {
                        id: id + entry.key,
                        role: 'option',
                        'aria-selected': entry === current,
                        'aria-disabled': entry.item?.c.disabled || undefined,
                      }
                    : { role: 'presentation' })}
                  className={'pkm-cmd-' + entry.kind}
                  style={{ height: entry.h }}
                  data-look={entry.kind === 'row' ? entry.look : undefined}
                  data-danger={(entry.kind === 'row' && entry.item?.c.danger) || undefined}
                  data-here={entry === current || undefined}
                  custom={fly}
                  variants={{
                    away: (item: typeof fly) => ({
                      y: item.y - entry.h / 2,
                      scale: 0.4,
                      opacity: 0,
                      transition: { duration: 0.18, ease: [0.4, 0, 0.6, 1], opacity: { duration: 0.1 } },
                    }),
                  }}
                  initial="away"
                  animate={{ y: entry.y, scale: 1, opacity: 1 }}
                  exit="away"
                  transition={
                    calm
                      ? { duration: 0 }
                      : {
                          ...(fly.slow ? glide : snap),
                          delay: fly.slow ? 0.05 + Math.min(i, 9) * 0.022 : 0,
                          opacity: { duration: 0.14, delay: fly.slow ? 0.08 + Math.min(i, 9) * 0.022 : 0.03 },
                        }
                  }
                  onPointerMove={
                    entry.kind === 'row'
                      ? (event) => {
                          if (
                            (event.movementX || event.movementY) &&
                            event.pointerType === 'mouse' &&
                            current !== entry
                          ) {
                            setSel(entry.key);
                            setArmed(null);
                          }
                        }
                      : undefined
                  }
                  onClick={
                    entry.kind === 'row'
                      ? () => {
                          setSel(entry.key);
                          entry.pick();
                        }
                      : undefined
                  }
                >
                  {entry.kind === 'row' ? (
                    <>
                      <span className="pkm-cmd-icon">
                        {icon(
                          entry.icon ??
                            (text ? entry.item?.path.findLast((command) => command.icon)?.icon : undefined),
                        )}
                      </span>
                      <Words
                        text={armed === entry.key ? entry.item!.c.sure! : entry.label}
                        at={armed === entry.key || !text || asked ? undefined : entry.item?.at}
                      />
                      {entry.item?.c.note && <small>{entry.item.c.note}</small>}
                      <span className="pkm-cmd-tail">{entry.end}</span>
                    </>
                  ) : (
                    entry.text
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
      <span className="pkm-sr" role="status">
        {!open
          ? ''
          : asked
            ? busy
              ? 'Waiting for an answer'
              : answered
                ? asked.text
                : ''
            : armed
              ? flat.find((item) => item.key === armed)?.c.sure
              : text
                ? rows.length === 1
                  ? '1 result'
                  : `${rows.length} results`
                : ''}
      </span>
    </div>
  );
}

const whereItems = (where: string[], flat: Item[], recent: string[]): Item[] => {
  const root = where.length ? where.join('/') + '/' : '';
  const direct = flat.filter((item) => item.path.length === where.length && item.key.startsWith(root));
  if (where.length) return direct;

  const top = recent
    .map((key) => flat.find((item) => item.key === key && !item.c.items && !item.c.disabled))
    .filter((item) => !!item)
    .slice(0, 3);

  return [
    ...top.map((item) => ({ ...item, score: 1 })),
    ...direct.filter((item) => !top.some((candidate) => candidate.key === item.key)),
  ];
};

/** Headings only while nothing is typed. After that the best one is simply first. */
function layOut(items: Item[], searching: boolean, y = 0): Entry[] {
  const out: Entry[] = [];
  const show = items.slice(0, MANY);

  const title = (text: string) => {
    out.push({ key: 'title/' + text, kind: 'title', y, h: TITLE, text });
    y += TITLE;
  };

  const add = (item: Item) => {
    out.push({
      key: item.key,
      kind: 'row',
      y,
      h: ROW,
      label: item.c.label,
      icon: item.c.icon,
      item: item,
      pick: () => {},
    });

    y += ROW;
  };

  if (searching) show.forEach(add);
  else {
    const top = show.filter((item) => item.score);
    const rest = show.filter((item) => !item.score);

    if (top.length) {
      title('Last used');
      top.forEach(add);
    }

    const groups = [...new Set(rest.map((item) => item.c.group ?? ''))];

    for (const group of groups) {
      if (group) title(group);
      else if (top.length) title('Everything');

      rest.filter((item) => (item.c.group ?? '') === group).forEach(add);
    }
  }

  if (items.length > MANY) {
    out.push({
      key: 'more',
      kind: 'say',
      y,
      h: 48,
      text: `${items.length - MANY} more. Type a little more to see them.`,
    });

    y += 48;
  }

  return out;
}

/** The letters that you typed stand out. */
function Words({ text, at }: { text: string; at?: number[] }) {
  if (!at?.length) return <Fit text={text} />;
  const hit = new Set(at);
  const parts: { s: string; on: boolean }[] = [];

  [...text].forEach((letter, i) => {
    const on = hit.has(i);
    const last = parts.at(-1);

    if (last && last.on === on) last.s += letter;
    else parts.push({ s: letter, on });
  });

  return (
    <span className="pkm-cmd-words">
      {parts.map((part, i) => (part.on ? <mark key={i}>{part.s}</mark> : part.s))}
    </span>
  );
}

/** The answer is written in the same surface, by the pen. */
function Reply({
  asked,
  onTall,
  onWritten,
}: {
  asked: Asked;
  onTall: (n: number) => void;
  onWritten: (on: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const nib = useRef<NibHandle>(null);
  const tip = useRef<HTMLElement>(null);
  const calm = useReducedMotion();
  const words = useMemo(() => asked.text.trim().match(/\s*\S+/g) ?? [], [asked.text]);
  const live = asked.state === 'wait';
  const ready = live ? Math.max(0, words.length - 1) : words.length;
  const [written, setShown] = useState(0);
  const shown = calm ? ready : written;
  const pace = useRef({ at: 0, ready });

  useInsertionEffect(() => {
    pace.current.ready = ready;
  });

  useEffect(() => {
    if (calm) return;
    let raf = 0;
    let last = 0;

    const frame = (ms: number) => {
      const dt = Math.min(0.1, last ? ((ms - last) / 1000) * feel().pace : 0);
      last = ms;
      const currentPace = pace.current;

      if (currentPace.at < currentPace.ready) {
        currentPace.at = Math.min(
          currentPace.ready,
          currentPace.at + dt * Math.max(14, (currentPace.ready - currentPace.at) * 2.6),
        );

        setShown(Math.floor(currentPace.at + 1e-6));
        raf = requestAnimationFrame(frame);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ready, calm]);

  const over = !live && shown >= words.length;

  useEffect(() => {
    onWritten(over);
    nib.current?.mood(over ? 'gone' : shown < ready ? 'write' : 'wait');
  }, [over, shown, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayoutEffect(() => {
    const element = box.current!;

    const say = () => {
      onTall(element.offsetHeight);
      const target = tip.current!;
      const rtl = getComputedStyle(element).direction === 'rtl';

      nib.current?.to(
        target.offsetLeft + (rtl ? -36 : shown ? 2 : -3),
        target.offsetTop + target.offsetHeight + 1,
        rtl ? 32 : element.clientWidth - target.offsetLeft - 24,
      );
    };

    say();
    const resizeObserver = new ResizeObserver(say);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [shown]);

  return (
    <div ref={box} className="pkm-cmd-reply" data-bad={asked.state === 'failed' || undefined}>
      {words.slice(0, shown).map((word, i) => (
        <span key={i}>{word}</span>
      ))}
      <i ref={tip} />
      {asked.state === 'stopped' && over && <small> Stopped here.</small>}
      <Nib ref={nib} />
    </div>
  );
}
