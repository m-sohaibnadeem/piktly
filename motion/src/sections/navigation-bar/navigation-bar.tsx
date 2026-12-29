import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { cx, useChange, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Ink, type InkShape } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { glide } from '../../foundation/springs';
import { Thread } from '../../foundation/thread';
import { createLine, railOf, type Box, type Rail } from './rail';
import './navigation-bar.css';

const WORDS = { main: 'Main', open: 'Menu', close: 'Close menu' };

export type NavLink = {
  label: string;
  href: string;
  note?: string;
  icon?: InkShape;
  /** The page people are on. */
  here?: boolean;
};

export type NavItem = {
  label: string;
  /** With `#name`, it is a part of this page, and the point knows when you read it. */
  href?: string;
  /** The page people are on. */
  here?: boolean;
  /** Only on a phone, in the menu. For what is a button beside the bar when there is room. */
  small?: boolean;
  /** Opens inside the bar. */
  menu?: NavLink[];
};

export type NavigationBarProps = {
  logo: ReactNode;
  items: NavItem[];
  /** Buttons at the end. */
  actions?: ReactNode;
  /**
   * While you read on, only the part that you are in is written on the bar. For links to parts of this page.
   */
  shrink?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const BAR = 56;
const LINE = 45;

type Stop = {
  i: number;
  /** How far the page is scrolled when this part begins. */
  y: number;
};

const partsOf = (items: NavItem[]) => {
  const end = Math.max(1, document.documentElement.scrollHeight - innerHeight);

  return {
    end,
    stops: items
      .flatMap((item, i): Stop[] => {
        const element =
          item.href?.startsWith('#') && item.href.length > 1
            ? document.getElementById(item.href.slice(1))
            : null;

        return element
          ? [
              {
                i,
                y: Math.max(
                  0,
                  Math.min(end, element.getBoundingClientRect().top + scrollY - innerHeight * 0.34),
                ),
              },
            ]
          : [];
      })
      .sort((a, b) => a.y - b.y),
  };
};

/**
 * The line under the words is the page, and the point on it is where you are: it rolls along while you
 * read, and you can take it and pull it.
 */
export function NavigationBar({ logo, items, actions, shrink = true, words, className }: NavigationBarProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const flow = calm ? { duration: 0 } : glide;
  const [open, setOpen] = useState<number | 'all' | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [link, setLink] = useState<number | null>(null);
  const [deep, setDeep] = useState<number | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const [follows, setFollows] = useState(false);
  const [small, setSmall] = useState(false);
  const [near, setNear] = useState(false);
  const [held, setHeld] = useState(false);
  const [slot, setSlot] = useState({ full: 0, small: 0, by: [] as number[] });
  const [tall, setTall] = useState(0);
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const base = useRef<SVGPathElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const bead = useRef<SVGCircleElement>(null);
  const grip = useRef<HTMLElement>(null);
  const lines = useRef(new Map<string, [SVGPathElement | null, SVGPathElement | null]>());
  const { w, rtl } = useSize(root);
  const { h: sheetHeight } = useSize(sheet);
  const wide = w >= 640;
  const panel = typeof open === 'number' && wide ? open : null;
  const all = open === 'all' && !wide;
  const here = items.findIndex((item) => item.here || item.menu?.some((navLink) => navLink.here));
  const now = follows ? part : here < 0 ? null : here;
  const less = shrink && wide && follows && small && !near && !held && open === null && part !== null;
  const wait = useRef(0);
  const engine = useRef<ReturnType<typeof createLine>>(null);

  /* Where the words are, counted from the side where reading starts, without what moves them. */
  const place = (element: HTMLElement): Box => {
    let x = 0;
    let y = 0;
    let target: HTMLElement | null = element;
    const card = bar.current!.parentElement!;

    while (target && target !== card) {
      x += target.offsetLeft;
      y += target.offsetTop;
      target = target.offsetParent as HTMLElement | null;
    }

    return {
      x: rtl ? card.offsetWidth - x - element.offsetWidth : x,
      y,
      w: element.offsetWidth,
      h: element.offsetHeight,
    };
  };

  const word = (i: number) => list.current!.children[i]?.firstElementChild as HTMLElement | undefined;
  const state = useRef({ less, now, over, panel, all, wide, follows, held, rtl, calm });

  useIsoLayoutEffect(() => {
    state.current = { less, now, over, panel, all, wide, follows, held, rtl, calm };
  });

  const spots = () =>
    items.map((_, i) => {
      const element = word(i);
      return element?.offsetWidth ? place(element) : null;
    });

  /** Where on the line the page stands now, and the other way round. */
  const map = (a: number, b: number, mid: (i: number) => number) => {
    const { end, stops } = partsOf(items);
    const currentState = state.current;

    if (currentState.less) {
      const index = stops.findIndex((candidate) => candidate.i === currentState.now);

      return [
        { y: stops[index]?.y ?? 0, x: a },
        { y: stops[index + 1]?.y ?? end, x: b },
      ];
    }

    const list = [
      ...(stops[0].y < 2 ? [] : [{ y: 0, x: a }]),
      ...stops.map((otherStop) => ({ y: otherStop.y, x: mid(otherStop.i) })),
      { y: end, x: b },
    ];

    return list.filter((point, i) => i === 0 || point.y > list[i - 1].y || i === list.length - 1);
  };

  const along = (list: { x: number; y: number }[], from: 'x' | 'y', to: 'x' | 'y', value: number) => {
    for (let i = 1; i < list.length; i++) {
      const previousPoint = list[i - 1];
      const point = list[i];

      if (value <= point[from] || i === list.length - 1) {
        const share =
          point[from] === previousPoint[from]
            ? 1
            : Math.max(0, Math.min(1, (value - previousPoint[from]) / (point[from] - previousPoint[from])));

        return previousPoint[to] + (point[to] - previousPoint[to]) * share;
      }
    }

    return list[0][to];
  };

  const ends = () => {
    const currentState = state.current;
    const at = spots();
    const seen = at.filter(Boolean) as Box[];
    if (!seen.length) return null;
    const start = seen[0].x;
    const mid = (i: number) => (at[i] ? at[i]!.x + at[i]!.w / 2 : start);

    if (currentState.less && at[currentState.now!])
      return {
        a: start + 12,
        b: start + at[currentState.now!]!.w - 12,
        mid: () => start + at[currentState.now!]!.w / 2,
      };

    const lastPoint = seen[seen.length - 1];
    return { a: start + 12, b: lastPoint.x + lastPoint.w - 12, mid };
  };

  const settle = useRef(() => {});

  useIsoLayoutEffect(() => {
    settle.current = () => {
      const E = engine.current;
      const currentState = state.current;
      if (!E || !bar.current) return;
      const at = ends();
      const current = currentState.now;

      if (currentState.wide && at) {
        const x = currentState.follows
          ? along(map(at.a, at.b, at.mid), 'y', 'x', scrollY)
          : current === null
            ? at.a
            : at.mid(current);

        const u = currentState.over ?? currentState.panel;

        E.set(
          {
            a: at.a,
            b: at.b,
            y: LINE,
            x,
            at: LINE,
            r: currentState.follows || current !== null ? (currentState.held ? 5.5 : 3.5) : 0,
            up: u === null || currentState.less ? null : at.mid(u),
            read: currentState.follows,
            shown: true,
          },
          currentState.calm,
        );

        return;
      }

      if (currentState.wide || !more.current) return;
      const box = place(more.current);
      const progress = currentState.follows ? Math.min(1, scrollY / partsOf(items).end) : 0;

      const row =
        currentState.all && current !== null
          ? sheet.current!.querySelector<HTMLElement>(`[data-row="${current}"]`)
          : null;

      const otherBox = row ? place(row) : null;

      E.set(
        {
          a: 0,
          b: 0,
          y: LINE,
          x: otherBox ? 26 : box.x + box.w / 2 - 7.5 + 15 * progress,
          at: otherBox ? otherBox.y + 26 : box.y + box.h / 2 + 3.5,
          r: otherBox ? 5 : currentState.follows && !currentState.all ? 3 : 0,
          up: null,
          read: false,
          shown: true,
        },
        currentState.calm,
      );
    };
  });

  useIsoLayoutEffect(() => {
    const E = createLine(base.current!, ink.current!, bead.current!, (x, y) => {
      grip.current?.style.setProperty('--_x', `${x}px`);
      void y;
    });

    engine.current = E;
    for (const [value, [pathElement, element]] of lines.current) E.track(value, pathElement, element);

    return () => {
      E.end();
      engine.current = null;
    };
  }, []);

  /* How wide the bar is, and how far each word has to go to stand alone. */
  const names = items.map((item) => item.label).join('|');

  useIsoLayoutEffect(() => {
    if (!w || !wide) return;

    const read = () => {
      const at = spots();
      const first = at.find(Boolean);
      if (!first) return;
      const end = bar.current!.querySelector<HTMLElement>('.pkm-nav-do')!;
      const box = part === null ? null : at[part];

      const next = {
        full: w,
        small: box ? first.x + box.w + (end.offsetWidth ? end.offsetWidth + 16 : 0) + 8 : w,
        by: at.map((otherBox) => (otherBox ? first.x - otherBox.x : 0)),
      };

      setSlot((previous) =>
        previous.full === next.full && previous.small === next.small && previous.by.join() === next.by.join()
          ? previous
          : next,
      );
    };

    read();
    let live = true;

    document.fonts?.ready.then(() => {
      if (live) {
        read();
        settle.current();
      }
    });

    return () => {
      live = false;
    };
  }, [w, wide, part, names, rtl]);

  useIsoLayoutEffect(() => {
    settle.current();
  }, [w, wide, now, over, panel, all, less, held, follows, names, rtl, calm, sheetHeight]);

  /* Reading: which part it is, and whether the bar may be small. */
  const hrefs = items.map((item) => item.href ?? '').join('|');

  useEffect(() => {
    let was = scrollY;
    let run = 0;
    let raf = 0;

    const look = () => {
      raf = 0;
      const { stops } = partsOf(items);
      setFollows(stops.length > 0);
      if (!stops.length) return;
      const y = scrollY;
      let found: number | null = null;
      for (const otherStop of stops) if (y >= otherStop.y - 2) found = otherStop.i;

      if (y >= document.documentElement.scrollHeight - innerHeight - 2 && stops.length)
        found = stops[stops.length - 1].i;

      setPart(found);
      const by = y - was;
      was = y;
      run = Math.sign(by) === Math.sign(run) ? run + by : by;

      if (run > 36 && y > 160) setSmall(true);
      else if (run < -36 || y < 120) setSmall(false);

      settle.current();
    };

    const on = () => {
      raf ||= requestAnimationFrame(look);
    };

    look();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    const resizeObserver = new ResizeObserver(on);
    resizeObserver.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
      resizeObserver.disconnect();
    };
  }, [hrefs]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The line of a menu: down out of its word, and under every link. */
  const rail = useRef<Rail | null>(null);

  const was = useRef<string | null>(null);
  const key = panel !== null ? String(panel) : all ? 'all' : null;

  const show = (value: string, on: boolean, otherRail?: Rail) => {
    const box = value === 'all' ? sheet.current : room.current?.querySelector(`[data-menu="${value}"]`);

    box
      ?.querySelectorAll<HTMLElement>(value === 'all' ? '[data-row]' : '[data-item]')
      .forEach((element, i) => {
        if (calm) {
          animate(element, { opacity: on ? 1 : 0, y: 0, x: 0 }, { duration: 0 });
          return;
        }

        const upright = value === 'all';

        if (!on) {
          animate(
            element,
            { opacity: 0, ...(upright ? { x: rtl ? 14 : -14 } : { y: 10 }) },
            { duration: 0.14 },
          );

          return;
        }

        const delay =
          0.05 +
          0.34 * Math.sqrt(Math.min(...(otherRail?.of[i] ?? [0, 0])) / Math.max(1, otherRail?.long ?? 1));

        animate(
          element,
          { opacity: [null, 1], ...(upright ? { x: [(rtl ? 1 : -1) * 22, 0] } : { y: [18, 0] }) },
          { ...glide, delay, opacity: { duration: 0.2, delay } },
        );
      });
  };

  useIsoLayoutEffect(() => {
    const E = engine.current;
    if (!E) return;

    const box =
      key === 'all'
        ? sheet.current
        : key === null
          ? null
          : room.current!.querySelector<HTMLElement>(`[data-menu="${key}"]`);

    let otherRail: Rail | null = null;

    if (box && key !== null) {
      if (key !== 'all') setTall(box.offsetHeight);
      const from = place(key === 'all' ? more.current! : word(+key)!);
      const card = bar.current!.parentElement!.offsetWidth;

      const boxes = [...box.querySelectorAll<HTMLElement>(key === 'all' ? '[data-row]' : '[data-item]')].map(
        place,
      );

      otherRail =
        key === 'all'
          ? railOf({ x: from.x + from.w / 2, y: BAR - 10 }, boxes, {
              l: 26,
              r: card - 26,
              top: BAR + 8,
              upright: true,
            })
          : railOf({ x: from.x + from.w / 2, y: LINE }, boxes, {
              l: 14,
              r: Math.max(slot.full, card) - 14,
              top: BAR + 8,
            });

      rail.current = otherRail;
    }

    if (was.current !== key) {
      if (was.current !== null) {
        E.draw(was.current, null, false, null);
        show(was.current, false);
      }

      if (key !== null) show(key, true, otherRail!);
      was.current = key;
    }

    const on =
      key === null
        ? null
        : (link ?? (key === 'all' ? null : items[+key].menu!.findIndex((navLink) => navLink.here)));

    if (key !== null) E.draw(key, otherRail, true, on === -1 ? null : on);
  }, [key, w, sheetHeight, link, rtl]);

  useChange(key, () => setLink(null));

  useChange(open, () => {
    if (open === null) setDeep(null);
  });

  useEffect(() => {
    if (open === null) return;

    const off = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };

    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);

  useEffect(() => () => clearTimeout(wait.current), []);

  const hover = (i: number | null) => {
    clearTimeout(wait.current);
    setOver(i);

    if (i === null) {
      if (panel !== null) wait.current = window.setTimeout(() => setOpen(null), 260);
      return;
    }

    const menu = items[i].menu;

    if (panel !== null || menu)
      wait.current = window.setTimeout(() => setOpen(menu ? i : null), panel !== null ? 60 : 130);
  };

  const keys = (event: KeyboardEvent) => {
    /* Tab goes from a word into its menu, and from the last link on to the next word. */
    if (event.key === 'Tab' && typeof open === 'number') {
      const w0 = word(open);
      const links = [...root.current!.querySelectorAll<HTMLElement>(`[data-menu="${open}"] a`)];
      const at = links.indexOf(event.target as HTMLElement);

      const all_ = [
        ...bar.current!.querySelectorAll<HTMLElement>(
          '.pkm-nav-list :is(a, button), .pkm-nav-do :is(a, button)',
        ),
      ].filter((element) => element.offsetWidth);

      const to =
        event.target === w0 && !event.shiftKey
          ? links[0]
          : at === 0 && event.shiftKey
            ? w0
            : at >= 0 && at === links.length - 1 && !event.shiftKey
              ? all_[all_.indexOf(w0!) + 1]
              : null;

      if (to) {
        event.preventDefault();
        if (at > 0) setOpen(null);
        to.focus();
      }

      return;
    }

    if (event.key !== 'Escape' || open === null) return;
    event.stopPropagation();
    const back = open === 'all' ? more.current : word(open);
    setOpen(null);
    back?.focus();
  };

  /* The point under a finger: the page goes where you pull it. */
  const pull = (event: PointerEvent) => {
    const at = ends();
    if (!at) return;
    const rect = bar.current!.getBoundingClientRect();
    const x = Math.max(at.a, Math.min(at.b, rtl ? rect.right - event.clientX : event.clientX - rect.left));
    engine.current?.hold(x);
    scrollTo({ top: along(map(at.a, at.b, at.mid), 'x', 'y', x), behavior: 'instant' });
  };

  /* On a phone: press, slide to a word, and let go. */
  const slide = useRef<{ y: number; moved: boolean; fresh: boolean } | null>(null);

  const skip = useRef(false);

  const under = (event: PointerEvent) =>
    (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)?.closest<HTMLElement>(
      '[data-row]',
    );

  const go = () => {
    setOpen(null);
    setOver(null);
  };

  return (
    <nav
      ref={root}
      className={cx('pkm-base pkm-nav', className)}
      aria-label={labels.main}
      onKeyDown={keys}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) setNear(true);
      }}
      onBlur={(event) => {
        if (event.relatedTarget && root.current?.contains(event.relatedTarget as Node)) return;
        setNear(false);
        if (open !== null && event.relatedTarget) setOpen(null);
      }}
    >
      <motion.div
        className="pkm-plane pkm-nav-card"
        data-open={open !== null || undefined}
        data-less={less || undefined}
        initial={false}
        animate={{
          height: BAR + (panel !== null ? tall : all ? sheetHeight : 0),
          width: !wide || !slot.full ? '100%' : less ? slot.small : slot.full,
        }}
        transition={{ height: flow, width: slot.full === w || less ? flow : { duration: 0 } }}
        onPointerEnter={() => {
          clearTimeout(wait.current);
          setNear(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return;
          hover(null);

          if (
            !root.current?.contains(document.activeElement) ||
            !document.activeElement!.matches(':focus-visible')
          )
            setNear(false);
        }}
        onClickCapture={(event) => {
          if (less && list.current?.contains(event.target as Node)) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <div ref={bar} className="pkm-nav-bar">
          <div className="pkm-nav-logo">{logo}</div>
          <ul ref={list} className="pkm-nav-list">
            {items.map((item, i) => {
              const gone = less && i !== part;

              return (
                <motion.li
                  key={item.label}
                  data-gone={gone || undefined}
                  data-small={item.small || undefined}
                  initial={false}
                  animate={{
                    x: less ? (slot.by[i] ?? 0) * (rtl ? -1 : 1) : 0,
                    y: gone ? 16 : 0,
                    scale: gone ? 0.3 : 1,
                    opacity: gone ? 0 : 1,
                  }}
                  transition={calm ? { duration: 0 } : { ...glide, opacity: { duration: gone ? 0.12 : 0.2 } }}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') hover(i);
                  }}
                >
                  {item.menu ? (
                    <button
                      type="button"
                      aria-expanded={panel === i}
                      aria-controls={id + i}
                      data-now={now === i || undefined}
                      onClick={(event) => {
                        clearTimeout(wait.current);
                        setOpen(panel === i && (event.detail === 0 || !over) ? null : i);
                      }}
                    >
                      {item.label}
                      <Ink shape={panel === i ? 'less' : 'more'} size={14} weight={1.4} />
                    </button>
                  ) : (
                    <a
                      href={safeLink(item.href)}
                      data-now={now === i || undefined}
                      aria-current={item.here ? 'page' : follows && part === i ? 'location' : undefined}
                    >
                      {item.label}
                    </a>
                  )}
                </motion.li>
              );
            })}
          </ul>
          <div className="pkm-nav-do">
            {actions}
            <button
              ref={more}
              type="button"
              className="pkm-tap pkm-nav-more"
              aria-label={all ? labels.close : labels.open}
              aria-expanded={all}
              aria-controls={id + 'all'}
              onPointerDown={(event) => {
                if (event.pointerType === 'mouse' || all) return;
                slide.current = { y: event.clientY, moved: false, fresh: true };
                setOpen('all');
                skip.current = true;
              }}
              onPointerMove={(event) => {
                const currentSlide = slide.current;
                if (!currentSlide) return;
                if (!currentSlide.moved && Math.abs(event.clientY - currentSlide.y) < 12) return;
                currentSlide.moved = true;
                const element = under(event);
                setLink(element ? +element.dataset.row! : null);
              }}
              onPointerUp={(event) => {
                const currentSlide = slide.current;
                slide.current = null;
                if (!currentSlide?.moved) return;
                const element = under(event);
                setLink(null);
                element?.querySelector<HTMLElement>('a, button')?.click();
              }}
              onPointerCancel={() => {
                slide.current = null;
                setLink(null);
              }}
              onClick={() => {
                if (skip.current) {
                  skip.current = false;
                  return;
                }

                setOpen(all ? null : 'all');
              }}
            >
              <span>
                <Thread d={all ? 'M6 6L18 18' : 'M4.5 8.5H19.5'} stroke={1.75} time={0.36} />
                <Thread d={all ? 'M6 18L18 6' : 'M4.5 15.5H19.5'} stroke={1.75} time={0.36} />
              </span>
            </button>
          </div>
        </div>
        <div
          ref={room}
          className="pkm-nav-room"
          inert={panel === null}
          style={{ width: slot.full || undefined }}
        >
          {items.map(
            (item, i) =>
              item.menu && (
                <div
                  key={item.label}
                  id={id + i}
                  data-menu={i}
                  className="pkm-nav-menu"
                  data-on={panel === i || undefined}
                  inert={panel !== i}
                  onPointerEnter={() => clearTimeout(wait.current)}
                  onPointerLeave={() => setLink(null)}
                >
                  {item.menu.map((navLink, j) => (
                    <a
                      key={navLink.href + navLink.label}
                      data-item
                      href={safeLink(navLink.href)}
                      aria-current={navLink.here ? 'page' : undefined}
                      onClick={go}
                      onPointerEnter={() => setLink(j)}
                      onFocus={() => setLink(j)}
                    >
                      {navLink.icon && (
                        <i>
                          <Ink shape={navLink.icon} size={22} weight={1.5} />
                        </i>
                      )}
                      <span>
                        <b>{navLink.label}</b>
                        {navLink.note && <small>{navLink.note}</small>}
                      </span>
                    </a>
                  ))}
                </div>
              ),
          )}
        </div>
        <div id={id + 'all'} className="pkm-nav-small" inert={!all} data-on={all || undefined}>
          <div ref={sheet}>
            <ul>
              {items.map((item, i) => (
                <li
                  key={item.label}
                  data-row={i}
                  data-over={(all && link === i) || undefined}
                  data-now={now === i || undefined}
                >
                  {item.menu ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={deep === i}
                        onClick={() => setDeep(deep === i ? null : i)}
                      >
                        {item.label}
                        <Ink shape={deep === i ? 'less' : 'more'} size={20} weight={1.5} />
                      </button>
                      <Fold open={deep === i}>
                        <div className="pkm-nav-deep">
                          {item.menu.map((navLink) => (
                            <a
                              key={navLink.href + navLink.label}
                              href={safeLink(navLink.href)}
                              aria-current={navLink.here ? 'page' : undefined}
                              onClick={go}
                            >
                              {navLink.label}
                            </a>
                          ))}
                        </div>
                      </Fold>
                    </>
                  ) : (
                    <a href={safeLink(item.href)} aria-current={item.here ? 'page' : undefined} onClick={go}>
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <svg className="pkm-nav-line" aria-hidden="true">
          {[...items.flatMap((item, i) => (item.menu ? [String(i)] : [])), 'all'].map((value) => (
            <g key={value}>
              <path
                data-track
                ref={(pathElement) => {
                  const item = lines.current.get(value) ?? [null, null];
                  item[0] = pathElement;
                  lines.current.set(value, item);
                }}
              />
              <path
                data-part
                ref={(pathElement) => {
                  const item = lines.current.get(value) ?? [null, null];
                  item[1] = pathElement;
                  lines.current.set(value, item);
                }}
              />
            </g>
          ))}
          <path ref={base} data-base />
          <path ref={ink} data-ink />
          <circle ref={bead} r="0" />
        </svg>
        {follows && wide && (
          <i
            ref={grip as never}
            className="pkm-nav-grip"
            aria-hidden="true"
            data-held={held || undefined}
            style={{ '--_x': '0px' } as CSSProperties}
            onPointerDown={(event) => {
              if (event.button) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              setHeld(true);
            }}
            onPointerMove={(event) => {
              if (held) pull(event);
            }}
            onPointerUp={() => setHeld(false)}
            onPointerCancel={() => setHeld(false)}
          />
        )}
      </motion.div>
    </nav>
  );
}
