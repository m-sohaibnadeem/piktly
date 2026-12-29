import {
  useId,
  useInsertionEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { AnimatePresence, MotionConfig, motion, useIsPresent } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel, settle } from '../../foundation/springs';
import type { TabItem } from './tabs';

const LOW = 5; // how far the words lie below the top when they are not chosen

type Now = {
  a: number;
  b: number;
  va: number;
  vb: number;
  h: number;
  vh: number;
  raf: number;
  last: number;
  on: boolean;
  skip: boolean;
  hold: null | { x: number; from: number; moved: boolean; at: number };
};

const soft = (share: number) => {
  const limited = Math.min(1, Math.max(0, share));
  return limited * limited * (3 - 2 * limited);
};

/**
 * One sheet. Its upper edge is a line that goes up around the tab you choose, and runs to the next one like
 * a wave: every word it passes is lifted.
 */
export function TabSheet({
  items,
  label,
  at,
  pick,
  keys,
  bar,
  className,
}: {
  items: TabItem[];
  label: string;
  at: number;
  pick: (t: TabItem) => void;
  keys: (e: KeyboardEvent) => void;
  bar: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const sheet = useRef<SVGPathElement>(null);
  const shine = useRef<SVGRadialGradientElement>(null);
  const [lean, setLean] = useState(-1);
  const shown = lean >= 0 ? lean : at;
  const now = items[shown];
  const was = useRef(shown);
  const way = useRef(1);

  if (was.current !== shown) {
    way.current = shown > was.current ? 1 : -1;
    was.current = shown;
  }

  const otherNowRef = useRef<Now>({
    a: 0,
    b: 0,
    va: 0,
    vb: 0,
    h: 0,
    vh: 0,
    raf: 0,
    last: 0,
    on: false,
    skip: false,
    hold: null,
  });

  const goal = useRef(shown);

  useInsertionEffect(() => {
    goal.current = shown;
  });

  const paint = useRef(() => {});
  const start = useRef(() => {});

  useIsoLayoutEffect(() => {
    const otherNow = otherNowRef.current;
    const nav = bar.current!;

    const spot = (i: number) => {
      const element = nav.children[i] as HTMLElement;
      const a = element.offsetLeft;
      const b = a + element.offsetWidth;
      return [a < 8 ? 0 : a, nav.clientWidth - b < 8 ? nav.clientWidth : b];
    }; // the first and the last go all the way to the side

    const tall = () => {
      const element = box.current!.querySelector<HTMLElement>('[data-now]');
      return element ? element.offsetHeight : 0;
    };

    let round = 22;

    const look = () => {
      round = Math.min(26, 22 * feel().round);
    };

    paint.current = () => {
      const width = root.current!.clientWidth;
      const top = nav.offsetHeight;
      const bottom = top + otherNow.h;
      const rush = Math.min(1, Math.abs(otherNow.va + otherNow.vb) / 5200);
      const up = (top - 5) * (1 - 0.34 * rush);
      const move = nav.scrollLeft;
      const corner = Math.max(0.01, Math.min(round, otherNow.h / 2));
      const foot = Math.max(0.01, Math.min(14, round * 0.64));
      const shoulder = 12 + 10 * rush; // shoulders get wider while it runs
      const a = Math.min(width - 40, Math.max(0.5, otherNow.a - move));
      const b = Math.max(a + 30, Math.min(width - 0.5, otherNow.b - move));
      const y = top - up;

      /* Near the end of the sheet, the shoulder and the corner share the room there is. */
      const side = (room: number) => {
        const long = Math.min(shoulder, room * 0.45);
        return [long, Math.min(corner, room - long)];
      };

      const [leftShoulder, leftCorner] = side(a - 0.5);
      const [rightShoulder, rightCorner] = side(width - 0.5 - b);
      const over = `M.5 ${top + corner}L.5 ${top + leftCorner}Q.5 ${top} ${leftCorner + 0.5} ${top}L${a - leftShoulder} ${top}C${a - leftShoulder * 0.25} ${top} ${a} ${top - leftShoulder * 0.4} ${a} ${top - Math.min(up / 2, leftShoulder)}L${a} ${y + foot}Q${a} ${y} ${a + foot} ${y}L${b - foot} ${y}Q${b} ${y} ${b} ${y + foot}L${b} ${top - Math.min(up / 2, rightShoulder)}C${b} ${top - rightShoulder * 0.4} ${b + rightShoulder * 0.25} ${top} ${b + rightShoulder} ${top}L${width - 0.5 - rightCorner} ${top}Q${width - 0.5} ${top} ${width - 0.5} ${top + rightCorner}L${width - 0.5} ${top + corner}`;
      const all = `${over}L${width - 0.5} ${bottom - corner}Q${width - 0.5} ${bottom - 0.5} ${width - 0.5 - corner} ${bottom - 0.5}L${corner + 0.5} ${bottom - 0.5}Q.5 ${bottom - 0.5} .5 ${bottom - corner}Z`;
      line.current!.setAttribute('d', all);
      sheet.current!.setAttribute('d', all);
      const mid = (a + b) / 2;

      shine.current!.setAttribute(
        'gradientTransform',
        `translate(${mid.toFixed(1)} ${y}) scale(${(b - a) / 2 + 130} ${top + 60})`,
      );

      for (const element of nav.children as HTMLCollectionOf<HTMLElement>) {
        const x = element.offsetLeft + element.offsetWidth / 2;
        const lit = soft((x - otherNow.a + 22) / 44) * soft((otherNow.b - x + 22) / 44);

        (element.firstElementChild as HTMLElement).style.transform =
          `translateY(${(LOW * (1 - lit)).toFixed(2)}px)`;
      }
    };

    const free = () => {
      box.current!.style.height = '';
    };

    const land = () => {
      const [a, b] = spot(goal.current);
      Object.assign(otherNow, { a, b, va: 0, vb: 0, vh: 0, h: tall(), last: 0, raf: 0, on: true });
      look();
      free();
      paint.current();
    };

    const frame = (ms: number) => {
      let dt = Math.min(0.04, otherNow.last ? (ms - otherNow.last) / 1000 : 0.016) * feel().pace;

      otherNow.last = ms;
      const [goalStart, goalEnd] = spot(goal.current);
      const h1 = tall();
      const loose = 1 - 0.55 * feel().bounce;
      const held = otherNow.hold?.moved ? otherNow.hold : null;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        let startTo = goalStart;
        let endTo = goalEnd;

        if (held) {
          const half = (goalEnd - goalStart) / 2;
          startTo = held.at - half;
          endTo = held.at + half;
        }

        const ahead = endTo > otherNow.b;

        const [stiffStart, stiffEnd, dampStart, dampEnd] = held
          ? [900, 900, 50, 50]
          : ahead
            ? [300, 640, 27, 35]
            : [640, 300, 35, 27];

        otherNow.va += ((startTo - otherNow.a) * stiffStart - otherNow.va * dampStart * loose) * h;

        otherNow.vb += ((endTo - otherNow.b) * stiffEnd - otherNow.vb * dampEnd * loose) * h;

        otherNow.a += otherNow.va * h;
        otherNow.b += otherNow.vb * h;
        otherNow.vh += ((h1 - otherNow.h) * 260 - otherNow.vh * 31) * h;
        otherNow.h += otherNow.vh * h;
      }

      if (
        !held &&
        Math.abs(otherNow.va) + Math.abs(otherNow.vb) + Math.abs(otherNow.vh) < 1.5 &&
        Math.abs(goalStart - otherNow.a) + Math.abs(goalEnd - otherNow.b) + Math.abs(h1 - otherNow.h) < 0.4
      ) {
        land();
        return;
      }

      box.current!.style.height = `${otherNow.h.toFixed(1)}px`;
      paint.current();
      otherNow.raf = requestAnimationFrame(frame);
    };

    start.current = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches && !otherNow.hold) {
        land();
        return;
      }

      look();

      if (!otherNow.raf) {
        otherNow.last = 0;
        otherNow.raf = requestAnimationFrame(frame);
      }
    };

    land();

    const still = () => {
      if (!otherNow.raf) land();
    };

    const resizeObserver = new ResizeObserver(still);
    resizeObserver.observe(root.current!);
    [...nav.children].forEach((element) => resizeObserver.observe(element));
    resizeObserver.observe(box.current!);

    const roll = () => {
      if (!otherNow.raf) paint.current();
    };

    nav.addEventListener('scroll', roll, { passive: true });
    const corners = new MutationObserver(still);
    corners.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

    return () => {
      cancelAnimationFrame(otherNow.raf);
      otherNow.raf = 0;
      resizeObserver.disconnect();
      corners.disconnect();
      nav.removeEventListener('scroll', roll);
    };
  }, [items.length]);

  const first = useRef(true);

  useIsoLayoutEffect(() => {
    const otherNow = otherNowRef.current;

    if (first.current) {
      first.current = false;
      return;
    }

    start.current();
    if (otherNow.hold) return;
    const nav = bar.current!;
    const element = nav.children[shown] as HTMLElement;
    const left = element.offsetLeft - nav.scrollLeft;

    if (left < 40 || left + element.offsetWidth > nav.clientWidth - 40)
      nav.scrollTo({
        left: element.offsetLeft + element.offsetWidth / 2 - nav.clientWidth / 2,
        behavior: 'smooth',
      });
  }, [shown]);

  /* Take the tab and carry it along. What it stands over is what you see. */
  const place = (event: PointerEvent) => {
    const nav = bar.current!;
    return event.clientX - nav.getBoundingClientRect().left + nav.scrollLeft;
  };

  const down = (event: PointerEvent<HTMLElement>) => {
    const otherNow = otherNowRef.current;
    if (event.button || event.currentTarget !== bar.current!.children[shown]) return;
    const x = place(event);

    otherNow.hold = {
      x,
      from: (otherNow.a + otherNow.b) / 2,
      moved: false,
      at: (otherNow.a + otherNow.b) / 2,
    };
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const otherNow = otherNowRef.current;
    const item = otherNow.hold;
    if (!item) return;
    const x = place(event);

    if (!item.moved) {
      if (Math.abs(x - item.x) < 5) return;
      item.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const nav = bar.current!;
    const kids = [...nav.children] as HTMLElement[];
    const mid = (element: HTMLElement) => element.offsetLeft + element.offsetWidth / 2;
    const mids = kids.map(mid);
    item.at = Math.min(Math.max(...mids) + 6, Math.max(Math.min(...mids) - 6, item.from + x - item.x));
    let best = shown;

    kids.forEach((kid, i) => {
      if (!items[i].disabled && Math.abs(mid(kid) - item.at) < Math.abs(mids[best] - item.at) - 4) best = i;
    });

    if (best !== shown) setLean(best);
    start.current();
  };

  const up = () => {
    const otherNow = otherNowRef.current;
    const item = otherNow.hold;
    otherNow.hold = null;
    if (!item?.moved) return;
    otherNow.skip = true;

    setTimeout(() => {
      otherNow.skip = false;
    });

    if (lean >= 0) {
      pick(items[lean]);
      setLean(-1);
    }

    start.current();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} className={'pkm-sheet-tabs' + (className ? ' ' + className : '')}>
        <svg aria-hidden="true">
          <defs>
            <radialGradient ref={shine} id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
              <stop offset=".35" stopColor="var(--_ink)" />
              <stop offset="1" stopColor="var(--_ink)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path ref={sheet} data-sheet="" />
          <path ref={line} stroke={`url(#${id}g)`} />
        </svg>
        <div ref={bar as never} className="pkm-sheet-row" role="tablist" aria-label={label} onKeyDown={keys}>
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${id}t${item.id}`}
              aria-selected={i === shown}
              aria-controls={i === shown ? `${id}p` : undefined}
              disabled={item.disabled}
              tabIndex={i === at ? 0 : -1}
              onClick={() => {
                const otherNow = otherNowRef.current;
                if (!otherNow.skip) pick(item);
              }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div ref={box} className="pkm-sheet-page">
          <AnimatePresence initial={false} custom={way.current}>
            <Page key={now.id} id={`${id}p`} by={`${id}t${now.id}`} way={way.current}>
              {now.panel}
            </Page>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

const SIDE = {
  from: (way: number) => ({ x: `${way * 100}%` }),
  here: { x: '0%' },
  to: (way: number) => ({ x: `${way * -100}%` }),
};

/** What a tab shows. It comes from the side you went to, and the one before it leaves on the other. */
function Page({ id, by, way, children }: { id: string; by: string; way: number; children: ReactNode }) {
  const here = useIsPresent();

  return (
    <motion.div
      id={here ? id : undefined}
      role={here ? 'tabpanel' : undefined}
      aria-labelledby={here ? by : undefined}
      tabIndex={here ? 0 : -1}
      inert={!here}
      data-now={here || undefined}
      custom={way}
      variants={SIDE}
      initial="from"
      animate="here"
      exit="to"
      transition={settle}
    >
      {children}
    </motion.div>
  );
}
