import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { animate, motionValue, motion, useReducedMotion, type MotionValue } from 'motion/react';
import { clamp, cx, isPromise, say } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Cord, type CordHandle } from '../../foundation/cord';
import { Figures } from '../../foundation/numeral';
import { glide } from '../../foundation/springs';
import './reorder-list.css';

const WORDS = {
  how: 'Press space to pick it up, the arrows to move it, and space again to put it down.',
  lifted: '{item} is picked up. Place {at} of {of}.',
  moved: '{item}. Place {at} of {of}.',
  dropped: '{item} is now at place {at} of {of}.',
  back: '{item} is back at place {at}.',
  grip: 'Move {item}',
};

export type ReorderItem = {
  id: string;
  label: string;
  note?: string;
  icon?: ReactNode;
  /** Stands at the end of the row, before the grip. */
  end?: ReactNode;
};

export type ReorderListProps<T extends ReorderItem> = {
  items: T[];
  /**
   * Called when a row is put down in another place. Return a promise to save it: when it fails, the rows go
   * back.
   */
  onReorder: (items: T[]) => unknown;
  label: string;
  /** Writes the place in front of every row. */
  numbered?: boolean;
  disabled?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Where every row is. A row that nobody has asked for yet starts at its own place. */
const createPlaces = () => {
  const places = new Map<string, MotionValue<number>>();

  return (key: string, start: number) => {
    const known = places.get(key);
    if (known) return known;
    const fresh = motionValue(start);
    places.set(key, fresh);
    return fresh;
  };
};

/**
 * The lines between the rows are strings. The row that you carry plucks every one that it passes, and the
 * others make room.
 */
export function ReorderList<T extends ReorderItem>({
  items,
  onReorder,
  label,
  numbered,
  disabled,
  words,
  className,
}: ReorderListProps<T>) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const ROW = items.some((value) => value.note) ? 68 : 56;
  const count = items.length;
  const box = useRef<HTMLUListElement>(null);
  const cords = useRef<(CordHandle | null)[]>([]);
  const [wait, setWait] = useState<string[] | null>(null);

  /** The one in the hand, and where it would go. */
  const [hand, setHand] = useState<{
    id: string;
    at: number;
    key?: boolean;
  } | null>(null);

  const [told, tell] = useState('');
  const truth = items.map((value) => value.id);
  const base = wait && wait.length === count && wait.every((value) => truth.includes(value)) ? wait : truth;
  const order = hand ? [...base.filter((value) => value !== hand.id)] : base;
  if (hand) order.splice(hand.at, 0, hand.id);
  const [places] = useState(createPlaces);
  const yOf = (key: string, i: number) => places(key, i * ROW);

  const drag = useRef<{
    id: number;
    key: string;
    grab: number;
    y: number;
    px: number;
    raf: number;
    last: number;
    speed: number;
    from: number;
  } | null>(null);

  const now = useRef({ hand, base, order });

  useIsoLayoutEffect(() => {
    now.current = { hand, base, order };
  });

  const pluck = (y0: number, y1: number, time: number, hard = 1) => {
    if (y0 === y1) return;

    for (const edge of [0, ROW]) {
      const a = Math.min(y0, y1) + edge;
      const b = Math.max(y0, y1) + edge;

      for (let i = Math.max(1, Math.ceil(a / ROW)); i <= Math.min(count - 1, Math.floor(b / ROW)); i++)
        if (i * ROW > a) cords.current[i]?.pluck(time, clamp((y1 - y0) * 34, -420, 420) * hard);
    }
  };

  const placed = order.join('\n');
  const first = useRef(true);

  useIsoLayoutEffect(() => {
    order.forEach((key, i) => {
      if (drag.current?.key === key) return;
      const y = yOf(key, i);

      if (first.current || calm) y.jump(i * ROW);
      else if (y.get() !== i * ROW) animate(y, i * ROW, glide);
    });

    first.current = false;
  }, [placed, ROW, calm, hand === null]);

  const put = (back = false) => {
    const { hand: entry, base: was, order: next } = now.current;
    if (!entry) return;
    const item = items.find((value) => value.id === entry.id);
    const at = was.indexOf(entry.id);
    setHand(null);
    const name = item?.label ?? '';

    if (back || entry.at === at) {
      tell(say(labels.back, { item: name, at: at + 1 }));
      return;
    }

    tell(say(labels.dropped, { item: name, at: entry.at + 1, of: count }));
    const result = onReorder(next.map((key) => items.find((value) => value.id === key)!));

    if (isPromise(result)) {
      setWait(next);
      const end = () => setWait((previous) => (previous === next ? null : previous));
      result.then(end, end);
    }
  };

  const stop = (back = false) => {
    const currentDrag = drag.current;
    if (!currentDrag) return;
    cancelAnimationFrame(currentDrag.raf);
    drag.current = null;
    put(back);
  };

  const carry = () => {
    const currentDrag = drag.current;
    const list = box.current;
    if (!currentDrag || !list) return;
    const rect = list.getBoundingClientRect();
    const raw = currentDrag.y - currentDrag.grab - rect.top;
    const max = (count - 1) * ROW;
    const y = raw < 0 ? -12 * Math.tanh(-raw / 60) : raw > max ? max + 12 * Math.tanh((raw - max) / 60) : raw;
    const ref = yOf(currentDrag.key, 0);
    pluck(ref.get(), y, clamp((currentDrag.px - rect.left) / rect.width, 0.1, 0.9));
    ref.set(y);
    const at = clamp(Math.round(y / ROW), 0, count - 1);
    if (now.current.hand && at !== now.current.hand.at) setHand({ id: currentDrag.key, at });
  };

  /* Near the edge of what scrolls, it scrolls. */
  const roll = (ms: number) => {
    const currentDrag = drag.current;
    if (!currentDrag) return;
    const frames = currentDrag.last ? Math.min(3, (ms - currentDrag.last) * 0.06) : 1;
    currentDrag.last = ms;
    let element: HTMLElement | null = box.current;

    while (
      element &&
      element !== document.body &&
      !(
        element.scrollHeight > element.clientHeight + 1 &&
        /auto|scroll/.test(getComputedStyle(element).overflowY)
      )
    )
      element = element.parentElement;

    const page = !element || element === document.body;
    const r = page ? { top: 0, bottom: innerHeight } : element!.getBoundingClientRect();

    const speed =
      currentDrag.y < r.top + 56
        ? -(r.top + 56 - currentDrag.y) / 6
        : currentDrag.y > r.bottom - 56
          ? (currentDrag.y - r.bottom + 56) / 6
          : 0;

    const list = box.current!.getBoundingClientRect();

    if ((speed < 0 && list.top < r.top + 8) || (speed > 0 && list.bottom > r.bottom - 8)) {
      (page ? window : element!).scrollBy(0, clamp(speed, -14, 14) * frames);
      carry();
    }

    currentDrag.raf = requestAnimationFrame(roll);
  };

  const down = (event: PointerEvent, key: string, at: number) => {
    if (
      disabled ||
      event.button ||
      drag.current ||
      count < 2 ||
      (event.pointerType !== 'mouse' && !(event.target as Element).closest('.pkm-lift-grip')) ||
      (event.target as Element).closest('a, button:not(.pkm-lift-grip), input, select, textarea')
    )
      return;

    const row = event.currentTarget as HTMLElement;
    const y0 = yOf(key, at);
    y0.stop();

    drag.current = {
      id: event.pointerId,
      key,
      grab: event.clientY - box.current!.getBoundingClientRect().top - y0.get(),
      y: event.clientY,
      px: event.clientX,
      raf: 0,
      last: 0,
      speed: 0,
      from: at,
    };

    row.setPointerCapture(event.pointerId);
    setHand({ id: key, at });
    drag.current.raf = requestAnimationFrame(roll);
  };

  useEffect(() => {
    const esc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && drag.current) {
        event.preventDefault();
        stop(true);
      }
    };

    addEventListener('keydown', esc, true);

    return () => {
      removeEventListener('keydown', esc, true);
      if (drag.current) cancelAnimationFrame(drag.current.raf);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const keys = (event: KeyboardEvent, item: T, at: number) => {
    const mine = hand?.key && hand.id === item.id;

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      if (mine) put();
      else if (!hand) {
        setHand({ id: item.id, at, key: true });
        tell(say(labels.lifted, { item: item.label, at: at + 1, of: count }));
      }

      return;
    }

    if (!mine) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      put(true);
      return;
    }

    const to =
      event.key === 'ArrowUp'
        ? at - 1
        : event.key === 'ArrowDown'
          ? at + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? count - 1
              : null;

    if (to === null) return;
    event.preventDefault();
    const go = clamp(to, 0, count - 1);

    if (go === at) {
      cords.current[at || 1]?.pluck(0.5, 200);
      return;
    }

    pluck(at * ROW, go * ROW, 0.5, go > at ? 0.5 : 0.5);
    setHand({ id: item.id, at: go, key: true });
    tell(say(labels.moved, { item: item.label, at: go + 1, of: count }));
  };

  return (
    <div className={cx('pkm-base pkm-lift', className)} data-busy={wait ? true : undefined}>
      <ul ref={box} className="pkm-lift-list" aria-label={label} style={{ height: count * ROW }}>
        {Array.from({ length: Math.max(0, count - 1) }, (_, i) => (
          <li key={i} role="presentation" className="pkm-lift-line" style={{ top: (i + 1) * ROW }}>
            <Cord
              ref={(cord) => {
                cords.current[i + 1] = cord;
              }}
            />
          </li>
        ))}
        {items.map((item) => {
          const at = order.indexOf(item.id);
          const up = hand?.id === item.id;

          return (
            <motion.li
              key={item.id}
              className="pkm-lift-item"
              data-up={up || undefined}
              style={{ y: yOf(item.id, at), height: ROW }}
              aria-posinset={at + 1}
              aria-setsize={count}
              onPointerDown={(event) => down(event, item.id, at)}
              onPointerMove={(event) => {
                const currentDrag = drag.current;

                if (currentDrag?.id === event.pointerId) {
                  currentDrag.y = event.clientY;
                  currentDrag.px = event.clientX;
                  carry();
                }
              }}
              onPointerUp={(event) => {
                if (drag.current?.id === event.pointerId) stop();
              }}
              onPointerCancel={(event) => {
                if (drag.current?.id === event.pointerId) stop(true);
              }}
            >
              <span className="pkm-lift-face">
                {numbered && (
                  <span className="pkm-lift-no">
                    <Figures value={at + 1} size={18} weight={1.4} live />
                  </span>
                )}
                {item.icon && <span className="pkm-lift-icon">{item.icon}</span>}
                <span className="pkm-lift-text">
                  <span>{item.label}</span>
                  {item.note && <small>{item.note}</small>}
                </span>
                {item.end}
                <button
                  type="button"
                  className="pkm-tap pkm-lift-grip"
                  disabled={disabled}
                  aria-label={say(labels.grip, { item: item.label })}
                  aria-describedby={id + 'h'}
                  aria-pressed={up && !!hand?.key}
                  onKeyDown={(event) => keys(event, item, at)}
                  onBlur={() => {
                    if (up && hand?.key) put();
                  }}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M6 9.25H18" />
                    <path d="M6 14.75H18" />
                  </svg>
                </button>
              </span>
            </motion.li>
          );
        })}
      </ul>
      <span id={id + 'h'} hidden>
        {labels.how}
      </span>
      <span className="pkm-sr" role="status">
        {told}
      </span>
    </div>
  );
}
