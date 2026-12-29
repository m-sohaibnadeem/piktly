import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Written } from '../../foundation/written';
import { createDrop, type Drop, type Side } from './drop';
import './tooltip.css';

export type TooltipProps = {
  /** What it is, in a few words. */
  text: string;
  /** A sentence more, when it needs one. */
  more?: string;
  /** The keys that do the same: "⌘ C" or ['⌘', 'C']. */
  keys?: string | string[];
  /** Where it goes if there is room. */
  side?: Side;
  /** How long to wait before the first one, in milliseconds. The next ones come at once. */
  delay?: number;
  disabled?: boolean;
  /** One thing: a button, a link, a word. */
  children: ReactElement;
};

type Tip = { id: string; el: Element; text: string; more?: string; keys: string[]; side: Side };

/* All tooltips of a page are one and the same drop, and it goes from one thing to the next. */
let now: Tip | null = null;

let hosts: string[] = [];
let closed = 0;
let waiting = 0;
let leaving = 0;
const ears = new Set<() => void>();

const listen = (callback: () => void) => {
  ears.add(callback);

  return () => {
    ears.delete(callback);
  };
};

const tell = () => ears.forEach((ear) => ear());

const set = (tip: Tip | null) => {
  clearTimeout(waiting);
  clearTimeout(leaving);
  if (now && !tip) closed = Date.now();
  now = tip;
  tell();
};

const later = (tip: Tip, ms: number) => {
  clearTimeout(waiting);
  clearTimeout(leaving);

  if (now || Date.now() - closed < 350 || !ms) set(tip);
  else waiting = window.setTimeout(() => set(tip), ms);
};

const leave = (id: string, ms: number) => {
  clearTimeout(waiting);
  if (now?.id !== id) return;
  clearTimeout(leaving);

  leaving = window.setTimeout(() => {
    if (now?.id === id) set(null);
  }, ms);
};

const EDGE = 8;
const GAP = 3;
const STEM = 8;
const ACROSS: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** As wide as the longest line really is. A box with a line break in it is wider than its words. */
function tight(element: HTMLElement) {
  const range = document.createRange();
  const all = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const left = element.getBoundingClientRect().left;
  let right = 0;

  while (all.nextNode()) {
    range.selectNodeContents(all.currentNode);
    for (const rect of range.getClientRects()) right = Math.max(right, rect.right - left);
  }

  return Math.min(element.offsetWidth, Math.ceil(right) + 12);
}

function Drops() {
  const tip = useSyncExternalStore(
    listen,
    () => now,
    () => null,
  );

  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const size = useRef<HTMLDivElement>(null);
  const drop = useRef<Drop>(null);
  const [last, setLast] = useState(tip);
  if (tip && tip !== last) setLast(tip);
  const shown = tip ?? last;

  useIsoLayoutEffect(() => {
    drop.current = createDrop(path.current!, words.current!, () => {
      const element = box.current;
      if (element?.matches?.(':popover-open')) element.hidePopover();
    });

    return () => drop.current!.stop();
  }, []);

  useIsoLayoutEffect(() => {
    const element = box.current!;
    const currentDrop = drop.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!tip) {
      currentDrop.hide(calm);
      return;
    }

    element.style.colorScheme = getComputedStyle(tip.el).colorScheme;
    if (element.showPopover && !element.matches(':popover-open')) element.showPopover();

    const place = (follow = false) => {
      const rect = tip.el.getBoundingClientRect();

      if (!tip.el.isConnected || (!rect.width && !rect.height) || rect.bottom < 0 || rect.top > innerHeight) {
        set(null);
        return;
      }

      const w = tip.more ? tight(size.current!) : size.current!.offsetWidth;
      const h = size.current!.offsetHeight;
      const vw = document.documentElement.clientWidth;
      const vh = innerHeight;
      const out = GAP + STEM;

      const room: Record<Side, number> = {
        top: rect.top - out - h,
        bottom: vh - rect.bottom - out - h,
        left: rect.left - out - w,
        right: vw - rect.right - out - w,
      };

      const side =
        room[tip.side] >= EDGE
          ? tip.side
          : room[ACROSS[tip.side]] >= EDGE
            ? ACROSS[tip.side]
            : ((['top', 'bottom', 'right', 'left'] as const).find((text) => room[text] >= EDGE) ?? tip.side);

      const mx = rect.left + rect.width / 2;
      const my = rect.top + rect.height / 2;
      const lying = side === 'top' || side === 'bottom';

      const keep = (value: number, half: number, end: number) =>
        Math.max(EDGE + half, Math.min(end - EDGE - half, value));

      const sign = side === 'top' || side === 'left' ? -1 : 1;
      const edge = lying ? (sign < 0 ? rect.top : rect.bottom) : sign < 0 ? rect.left : rect.right;
      const tail = edge + sign * GAP;
      const mid = tail + sign * (STEM + (lying ? h : w) / 2);

      currentDrop.show(
        lying
          ? { tx: keep(mx, 14, vw), ty: tail, x: keep(mx, w / 2, vw), y: mid, w, h, side }
          : { tx: tail, ty: keep(my, 14, vh), x: mid, y: keep(my, h / 2, vh), w, h, side },
        calm,
        follow,
      );
    };

    place();
    const follow = () => place(true);

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') set(null);
    };

    addEventListener('scroll', follow, true);
    addEventListener('resize', follow);
    addEventListener('keydown', key, true);

    return () => {
      removeEventListener('scroll', follow, true);
      removeEventListener('resize', follow);
      removeEventListener('keydown', key, true);
    };
  }, [tip]);

  const inside: ReactNode = shown && (
    <span className="pkm-tip-in">
      <span className="pkm-tip-first">
        <span>{shown.text}</span>
        {shown.keys.map((key, i) => (
          <kbd key={i}>{key}</kbd>
        ))}
      </span>
      {shown.more && <span className="pkm-tip-more">{shown.more}</span>}
    </span>
  );

  return (
    <div
      ref={box}
      className="pkm-tip"
      popover="manual"
      aria-hidden="true"
      onPointerEnter={() => clearTimeout(leaving)}
      onPointerLeave={(event) => {
        if (now && event.pointerType === 'mouse') leave(now.id, 90);
      }}
    >
      <div ref={size} className="pkm-tip-size">
        {inside}
      </div>
      <svg>
        <path ref={path} />
      </svg>
      <div ref={words} className="pkm-tip-words">
        <Written text={shown ? [shown.text, shown.more, ...shown.keys].join('\n') : ''}>{inside}</Written>
      </div>
    </div>
  );
}

/** Words about a thing. They come out of it on a stem, and go on to the next thing without letting go. */
export function Tooltip({ text, more, keys, side = 'top', delay = 450, disabled, children }: TooltipProps) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState(false);
  const list = typeof keys === 'string' ? keys.split(' ').filter(Boolean) : (keys ?? []);
  const tip = (): Tip => ({ id, el: root.current!.firstElementChild!, text, more, keys: list, side });
  const pressing = useRef(0);
  const long = useRef(false);
  const over = useRef(false);
  const pressed = useRef(0);

  useEffect(() => {
    hosts.push(id);
    const look = () => setHost(hosts[0] === id);
    look();
    const stop = listen(look);

    return () => {
      stop();
      hosts = hosts.filter((value) => value !== id);

      if (now?.id === id) set(null);
      else tell();
    };
  }, [id]);

  const letters = list.join(' ');
  const [silent, setSilent] = useState(false);

  /* A button with only an icon gets its name from here. */
  useEffect(() => {
    const element = root.current?.firstElementChild;
    if (!element) return;
    setSilent(!element.textContent);
    const name = element.getAttribute('aria-label');

    if (
      !name &&
      !element.hasAttribute('aria-labelledby') &&
      !element.textContent?.trim() &&
      !element.querySelector('img[alt]:not([alt=""]), title')
    ) {
      element.setAttribute('aria-label', text);
      if (more || letters) element.setAttribute('aria-describedby', `${id}t`);

      return () => {
        element.removeAttribute('aria-label');

        if (element.getAttribute('aria-describedby') === `${id}t`)
          element.removeAttribute('aria-describedby');
      };
    }

    if (name === text && !more && !letters) return;
    if (element.hasAttribute('aria-describedby')) return;
    element.setAttribute('aria-describedby', `${id}t`);

    return () => {
      if (element.getAttribute('aria-describedby') === `${id}t`) element.removeAttribute('aria-describedby');
    };
  }, [id, text, more, letters]);

  /* When the words change while it is there, or because it was pressed, the new ones are written over the
     old. */
  const said = useRef(text);

  useEffect(() => {
    const changed = said.current !== text;
    said.current = text;

    if (disabled) {
      if (now?.id === id) set(null);
      return;
    }

    if (
      now?.id === id
        ? now.text !== text || now.more !== more || now.keys.join() !== list.join() || now.side !== side
        : changed && over.current && Date.now() - pressed.current < 3000
    ) {
      clearTimeout(pressing.current);
      set(tip());
    }
  });

  useEffect(() => () => clearTimeout(pressing.current), []);

  const same = [more, ...list].filter(Boolean).join(', ');

  return (
    <span
      ref={root}
      className="pkm-tip-at"
      onPointerOver={(event) => {
        if (event.pointerType !== 'mouse' || disabled) return;
        if (!root.current!.firstElementChild?.contains(event.target as Node)) return;
        clearTimeout(leaving);
        if (over.current) return;
        over.current = true;
        if (now?.id !== id) later(tip(), delay);
      }}
      onPointerOut={(event) => {
        if (event.pointerType !== 'mouse' || root.current?.contains(event.relatedTarget as Node | null))
          return;

        over.current = false;
        leave(id, 90);
      }}
      onPointerDown={(event) => {
        pressed.current = Date.now();
        clearTimeout(waiting);
        long.current = false;
        if (event.pointerType === 'mouse' || disabled) return;

        pressing.current = window.setTimeout(() => {
          long.current = true;
          over.current = true;
          set(tip());
        }, 420);
      }}
      onPointerUp={(event) => {
        if (event.pointerType === 'mouse') return;
        clearTimeout(pressing.current);
        over.current = false;
        if (now?.id === id) leave(id, 1600);
      }}
      onPointerCancel={() => {
        clearTimeout(pressing.current);
        over.current = false;
        leave(id, 0);
      }}
      onContextMenu={(event) => {
        if (long.current) event.preventDefault();
      }}
      onClickCapture={(event) => {
        if (long.current) {
          long.current = false;
          event.preventDefault();
          event.stopPropagation();
          return;
        }

        pressed.current = Date.now();
        clearTimeout(waiting);

        if (now?.id === id) {
          clearTimeout(pressing.current);
          const was = now;

          pressing.current = window.setTimeout(() => {
            if (now === was) set(null);
          }, 140);
        }
      }}
      onFocus={(event) => {
        if (!disabled && event.target.matches(':focus-visible') && root.current?.contains(event.target))
          later(tip(), 0);
      }}
      onBlur={() => leave(id, 0)}
    >
      {children}
      <span id={`${id}t`} hidden>
        {silent ? same : [text, same].filter(Boolean).join(', ')}
      </span>
      {host && createPortal(<Drops />, document.body)}
    </span>
  );
}
