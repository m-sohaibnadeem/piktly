import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { clamp, cx, say, useChange, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { feel } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { foldOf, polygon, reach, type Dot } from './leaf';
import './book.css';

export type BookProps = {
  /** The first is the front cover. With an even number, the last is the back cover. */
  pages: ReactNode[];
  /** Which page is open, from 0. Where there is room for two, the one beside it is open too. */
  at?: number;
  defaultAt?: number;
  onAt?: (at: number) => void;
  /** How tall a page is for its width: 1.4. */
  tall?: number;
  /** Buttons under it: true. */
  controls?: boolean;
  /** What the book is called, for people who hear the page. */
  label: string;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = {
  next: 'Next page',
  back: 'Page before',
  /** `{page}` is one number, or two with a line between them. */
  where: '{page} of {all}',
  front: 'Front cover',
  end: 'Back cover',
};

/** Under this width there is one page at a time. */
const NARROW = 560;

/** A leaf in the air: from which opening to which. */
type Turn = { from: number; to: number };

/**
 * A book. Take a page anywhere at its edge and turn it: it bends where you hold it, and you see what is on its back. Let go,
 * and it falls to the nearer side.
 */
export function Book({
  pages,
  at,
  defaultAt = 0,
  onAt,
  tall = 1.4,
  controls = true,
  label,
  labels,
  className,
}: BookProps) {
  const text = { ...LABELS, ...labels };
  const stage = useRef<HTMLDivElement>(null);
  const { w, rtl } = useSize(stage);
  const single = w > 0 && w < NARROW;
  const count = pages.length;
  const [page, setPage] = useValue(at, clamp(defaultAt, 0, count - 1), onAt);
  /** Two pages make one opening. The covers are alone. */
  const openings = single ? count : Math.floor(count / 2) + 1;
  const toOpening = useCallback(
    (n: number) => (single ? clamp(n, 0, count - 1) : Math.ceil(clamp(n, 0, count - 1) / 2)),
    [count, single],
  );
  const left = (o: number) => (single ? -1 : o * 2 - 1);
  const right = (o: number) => (single ? o : o * 2);

  const goal = toOpening(page);
  const [open, setOpen] = useState(goal);
  const [turn, setTurn] = useState<Turn | null>(null);
  useChange(single, () => {
    setOpen(goal);
    setTurn(null);
  });

  const hand = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    to: { x: 0, y: 0 } as Dot,
    corner: 1 as 0 | 1,
    held: false,
    /** Turning by itself: how far, from 0 to 1. */
    way: null as null | { t: number; back: boolean },
    raf: 0,
    peek: false,
    id: -1,
    from: { x: 0, y: 0, t: 0 },
  });

  const W = single ? w : w / 2;
  const H = W * tall;
  const now = useRef({ W, H, rtl, single, open, turn, openings, count });

  useIsoLayoutEffect(() => {
    now.current = { W, H, rtl, single, open, turn, openings, count };
  });

  /* Puts every piece where the hand says. */
  const paint = useCallback(() => {
    const element = stage.current;
    const { W: wide, H: high, turn: on, rtl: flip, single: one, open: here, openings: all } = now.current;
    if (!element || !wide) return;
    const s = hand.current;
    const corner = { x: wide, y: s.corner * high };
    const fold = foldOf(reach(s, corner, wide, high), corner, wide, high);
    const mirror = (list: Dot[]) => (flip ? list.map(({ x, y }) => ({ x: wide - x, y })) : list);
    const part = (role: string) => element.querySelector<HTMLElement>(`:scope > [data-role='${role}']`);
    const front = part('front');
    const back = part('back');
    const strip = (page: HTMLElement | null, x: number, y: number, way: Dot) =>
      page?.style.setProperty(
        '--_fold',
        `translate(${flip ? wide - x : x}px, ${y}px) rotate(${Math.atan2(way.y, flip ? -way.x : way.x)}rad)`,
      );
    const much = clamp(fold.wide / (wide * 0.5), 0, 1);
    const flat = clamp((wide - s.x) / (wide * 2), 0, 1);

    if (front) {
      front.style.clipPath = fold.front ? polygon(mirror(fold.front)) : '';
      strip(front, fold.at.x, fold.at.y, fold.way);
    }

    if (back) {
      const [a, b, c, d, e, f] = fold.matrix;
      const matrix = flip ? [a, -b, -c, d, -(a * wide + e), b * wide + f] : fold.matrix;
      back.style.transform = `matrix(${matrix.map((value) => value.toFixed(5)).join()})`;
      back.style.clipPath = on ? polygon(mirror(fold.back)) : '';
      strip(back, wide - fold.at.x, fold.at.y, { x: -fold.way.x, y: fold.way.y });
    }

    for (const role of ['right', 'left']) {
      const flatPage = part(role);
      if (!flatPage) continue;
      flatPage.style.clipPath = flatPage.style.transform = '';
      strip(flatPage, fold.at.x, fold.at.y, fold.way);
    }

    element.style.setProperty('--_much', on ? (much * (1 - flat ** 6)).toFixed(3) : '0');

    /* A closed book lies in the middle. */
    const middle = (o: number) =>
      one ? 0 : o === 0 ? -0.5 : o === all - 1 && now.current.count % 2 === 0 ? 0.5 : 0;
    const low = on ? Math.min(on.from, on.to) : here;
    const high2 = on ? Math.max(on.from, on.to) : here;
    const x = on ? middle(low) + (middle(high2) - middle(low)) * flat : middle(here);
    element.style.setProperty('--_x', `${(flip ? -x : x) * wide}px`);
  }, []);

  /** The leaf has come down on one side. */
  const land = useCallback((to: number) => {
    hand.current.way = null;
    hand.current.peek = false;
    setOpen(to);
    setTurn(null);
  }, []);

  const run = useCallback(() => {
    const s = hand.current;
    if (s.raf) return;
    let last = 0;

    const frame = (ms: number) => {
      const { W: wide, H: high, turn: on } = now.current;
      s.raf = 0;
      if (!on) return;
      let dt = last ? Math.min(0.04, (ms - last) / 1000) * feel().pace : 0.016;
      last = ms;

      if (s.way) {
        /* It is lifted at the corner, goes over in a bow, and lies down softly. */
        s.way.t = Math.min(1, s.way.t + dt / 0.85);
        const t = s.way.t;
        const k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        const way = s.way.back ? 1 - k : k;
        const lift = Math.sin(Math.PI * way) * high * 0.24;
        s.to = { x: wide - way * wide * 2, y: s.corner ? high - lift : lift };
      }

      for (; dt > 1e-6; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        const [pull, slow] = s.held ? [900, 52] : s.way ? [1400, 74] : [190, 24];
        s.vx += ((s.to.x - s.x) * pull - s.vx * slow) * h;
        s.vy += ((s.to.y - s.y) * pull - s.vy * slow) * h;
        s.x += s.vx * h;
        s.y += s.vy * h;
      }

      paint();
      const there = Math.hypot(s.to.x - s.x, s.to.y - s.y) < 0.6 && Math.hypot(s.vx, s.vy) < 14;

      if (there && !s.held && (!s.way || s.way.t >= 1)) {
        if (s.peek && s.to.x < wide - 2 && s.to.x > 2 - wide) return;
        s.peek = false;
        land(s.to.x < 0 ? Math.max(on.from, on.to) : Math.min(on.from, on.to));
        return;
      }

      s.raf = requestAnimationFrame(frame);
    };

    s.raf = requestAnimationFrame(frame);
  }, [land, paint]);

  /** Takes a leaf up, on the side where it lies. */
  const lift = useCallback((to: number, y: number) => {
    const { W: wide, H: high, open: here } = now.current;
    const s = hand.current;
    s.corner = y > high / 2 ? 1 : 0;
    s.x = to > here ? wide : -wide;
    s.y = s.corner * high;
    s.vx = s.vy = 0;
    s.to = { x: s.x, y: s.y };
    s.way = null;
    const next = { from: here, to };
    now.current.turn = next;
    setTurn(next);
  }, []);

  /* Somebody else says which page it is. */
  useLayoutEffect(() => {
    if (!w) return;
    const s = hand.current;
    const { turn: on, open: here } = now.current;
    if (s.held) return;

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (here !== goal || on) land(goal);
      return;
    }

    if (on) {
      /* It is in the air already, and goes to the side where that page is. */
      const wide = now.current.W;
      const high = Math.max(on.from, on.to);
      if (goal === on.from || goal === on.to) {
        if (!s.peek && !s.way) {
          s.to = { x: goal === high ? -wide : wide, y: s.corner * now.current.H };
          run();
        }
      }
      return;
    }

    if (goal === here) {
      paint();
      return;
    }

    lift(goal, now.current.H);
    hand.current.way = { t: 0, back: goal < here };
  }, [goal, land, lift, paint, run, w]);

  useLayoutEffect(() => {
    paint();
    if (turn) run();
  }, [turn, open, W, H, rtl, paint, run]);

  useEffect(() => {
    const s = hand.current;

    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  /* From the spine, to the side on which the pages still lie that you have not read. */
  const local = (event: PointerEvent) => {
    const rect = stage.current!.getBoundingClientRect();
    const x0 = parseFloat(stage.current!.style.getPropertyValue('--_x')) || 0;
    const x = event.clientX - rect.left - x0;
    const spine = single ? (rtl ? w : 0) : w / 2;
    return { x: (x - spine) * (rtl ? -1 : 1), y: event.clientY - rect.top };
  };

  const go = (by: number) => {
    const next = clamp(goal + by, 0, openings - 1);
    if (next === goal) return;
    setPage(single ? next : Math.min(count - 1, next * 2));
  };

  /** Which leaf is under the hand: 1 for the next one, -1 for the one before, 0 for none. */
  const under = (dot: Dot, near: number) => {
    if (dot.y < 0 || dot.y > H) return 0;
    if (dot.x > W * (1 - near) && dot.x < W + 8 && open < openings - 1) return 1;
    if (
      single
        ? dot.x > -8 && dot.x < W * near && open > 0
        : dot.x < -W * (1 - near) && dot.x > -W - 8 && open > 0
    )
      return -1;
    return 0;
  };

  const take = (dot: Dot, by: number) => {
    const s = hand.current;
    const { turn: on } = now.current;
    if (!on) lift(open + by, dot.y);
    s.held = true;
    s.peek = false;
    s.way = null;
    s.to = dot;
    run();
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || (event.target as Element).closest('a, button, input, textarea, select')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const s = hand.current;
    if (now.current.turn && !s.peek) return;
    const dot = local(event);
    const by = under(dot, event.pointerType === 'touch' ? 0.5 : 0.3);
    if (!by) return;
    s.id = event.pointerId;
    s.from = { ...dot, t: event.timeStamp };

    if (event.pointerType !== 'touch') {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      take(dot, by);
    }
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const s = hand.current;
    const dot = local(event);

    if (s.id === event.pointerId) {
      if (!s.held) {
        /* A finger that goes up or down only wants to scroll. */
        if (Math.abs(dot.x - s.from.x) < 9) return;
        const by = under(s.from, 0.5);

        if (!by || by !== Math.sign(s.from.x - dot.x)) {
          s.id = -1;
          return;
        }

        event.currentTarget.setPointerCapture(event.pointerId);
        take(dot, by);
      }

      s.to = dot;
      run();
      return;
    }

    if (event.pointerType === 'touch' || s.held || s.way) return;
    /* The corner comes up a little, to show that it can. */
    const by = under(dot, 0.2);
    const close = by && (dot.y > H - 130 || dot.y < 130);
    const { turn: on } = now.current;

    if (close && !on && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lift(open + by, dot.y);
      s.peek = true;
    }

    if (on && s.peek && !close) {
      s.to = { x: on.to > on.from ? W : -W, y: s.corner * H };
      run();
    } else if (s.peek && close) {
      const side = by > 0 ? 1 : -1;
      const near = clamp((W * 0.2 - Math.abs(W - Math.abs(dot.x))) / (W * 0.2), 0, 1);
      s.to = { x: side * (W - 14 - near * 30), y: s.corner ? H - 8 - near * 16 : 8 + near * 16 };
      run();
    }
  };

  const up = (event: PointerEvent<HTMLDivElement>) => {
    const s = hand.current;
    if (s.id !== event.pointerId) return;
    s.id = -1;
    if (!s.held) return;
    s.held = false;
    const { turn: on } = now.current;
    if (!on) return;
    const tapped = Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y) < 6 && event.timeStamp - s.from.t < 350;
    const over = tapped ? on.to > on.from : s.x + s.vx * 0.16 < 0;
    const to = over ? Math.max(on.from, on.to) : Math.min(on.from, on.to);
    s.to = { x: over ? -W : W, y: s.corner * H };
    run();
    if (to !== goal) setPage(single ? to : Math.min(count - 1, to * 2));
  };

  const leave = () => {
    const s = hand.current;
    const { turn: on } = now.current;
    if (!s.peek || !on || s.held) return;
    s.to = { x: on.to > on.from ? W : -W, y: s.corner * H };
    run();
  };

  const press = (event: KeyboardEvent) => {
    if ((event.target as Element).closest('input, textarea, select')) return;
    const by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    go(by);
  };

  const low = turn ? Math.min(turn.from, turn.to) : open;
  const high = turn ? Math.max(turn.from, turn.to) : open;

  const roleOf = (i: number) =>
    turn
      ? i === right(low)
        ? 'front'
        : !single && i === left(high)
          ? 'back'
          : i === right(high)
            ? 'right'
            : i === left(low)
              ? 'left'
              : null
      : i === right(open)
        ? 'right'
        : i === left(open)
          ? 'left'
          : null;

  const [first, second] = [left(goal), right(goal)];
  const shown = [first, second].filter((n) => n >= 0 && n < count);

  const where =
    goal === 0
      ? text.front
      : goal === openings - 1 && count % 2 === 0
        ? text.end
        : say(text.where, { page: shown.map((n) => n + 1).join('–'), all: count });

  /* How many leaves lie on each side, so that you see how far you have read. */
  const done = single ? open : Math.max(0, open - (turn && turn.to < turn.from ? 1 : 0));
  const rest = Math.max(0, openings - 1 - (single ? open : turn && turn.to > turn.from ? open + 1 : open));

  return (
    <div
      className={cx('pkm-base pkm-book', className)}
      role="group"
      aria-roledescription="book"
      aria-label={label}
      onKeyDown={press}
    >
      <div
        ref={stage}
        className="pkm-book-stage"
        data-one={single || undefined}
        style={{ '--_tall': tall } as React.CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={leave}
      >
        <i
          className="pkm-book-pile"
          data-side="left"
          style={{ width: single ? 0 : Math.min(9, done * 1.5) }}
          aria-hidden="true"
        />
        <i
          className="pkm-book-pile"
          data-side="right"
          style={{ width: Math.min(9, rest * 1.5) }}
          aria-hidden="true"
        />
        {pages.map((what, i) => {
          const role = roleOf(i);
          if (!role) return null;

          return (
            <div
              key={i}
              className="pkm-book-page"
              data-role={role}
              data-side={i % 2 && !single ? 'left' : 'right'}
              inert={!shown.includes(i)}
            >
              {what}
              <i className="pkm-book-shade" aria-hidden="true" />
            </div>
          );
        })}
        {single && turn && (
          <div className="pkm-book-page" data-role="back" data-side="left" aria-hidden="true">
            <i className="pkm-book-shade" />
          </div>
        )}
      </div>
      {controls && (
        <div className="pkm-book-do">
          <button
            type="button"
            className="pkm-tap"
            aria-label={text.back}
            disabled={goal === 0}
            onClick={() => go(-1)}
          >
            <Ink shape={rtl ? 'right' : 'left'} size={20} weight={1.6} />
          </button>
          <span className="pkm-book-where">
            <span>{where}</span>
            <Written text={where} />
          </span>
          <button
            type="button"
            className="pkm-tap"
            aria-label={text.next}
            disabled={goal === openings - 1}
            onClick={() => go(1)}
          >
            <Ink shape={rtl ? 'left' : 'right'} size={20} weight={1.6} />
          </button>
        </div>
      )}
      <span className="pkm-sr" aria-live="polite">
        {where}
      </span>
    </div>
  );
}
