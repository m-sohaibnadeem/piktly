import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { clamp, cx, useCalm, useSize } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import './logo-row.css';

export type Logo = {
  name: string;
  /** The logo: a picture, or a drawing in `currentColor`. Its name is read out, so it needs no words of its own. */
  mark: ReactNode;
  href?: string;
  /** One sentence. It is under the line while somebody points at the logo. */
  text?: string;
};

export type LogoRowProps = {
  items: Logo[];
  /** The sentence under the line while nobody points at a logo. */
  title: string;
  /** How many stand there at most. */
  show?: number;
  /** How long the point stays with each of them, in milliseconds. */
  every?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = { stop: 'Stop changing the logos', go: 'Go on changing the logos' };

/** The least room for one of them, in pixels. */
const ROOM = 168;

/** How long the point rolls, and how long a logo takes to go into it. */
const ROLL = 620;
const FOLD = 260;

/**
 * Logos on one line. A point rolls along it from one to the next. Where it stops, the logo goes into it,
 * and the next one comes out, so there is always room for one more customer.
 */
export function LogoRow({ items, title, show = 5, every = 1900, words, className }: LogoRowProps) {
  const labels = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const { w } = useSize(root);
  const calm = useCalm();
  const count = Math.max(1, Math.min(items.length, show, w ? Math.max(2, Math.floor(w / ROOM)) : show));

  /* Who stands at which place, where the point is, and which place is empty for a moment. */
  const [stand, setStand] = useState(() => items.map((_, i) => i));
  const [at, setAt] = useState(0);
  const [empty, setEmpty] = useState(-1);
  const [held, setHeld] = useState(false);
  const [over, setOver] = useState(-1);
  const [seen, setSeen] = useState(false);
  const more = items.length > count;
  const moves = more && !held && over < 0 && seen && !calm;

  /* `stand` holds all of them. The first ones have a place, and the others wait behind them. */
  const valid = stand.length === items.length;
  const order = valid ? stand : items.map((_, i) => i);
  const now = clamp(at, 0, count - 1);

  useEffect(() => {
    const viewObserver = new IntersectionObserver((list) => setSeen(list[list.length - 1].isIntersecting), {
      threshold: 0.4,
    });

    viewObserver.observe(root.current!);
    return () => viewObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!moves) return;
    const timers: number[] = [];
    const later = (ms: number, then: () => void) => timers.push(window.setTimeout(then, ms));

    const round = (from: number) => {
      const to = (from + 1) % count;
      setAt(to);
      later(ROLL, () => setEmpty(to));

      later(ROLL + FOLD, () => {
        setStand((before) => {
          const next = before.length === items.length ? [...before] : items.map((_, i) => i);
          const [first] = next.splice(count, 1);
          const [last] = next.splice(to, 1, first);
          next.push(last);
          return next;
        });

        setEmpty(-1);
      });

      later(ROLL + FOLD + every, () => round(to));
    };

    later(every * 0.6, () => round(now));

    return () => {
      for (const timer of timers) clearTimeout(timer);
      setEmpty(-1);
    };
  }, [moves, count, every, items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Somebody came to one that waits, with the keyboard: it gets the place where the point is. */
  const call = (item: number) => {
    const place = order.indexOf(item);

    if (place >= count) {
      const next = [...order];
      [next[now], next[place]] = [next[place], next[now]];
      setStand(next);
    } else setAt(place);

    setOver(item);
  };

  const said = items[over]?.text;

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-logos', className)}
      data-all={calm || undefined}
      style={{ '--n': count, '--at': now } as CSSProperties}
      onPointerLeave={() => setOver(-1)}
    >
      <ul>
        {items.map((item, i) => {
          const place = order.indexOf(i);
          const here = place < count;
          const inner = (
            <>
              <span aria-hidden="true">{item.mark}</span>
              <span className="pkm-sr">{item.name}</span>
            </>
          );

          return (
            <li
              key={item.name}
              data-here={(here && place !== empty) || undefined}
              data-over={i === over || undefined}
              style={{ '--i': here ? place : now } as CSSProperties}
              onPointerEnter={(event) => {
                if (here && event.pointerType === 'mouse') call(i);
              }}
              onPointerDown={() => here && call(i)}
            >
              {item.href ? (
                <a href={safeLink(item.href)} onFocus={() => call(i)} onBlur={() => setOver(-1)}>
                  {inner}
                </a>
              ) : (
                <div>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="pkm-logos-line">
        {more && !calm && (
          <button
            type="button"
            aria-label={held ? labels.go : labels.stop}
            data-held={held || undefined}
            onClick={() => setHeld(!held)}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d={held ? 'M4 2.5V9.5L9.5 6L4 2.5' : 'M3.75 2.5V9.5V9.5L3.75 2.5'} />
              <path d={held ? 'M4 2.5L9.5 6L4 9.5' : 'M8.25 2.5L8.25 6L8.25 9.5'} />
            </svg>
          </button>
        )}
      </div>
      <p data-said={said ? '' : undefined}>
        <span>{title}</span>
        <span aria-hidden={!said}>{said ?? items.find((item) => item.text)?.text}</span>
      </p>
    </div>
  );
}
