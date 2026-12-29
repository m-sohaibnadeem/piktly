import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  animate,
  motion,
  useIsPresent,
  useReducedMotion,
} from 'motion/react';
import { Follower } from '../../foundation/follower';
import { Ink, type InkShape } from '../../foundation/ink';
import { Fit } from '../../foundation/written';
import { corner, glide, snap, spring } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import './dropdown-menu.css';

export type MenuAction = {
  id: string;
  label: string;
  icon?: InkShape;
  note?: string;
  disabled?: boolean;
  /** Shown at the end: "⌘D". It is only a label: your app listens for the keys. */
  keys?: string;
  /** What is set now, for a row that opens more: "Newest first". */
  value?: string;
  /** Red. */
  danger?: boolean;
  /** Asks once more, with these words. */
  sure?: string;
  onSelect?: () => unknown;
  /** Said in the button when it has worked. If `onSelect` returns a promise, only after that. */
  done?: string;
  failed?: string;
  /** Opens more rows in the same surface. */
  items?: MenuEntry[];
};

export type MenuEntry =
  | MenuAction
  | { type: 'line'; id: string }
  | { type: 'title'; id: string; label: string }
  | {
      type: 'check';
      id: string;
      label: string;
      icon?: InkShape;
      note?: string;
      checked: boolean;
      disabled?: boolean;
      onChange: (on: boolean) => void;
    }
  | {
      type: 'choice';
      id: string;
      label: string;
      value: string;
      options: { value: string; label: string; note?: string; disabled?: boolean }[];
      onChange: (value: string) => void;
    };

export type DropdownMenuProps = {
  /** The words in the button. */
  label: string;
  items: MenuEntry[];
  icon?: InkShape;
  /** Three dots instead of words. The label becomes the heading of the menu. */
  compact?: boolean;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
};

type Row = {
  key: string;
  kind: 'action' | 'more' | 'check' | 'choice';
  label: string;
  icon?: InkShape;
  note?: string;
  keys?: string;
  value?: string;
  danger?: boolean;
  sure?: string;
  disabled?: boolean;
  on?: boolean;
  group?: string;
  pick: () => void;
};

type Part = { line: string } | { title: string; id: string } | { row: Row };
type Face = { shape: InkShape; text?: string } | null;
const HOLD = 450;
const EDGE = 8; // the menu stays this far from the edge of the screen

const isMore = (menuEntry: MenuEntry | undefined): menuEntry is MenuAction =>
  !!menuEntry && 'items' in menuEntry && !!menuEntry.items;

export function DropdownMenu({ label, items, icon, compact, disabled, onOpenChange }: DropdownMenuProps) {
  const [mode, setMode] = useState<'shut' | 'open' | 'closing'>('shut');
  const [byKeys, setByKeys] = useState<false | 'first' | 'last'>(false);
  const [face, setFace] = useState<Face>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const draggingRef = useRef(false);
  const handRef = useRef(false);
  const [quiet, setQuiet] = useState(false);
  const alive = useRef(true);
  const timer = useRef(0);
  const run = useRef(0);
  const id = useId();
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

  const open = (keys: false | 'first' | 'last') => {
    if (disabled) return;
    clearTimeout(timer.current);
    run.current++;
    setFace(null);
    handRef.current = !keys;
    setByKeys(keys);
    setMode('open');
    tell.current?.(true);
  };

  const close = useCallback((focus = true) => {
    draggingRef.current = false;
    setQuiet(handRef.current);
    if (focus) trigger.current?.focus({ preventScroll: true });
    setMode((previous) => (previous === 'open' ? 'closing' : previous));
    tell.current?.(false);
  }, []);

  /* What you chose happens now. The button says so when it is true, not before. */
  const act = (menuAction: MenuAction) => {
    close();
    const mine = ++run.current;
    let out: unknown;

    const say = (item: Face) => {
      if (!alive.current || run.current !== mine) return;
      setFace(item);
      clearTimeout(timer.current);

      if (item && item.shape !== 'loop')
        timer.current = window.setTimeout(() => setFace(null), item.shape === 'cross' ? 3200 : 1900);
    };

    const bad = () => say({ shape: 'cross', text: menuAction.failed ?? 'That didn’t work' });

    try {
      out = menuAction.onSelect?.();
    } catch {
      bad();
      return;
    }

    if (out instanceof Promise) {
      const t = setTimeout(() => say({ shape: 'loop' }), 220);

      out.then(
        () => {
          clearTimeout(t);
          say(menuAction.done ? { shape: 'check', text: menuAction.done } : null);
        },
        () => {
          clearTimeout(t);
          bad();
        },
      );
    } else if (menuAction.done) say({ shape: 'check', text: menuAction.done });
  };

  const down = (event: PointerEvent) => {
    if (event.button || event.pointerType !== 'mouse') return;
    event.preventDefault();
    trigger.current?.focus({ preventScroll: true });
    draggingRef.current = true;

    addEventListener(
      'pointerup',
      () =>
        setTimeout(() => {
          draggingRef.current = false;
        }),
      { once: true },
    );

    open(false);
  };

  const keys = (event: KeyboardEvent) => {
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) open('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      open('last');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <span className="pkm-dd">
        <button
          ref={trigger}
          type="button"
          className="pkm-dd-button"
          data-compact={compact || undefined}
          data-mode={mode}
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={mode === 'open'}
          aria-controls={mode === 'open' ? id : undefined}
          aria-label={label}
          onPointerDown={down}
          onClick={() => {
            if (mode !== 'open') open(false);
          }}
          data-quiet={quiet || undefined}
          onBlur={() => setQuiet(false)}
          onKeyDown={(event) => {
            setQuiet(false);
            keys(event);
          }}
        >
          <Head {...{ label, icon, compact, face }} open={false} />
        </button>
        <span className="pkm-sr" role="status">
          {face?.text ?? (face ? 'Working on it' : '')}
        </span>
        {mode !== 'shut' && (
          <Surface
            key="s"
            {...{
              id,
              label,
              items,
              icon,
              compact,
              face,
              byKeys,
              triggerRef: trigger,
              draggingRef,
              handRef,
              act,
              close,
            }}
            closing={mode === 'closing'}
            onReopen={() => open(false)}
            onShut={() => setMode('shut')}
          />
        )}
      </span>
    </MotionConfig>
  );
}

/**
 * What the button shows. The menu has the same thing in the same place, so nothing jumps when one becomes
 * the other.
 */
function Head({
  label,
  icon,
  compact,
  face,
  open,
}: {
  label: string;
  icon?: InkShape;
  compact?: boolean;
  face: Face;
  open: boolean;
}) {
  if (compact)
    return (
      <span className="pkm-dd-dots">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          {[5.5, 12, 18.5].map((x) => (
            <motion.circle
              key={x}
              cx="12"
              cy="12"
              r="1.6"
              initial={false}
              animate={{ x: open || face ? 0 : x - 12, scale: open || face ? 0 : 1 }}
              transition={snap}
            />
          ))}
        </svg>
        <Ink shape={face?.shape ?? (open ? 'cross' : null)} size={20} weight={1.5} />
      </span>
    );

  return (
    <>
      {(icon || face) && <Ink shape={face?.shape ?? icon!} size={18} weight={1.5} still={!face} />}
      <Fit text={face?.text ?? label} />
      <svg
        className="pkm-dd-chevron"
        data-open={open || undefined}
        viewBox="0 0 16 16"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 6.25L8 10.25L12 6.25" />
      </svg>
    </>
  );
}

type SurfaceProps = Pick<DropdownMenuProps, 'label' | 'items' | 'icon' | 'compact'> & {
  id: string;
  face: Face;
  byKeys: false | 'first' | 'last';
  closing: boolean;
  triggerRef: { current: HTMLButtonElement | null };
  draggingRef: { current: boolean };
  /** The last thing used was a pointer, not a key. */
  handRef: { current: boolean };
  act: (a: MenuAction) => void;
  close: (focus?: boolean) => void;
  onShut: () => void;
  onReopen: () => void;
};

const ticks = () => performance.now();

type LineProps = {
  row: Row;
  active: boolean;
  /** It was chosen once, and asks whether you are sure. */
  asks: boolean;
  delay: number;
  uid: string;
  /** The button was pressed, and the pointer has not been let go since. */
  draggingRef: RefObject<boolean>;
  onOver: (row: Row, event: PointerEvent) => void;
  onPick: (row: Row) => void;
};

function Line({ row, active, asks, delay, uid, draggingRef, onOver, onPick }: LineProps) {
  const more = row.kind === 'more';
  const text = asks ? row.sure! : row.label;

  return (
    <div
      data-key={row.key}
      data-active={active || undefined}
      data-danger={row.danger || undefined}
      data-sure={asks || undefined}
      className="pkm-dd-row"
      tabIndex={-1}
      role={row.kind === 'check' ? 'menuitemcheckbox' : row.kind === 'choice' ? 'menuitemradio' : 'menuitem'}
      aria-checked={row.kind === 'check' || row.kind === 'choice' ? !!row.on : undefined}
      aria-disabled={row.disabled || undefined}
      aria-haspopup={more ? 'menu' : undefined}
      aria-label={[text, row.value, row.note].filter(Boolean).join(', ')}
      onPointerMove={(event) => onOver(row, event)}
      onPointerUp={(event) => {
        if (draggingRef.current && event.pointerType === 'mouse' && !more) {
          draggingRef.current = false;
          onPick(row);
        }
      }}
      onClick={() => onPick(row)}
    >
      {row.icon && <Ink still shape={row.icon} size={18} weight={1.5} delay={delay} />}
      <span className="pkm-dd-text">
        <Fit text={text} />
        {row.note && <small>{row.note}</small>}
      </span>
      {row.value && <span className="pkm-dd-value">{row.value}</span>}
      {row.keys && <kbd>{row.keys}</kbd>}
      {row.kind === 'check' && (
        <span className="pkm-dd-tick">
          <Ink shape={row.on ? 'check' : null} size={18} weight={1.6} />
        </span>
      )}
      {row.kind === 'choice' && (
        <span className="pkm-dd-tick">
          {row.on && (
            <motion.span layoutId={uid + row.group} transition={snap}>
              <Ink shape="check" size={18} weight={1.6} />
            </motion.span>
          )}
        </span>
      )}
      {more && (
        <svg
          className="pkm-dd-more"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6.25 4L10.25 8L6.25 12" />
        </svg>
      )}
    </div>
  );
}

function Surface({
  id,
  label,
  items,
  icon,
  compact,
  face,
  byKeys,
  closing,
  triggerRef,
  draggingRef,
  handRef,
  act,
  close,
  onShut,
  onReopen,
}: SurfaceProps) {
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const uid = useId();
  const [trail, setTrail] = useState<{ id: string; from: number }[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [turn, setTurn] = useState(1);

  const [place, setPlace] = useState<{
    w0: number;
    h0: number;
    w: number;
    h: number;
    up: boolean;
    end: boolean;
    room: number;
  }>();

  const [spot, setSpot] = useState<{ y: number | null; from: number }>({ y: null, from: 0 });
  const armed = useRef(0);
  const typed = useRef({ text: '', at: 0 });

  /* Which rows are on show: go down the trail as far as it still exists. */
  let here = items;

  const walked: MenuAction[] = [];

  for (const item of trail) {
    const next = here.find((menuEntry) => menuEntry.id === item.id);
    if (!isMore(next)) break;
    walked.push(next);
    here = next.items!;
  }

  const parent = walked[walked.length - 1];
  const page = walked.map((menuAction) => menuAction.id).join('/') || 'top';

  const parts: Part[] = here.flatMap((menuEntry): Part[] => {
    if ('type' in menuEntry && menuEntry.type === 'line') return [{ line: menuEntry.id }];
    if ('type' in menuEntry && menuEntry.type === 'title')
      return [{ title: menuEntry.label, id: menuEntry.id }];
    if ('type' in menuEntry && menuEntry.type === 'check')
      return [
        {
          row: {
            key: menuEntry.id,
            kind: 'check',
            label: menuEntry.label,
            icon: menuEntry.icon,
            note: menuEntry.note,
            disabled: menuEntry.disabled,
            on: menuEntry.checked,
            pick: () => menuEntry.onChange(!menuEntry.checked),
          },
        },
      ];

    if ('type' in menuEntry && menuEntry.type === 'choice')
      return [
        { title: menuEntry.label, id: menuEntry.id },
        ...menuEntry.options.map((option): Part => ({
          row: {
            key: menuEntry.id + ':' + option.value,
            kind: 'choice',
            label: option.label,
            note: option.note,
            disabled: option.disabled,
            on: option.value === menuEntry.value,
            group: menuEntry.id,
            pick: () => menuEntry.onChange(option.value),
          },
        })),
      ];

    const menuAction = menuEntry as MenuAction;

    return [
      {
        row: {
          ...menuAction,
          key: menuAction.id,
          kind: menuAction.items ? 'more' : 'action',
          pick: () => (menuAction.items ? into(menuAction.id) : act(menuAction)),
        },
      },
    ];
  });

  const rows = parts.flatMap((part) => ('row' in part ? [part.row] : []));

  const back: Row | null = parent ? { key: '<', kind: 'action', label: parent.label, pick: () => {} } : null;

  const stops = (back ? [back, ...rows] : rows).filter((candidate) => !candidate.disabled);

  const node = (key: string) =>
    [...(list.current?.querySelectorAll<HTMLElement>('[data-page]:not([data-old]) [data-key]') ?? [])].find(
      (element) => element.dataset.key === key,
    );

  const live = useRef(false);

  const go = (key: string | null) => {
    if (closing || key === active) return;
    if (sure && sure !== key) setSure(null);
    setActive(key);
    const element = key === null ? null : node(key);
    (element ?? box.current)?.focus({ preventScroll: true });
    if (element && live.current) element.scrollIntoView({ block: 'nearest' });
  };

  const wish = useRef<'first' | 'last' | 'back' | null>(null);
  const came = useRef('');

  function into(key: string) {
    const element = node(key);
    if (!element) return;
    const top = element.offsetTop - (list.current?.scrollTop ?? 0);
    wish.current = active === key ? 'first' : null;
    setTurn(1);
    setTrail((previous) => [...previous.slice(0, walked.length), { id: key, from: top }]);
    setActive(null);
  }

  function out() {
    came.current = parent?.id ?? '';
    wish.current = 'back';
    setTurn(-1);
    setTrail((previous) => previous.slice(0, walked.length - 1));
    setActive(null);
  }

  const pick = (otherRow: Row) => {
    if (otherRow.disabled || closing) return;
    if (otherRow.sure && sure !== otherRow.key) {
      armed.current = ticks() + HOLD;
      setSure(otherRow.key);
      return;
    }

    if (otherRow.sure && ticks() < armed.current) return;
    if (otherRow === back) out();
    else otherRow.pick();
  };

  /* The surface starts as the button, exactly on top of it, and lives above everything else on the page. */
  const words = parts
    .map((part) => ('row' in part ? part.row.label + (part.row.note ?? '') + (part.row.value ?? '') : 'x'))
    .join('|');

  useLayoutEffect(() => {
    const element = box.current!;

    try {
      element.showPopover?.();
    } catch {
      /* already open */
    }
  }, []);

  useLayoutEffect(() => {
    if (closing) {
      const rect = triggerRef.current!.getBoundingClientRect();
      if (place) setPlace({ ...place, w: rect.width, h: rect.height });
      return;
    }

    const pageEl = list.current!.querySelector<HTMLElement>('[data-page]:not([data-old])')!;

    const measure = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      pageEl.style.width = 'max-content';
      const w = Math.min(vw - EDGE * 2, Math.max(rect.width, pageEl.offsetWidth));
      pageEl.style.width = w + 'px';
      const full = rect.height + pageEl.offsetHeight;

      setPlace((previous) => {
        const below = vh - rect.top - EDGE;
        const above = rect.bottom - EDGE;
        const up = previous ? previous.up : full > below && above > below;
        const rtl = getComputedStyle(triggerRef.current!).direction === 'rtl';

        const end = previous
          ? previous.end
          : rtl
            ? rect.right - w >= EDGE - 1 || vw - rect.left < rect.right
            : rect.left + w > vw - EDGE && rect.right - w >= EDGE - 1
              ? true
              : rect.left + w > vw - EDGE && rect.left > vw - rect.right;

        const room = up ? above : below;
        const h = Math.min(full, room);
        return { w0: rect.width, h0: rect.height, w, h, up, end, room };
      });
    };

    measure();
    let gone = false;

    document.fonts?.ready.then(() => {
      if (!gone) measure();
    });

    addEventListener('resize', measure);

    return () => {
      gone = true;
      removeEventListener('resize', measure);
    };
  }, [page, words, closing, face]); // eslint-disable-line react-hooks/exhaustive-deps

  /* It stays on its button when the page scrolls, and closes when the button is gone. */
  const pin = useCallback(() => {
    const element = box.current;
    const button = triggerRef.current;
    if (!element || !button || !place) return;
    const rect = button.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const style = element.style;

    if (place.end) {
      style.right = Math.max(EDGE, Math.min(vw - rect.right, vw - EDGE - place.w)) + 'px';
      style.left = 'auto';
    } else {
      style.left = Math.max(Math.min(rect.left, EDGE), Math.min(rect.left, vw - EDGE - place.w)) + 'px';
      style.right = 'auto';
    }

    if (place.up) {
      style.bottom = vh - rect.bottom + 'px';
      style.top = 'auto';
    } else {
      style.top = rect.top + 'px';
      style.bottom = 'auto';
    }

    return rect.bottom > 0 && rect.top < vh;
  }, [place, triggerRef]);

  useLayoutEffect(() => {
    pin();
  }, [pin]);

  useEffect(() => {
    const f = (event: Event) => {
      if (event.target instanceof Node && box.current?.contains(event.target)) return;
      if (pin() === false && !closing) close(false);
    };

    addEventListener('scroll', f, { capture: true, passive: true });
    return () => removeEventListener('scroll', f, { capture: true });
  }, [pin, close, closing]);

  useEffect(() => {
    if (closing) return;

    const away = (event: globalThis.PointerEvent) => {
      if (box.current?.contains(event.target as Node)) return;
      if (event.pointerType !== 'mouse') {
        const eat = (nativeEvent: Event) => {
          nativeEvent.preventDefault();
          nativeEvent.stopPropagation();
        };

        addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', eat, { capture: true }), 500);
      }

      close(false);
    }; // a finger that only wants to close must not press what is behind

    document.addEventListener('pointerdown', away, true);
    const off = () => close(false);
    addEventListener('blur', off);

    return () => {
      document.removeEventListener('pointerdown', away, true);
      removeEventListener('blur', off);
    };
  }, [closing, close]);

  /* Where the keyboard is after opening, going in, and coming back. */
  useEffect(() => {
    if (closing) return;
    const word = live.current ? wish.current : byKeys || null;
    wish.current = null;

    const at =
      word === 'back'
        ? stops.find((candidate) => candidate.key === came.current)
        : word === 'last'
          ? stops[stops.length - 1]
          : word === 'first'
            ? parent
              ? rows.find(
                  (candidate) =>
                    !candidate.disabled &&
                    (candidate.on || !rows.some((otherRow) => otherRow.on && !otherRow.disabled)),
                )
              : stops[0]
            : null;

    go(at?.key ?? null);
    if (!at) box.current?.focus({ preventScroll: true });
    live.current = true;
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (active === null) return;
    const element = node(active);

    if (element)
      setSpot({
        y: element.offsetTop + Math.min(element.offsetHeight, 44) / 2,
        from: place?.up ? list.current!.scrollHeight : 0,
      });
  }, [active, page, place?.w, place?.h, sure]); // eslint-disable-line react-hooks/exhaustive-deps

  const keys = (event: KeyboardEvent) => {
    handRef.current = false;
    if (closing) return;
    const i = stops.findIndex((candidate) => candidate.key === active);
    const now = stops[i];

    const to = (count: number) => {
      event.preventDefault();
      if (stops.length) go(stops[(count + stops.length) % stops.length].key);
    };

    const rtl = getComputedStyle(box.current!).direction === 'rtl';

    if (event.key === 'ArrowDown') to(i + 1);
    else if (event.key === 'ArrowUp') to(i < 0 ? stops.length - 1 : i - 1);
    else if (event.key === 'Home') to(0);
    else if (event.key === 'End') to(stops.length - 1);
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (now?.kind === 'more') {
        event.preventDefault();
        pick(now);
      }
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (parent) {
        event.preventDefault();
        out();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab') close();
    else if (event.key === 'Enter' || (event.key === ' ' && event.timeStamp - typed.current.at > 700)) {
      event.preventDefault();
      if (now && !event.repeat) pick(now);
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      const currentTyped = typed.current;
      const time = event.timeStamp;
      currentTyped.text = (time - currentTyped.at > 700 ? '' : currentTyped.text) + event.key.toLowerCase();
      currentTyped.at = time;
      const same = [...currentTyped.text].every((letter) => letter === currentTyped.text[0]);
      const find = same ? currentTyped.text[0] : currentTyped.text;
      const from = same && currentTyped.text.length >= 1 ? i + 1 : Math.max(0, i);

      const hit = [...rows.filter((candidate) => !candidate.disabled)]
        .map((otherRow) => stops.indexOf(otherRow))
        .sort(
          (a, b) => ((a - from + stops.length) % stops.length) - ((b - from + stops.length) % stops.length),
        )
        .find((index) => stops[index].label.toLowerCase().startsWith(find));

      if (hit !== undefined) go(stops[hit].key);
    }
  };

  const over = (otherRow: Row, event: PointerEvent) => {
    if (event.pointerType === 'touch' || closing || otherRow.disabled) return;
    go(otherRow.key);
  };

  const size = place ?? { w: 0, h: 0, w0: 0, h0: 0 };
  const how = calm ? { duration: 0 } : closing ? spring(520, 44, 0.9) : spring(420, 32, 0.9);

  /* The icons of the first page are drawn as it opens. Later ones are there at once. */
  const [first, setFirst] = useState(true);

  useChange(page, () => setFirst(false));

  /* It grows out of the button, and goes back into it. */
  const grown = useRef(false);

  const shut = useRef(onShut);

  useInsertionEffect(() => {
    shut.current = onShut;
  });

  useLayoutEffect(() => {
    if (!place) return;
    const element = box.current!;

    if (!grown.current) {
      grown.current = true;

      Object.assign(element.style, {
        width: place.w0 + 'px',
        height: place.h0 + 'px',
        borderRadius: corner(place.h0 / 2) + 'px',
      });
    }

    let off = false;

    const move = animate(
      element,
      { width: place.w, height: place.h, borderRadius: corner(closing ? place.h0 / 2 : 24) },
      how,
    );

    move.then(() => {
      if (closing && !off) shut.current();
    });

    return () => {
      off = true;
    };
  }, [place?.w, place?.h, closing]); // eslint-disable-line react-hooks/exhaustive-deps

  const row = (otherRow: Row, i: number) => (
    <Line
      key={otherRow.key}
      row={otherRow}
      active={active === otherRow.key}
      asks={sure === otherRow.key}
      delay={first && !calm ? 0.05 + i * 0.022 : 0}
      uid={uid}
      draggingRef={draggingRef}
      onOver={over}
      onPick={pick}
    />
  );

  /* Choices and their title belong together for a screen reader. */
  const body: ReactNode[] = [];

  let n = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];

    if ('line' in part) body.push(<div key={part.line} role="separator" className="pkm-dd-line" />);
    else if ('title' in part) {
      const kids: ReactNode[] = [];

      while (i + 1 < parts.length) {
        const nextPart = parts[i + 1];
        if (!('row' in nextPart) || nextPart.row.group !== part.id) break;
        kids.push(row(nextPart.row, n++));
        i++;
      }

      body.push(
        <div
          key={part.id}
          role={kids.length ? 'group' : undefined}
          aria-label={kids.length ? part.title : undefined}
        >
          <p className="pkm-dd-title" aria-hidden={kids.length ? true : undefined}>
            {part.title}
          </p>
          {kids}
        </div>,
      );
    } else body.push(row(part.row, n++));
  }

  return (
    <div
      ref={box}
      popover="manual"
      className="pkm-dd-surface"
      data-open={!closing || undefined}
      data-up={place?.up || undefined}
      data-end={place?.end || undefined}
      data-compact={compact || undefined}
      tabIndex={-1}
      id={id}
      role="menu"
      aria-label={parent?.label ?? label}
      aria-hidden={closing || undefined}
      onPointerDown={() => {
        handRef.current = true;
      }}
      onPointerUp={() => {
        handRef.current = true;
      }}
      onKeyDown={keys}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        className="pkm-dd-head"
        aria-hidden="true"
        style={{ height: size.h0 || undefined }}
        onClick={() => (closing ? onReopen() : close())}
        onPointerEnter={() => go(null)}
      >
        <span className="pkm-dd-face" data-compact={compact || undefined}>
          <Head {...{ label, icon, compact, face }} open={!closing} />
        </span>
        {compact && (
          <motion.span
            className="pkm-dd-name"
            initial={{ opacity: 0 }}
            animate={{ opacity: closing ? 0 : 1 }}
            transition={{ duration: closing ? 0.08 : 0.25 }}
          >
            {label}
          </motion.span>
        )}
      </div>
      <div
        ref={list}
        className="pkm-dd-list"
        style={{ maxHeight: place ? place.room - place.h0 : undefined }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') go(null);
        }}
      >
        <LayoutGroup id={uid}>
          <AnimatePresence initial={false} custom={turn} mode="popLayout">
            <Page key={page} turn={turn}>
              {back && (
                <motion.div
                  className="pkm-dd-row pkm-dd-back"
                  data-key="<"
                  data-active={active === '<' || undefined}
                  tabIndex={-1}
                  role="menuitem"
                  aria-label={`Back from ${parent.label}`}
                  initial={turn > 0 ? { y: trail[walked.length - 1].from - 6 } : false}
                  animate={{ y: 0 }}
                  transition={glide}
                  onPointerMove={(event) => over(back, event)}
                  onClick={() => pick(back)}
                >
                  <Ink shape="left" size={18} weight={1.5} />
                  <span className="pkm-dd-text">{parent.label}</span>
                </motion.div>
              )}
              {body}
            </Page>
          </AnimatePresence>
        </LayoutGroup>
        <Follower to={closing || active === null ? null : spot.y} from={spot.from} />
      </div>
    </div>
  );
}

const slide = {
  from: (way: number) => ({ x: way * 26, opacity: 0 }),
  here: { x: 0, opacity: 1 },
  away: (way: number) => ({ x: way * -26, opacity: 0 }),
};

function Page({
  turn,
  children,
  ref,
}: {
  turn: number;
  children: ReactNode;
  ref?: React.Ref<HTMLDivElement>;
}) {
  const old = !useIsPresent();

  return (
    <motion.div
      ref={ref}
      data-page=""
      data-old={old || undefined}
      inert={old}
      className="pkm-dd-page"
      custom={turn}
      variants={slide}
      initial="from"
      animate="here"
      exit="away"
      transition={{ ...glide, opacity: { duration: 0.16 } }}
    >
      {children}
    </motion.div>
  );
}
