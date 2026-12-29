import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { motion } from 'motion/react';
import { clamp, cx, say, useAlive, useCalm } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { safeLink } from '../../foundation/link';
import { feel, glide, spring } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import './ribbon.css';

export type RibbonStop = {
  label: string;
  /** Its heading has this id. */
  id: string;
};

export type RibbonProps = {
  /** What is read. */
  of: RefObject<HTMLElement | null>;
  /** The parts of it, for the table of contents. */
  stops?: RibbonStop[];
  /** How many minutes it takes. Then the end of the ribbon says how many are left. */
  minutes?: number;
  /** How far it is from the top of the window, in pixels, such as the height of your navigation. */
  top?: number;
  /** How much has been read, from 0 to 1. It is told when somebody stops scrolling, so that you can keep it. */
  onRead?: (part: number) => void;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = {
  begin: 'The beginning',
  open: 'Contents, {part} percent read',
  contents: 'Contents',
  left: '{n} min left',
  last: 'Nearly there',
  done: 'Read',
};

const KNOTS = 15;
const WIDE = 14;

/**
 * The ribbon of a book. It hangs into the page as far as you have read, and swings when you scroll or
 * touch it.
 */
export function Ribbon({ of, stops = [], minutes, top = 0, onRead, labels, className }: RibbonProps) {
  const id = useId();
  const text = { ...LABELS, ...labels };
  const all = stops.length ? [{ label: text.begin, id: '' }, ...stops] : [];
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<SVGPathElement>(null);
  const seam = useRef<SVGPathElement>(null);
  const shade = useRef<SVGGElement>(null);
  const tail = useRef<HTMLSpanElement>(null);
  const calm = useCalm();
  const alive = useAlive();
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState(0);
  /** Where each part begins, from 0 to 1. */
  const [places, setPlaces] = useState<number[]>([]);
  const [long, setLong] = useState(420);
  const wake = useRef<() => void>(() => {});
  const now = useRef({ goal: 34, calm, onRead });
  const strip = useRef({
    x: new Float32Array(KNOTS),
    v: new Float32Array(KNOTS),
    long: 0,
    speed: 0,
  });

  /* The names stand as far from each other as the parts are long, but never on each other. */
  const rows = places.reduce<number[]>(
    (list, place, i) => [...list, i ? list[i - 1] + 34 + (place - places[i - 1]) * 130 : 16],
    [],
  );
  const foot = rows.length ? rows.at(-1)! + 40 + (1 - places.at(-1)!) * 130 : 0;

  /** How long it is when the contents are open: its end is beside the part that you are in. */
  const along = (read: number) => {
    const i = Math.max(
      0,
      places.findLastIndex((place) => place <= read),
    );
    const [from, to] = [places[i], places[i + 1] ?? 1];
    const [a, b] = [rows[i] + 18, rows[i + 1] === undefined ? foot - 14 : rows[i + 1] + 4];
    return a + (to > from ? (read - from) / (to - from) : 1) * (b - a);
  };

  const length = open && rows.length ? along(part) : 34 + part * (long - 34);

  useIsoLayoutEffect(() => {
    now.current = { ...now.current, goal: length, calm, onRead };
    wake.current();
  });

  const key = stops.map((stop) => stop.id).join('|');

  /* How far it is, and where the parts are. */
  useEffect(() => {
    let timer = 0;
    let told = -1;
    let lastTop: number | null = null;

    const read = () => {
      const element = of.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const room = Math.max(1, rect.height - innerHeight + top);
      const next = clamp((top - rect.top) / room, 0, 1);
      const moved = lastTop === null ? 0 : rect.top - lastTop;
      lastTop = rect.top;
      setPart(Math.round(next * 200) / 200);

      /* The page goes by, and takes the end of it along a little. */
      if (moved && !now.current.calm) {
        const push = clamp(moved, -60, 60) * 3.2;
        for (let i = 1; i < KNOTS; i++) strip.current.v[i] += push * (i / KNOTS) * (i % 5 < 3 ? 1 : 0.4);
      }

      clearTimeout(timer);

      timer = window.setTimeout(() => {
        if (told >= 0 && Math.abs(next - told) > 0.004) now.current.onRead?.(next);
        told = next;
      }, 400);

      wake.current();
    };

    const measure = () => {
      const element = of.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const room = Math.max(1, rect.height - innerHeight + top);

      let last = 0;

      setPlaces(
        ('|' + key).split('|').map((one) => {
          const heading = one ? element.ownerDocument.getElementById(one) : null;
          const place = heading ? (heading.getBoundingClientRect().top - rect.top - 90) / room : 0;
          return (last = clamp(place, last, 1));
        }),
      );

      setLong(clamp((innerHeight - top) * 0.62, 180, 560));
      read();
    };

    measure();
    const watch = new ResizeObserver(measure);
    if (of.current) watch.observe(of.current);
    addEventListener('resize', measure);
    addEventListener('scroll', read, { passive: true, capture: true });

    return () => {
      clearTimeout(timer);
      watch.disconnect();
      removeEventListener('resize', measure);
      removeEventListener('scroll', read, { capture: true });
    };
  }, [of, top, key]);

  useEffect(() => {
    const eye = createEye(root.current!);
    let last = 0;
    let runs = false;

    const paint = () => {
      const { x, long: far } = strip.current;
      const step = far / (KNOTS - 1);
      const left: string[] = [];
      const right: string[] = [];
      const point = (i: number) => {
        const lean = (x[Math.min(KNOTS - 1, i + 1)] - x[Math.max(0, i - 1)]) / (step * 2 || 1);
        /* Where it leans, it shows a little of its side. */
        const wide = (WIDE / 2) * (1 - Math.min(0.42, Math.abs(lean) * 0.9));
        return { lean, a: x[i] - wide, b: x[i] + wide, y: i * step };
      };

      for (let i = 0; i < KNOTS; i++) {
        const { a, b, y, lean } = point(i);
        left.push(`${a.toFixed(1)} ${y.toFixed(1)}`);
        right.push(`${b.toFixed(1)} ${y.toFixed(1)}`);

        /* What leans away from the light is darker. */
        if (i) {
          const before = point(i - 1);
          const dark = shade.current!.children[i - 1];
          dark.setAttribute(
            'd',
            `M${before.a.toFixed(1)} ${before.y.toFixed(1)}L${before.b.toFixed(1)} ${before.y.toFixed(1)}L${b.toFixed(1)} ${y.toFixed(1)}L${a.toFixed(1)} ${y.toFixed(1)}Z`,
          );
          dark.setAttribute('opacity', clamp(lean * 0.55, 0, 0.26).toFixed(3));
        }
      }

      const end = x[KNOTS - 1];
      const d = `M${left.join('L')}L${(end - WIDE / 2).toFixed(1)} ${(far + 11).toFixed(1)}L${end.toFixed(1)} ${(far + 4).toFixed(1)}L${(end + WIDE / 2).toFixed(1)} ${(far + 11).toFixed(1)}L${right.reverse().join('L')}Z`;
      body.current!.setAttribute('d', d);
      const inside = (list: string[], by: number) =>
        'M' +
        list
          .map((dot) => dot.split(' '))
          .map(([a, b]) => `${(+a + by).toFixed(1)} ${b}`)
          .join('L');
      seam.current!.setAttribute('d', inside(left, 2) + inside(right, -2));
      tail.current!.style.transform = `translate(${end.toFixed(1)}px, ${(far + 18).toFixed(1)}px)`;
    };

    const frame = (ms: number) => {
      const s = strip.current;
      const { goal, calm: quiet } = now.current;
      let dt = last ? Math.min(0.04, (ms - last) / 1000) * feel().pace : 0.016;
      last = ms;

      if (quiet) {
        s.long = goal;
        s.speed = 0;
        s.x.fill(0);
        s.v.fill(0);
        paint();
        runs = false;
        return;
      }

      for (; dt > 1e-6; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        s.speed += ((goal - s.long) * 90 - s.speed * 17) * h;
        s.long += s.speed * h;

        for (let i = 1; i < KNOTS; i++) {
          const above = s.x[i - 1];
          const under = i < KNOTS - 1 ? s.x[i + 1] : s.x[i];
          /* What hangs under a place pulls it straight: near the end there is not much of that. */
          const weight = 1 - (i - 0.5) / KNOTS;
          const force = (above - s.x[i]) * (weight + 1 / KNOTS) + (under - s.x[i]) * weight;
          s.v[i] += (force * 2600 - s.v[i] * 2.1 - s.x[i] * 9) * h;
        }

        for (let i = 1; i < KNOTS; i++) s.x[i] = clamp(s.x[i] + s.v[i] * h, -64, 64);
      }

      paint();
      let most2 = Math.abs(s.speed) + Math.abs(goal - s.long) * 4;
      for (let i = 1; i < KNOTS; i++) most2 = Math.max(most2, Math.abs(s.v[i]) * 0.3, Math.abs(s.x[i]) * 4);

      if (most2 < 1.2) {
        runs = false;
        last = 0;
        return;
      }

      eye.next(frame);
    };

    wake.current = () => {
      if (runs) return;
      runs = true;
      last = 0;
      eye.next(frame);
    };

    wake.current();

    return () => {
      wake.current = () => {};
      eye.end();
    };
  }, []);

  /** A hand goes through it. */
  const touch = useCallback((event: React.PointerEvent) => {
    if (now.current.calm || event.pointerType === 'touch') return;
    const s = strip.current;
    const rect = root.current!.getBoundingClientRect();
    const at = ((event.clientY - rect.top) / Math.max(1, s.long)) * (KNOTS - 1);
    for (let i = 1; i < KNOTS; i++)
      s.v[i] += clamp(event.movementX, -30, 30) * 16 * Math.exp(-(((i - at) / 2.4) ** 2));
    wake.current();
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const press = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    root.current!.querySelector('button')!.focus();
  };

  const left = minutes === undefined ? null : Math.ceil(minutes * (1 - part));
  const word =
    part >= 0.995
      ? text.done
      : left === null
        ? ''
        : left <= 1 && part > 0.8
          ? text.last
          : say(text.left, { n: Math.max(1, left) });
  const here = places.findLastIndex((place) => place <= part);

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-ribbon', className)}
      data-open={open || undefined}
      style={{ top, height: long + 40 }}
      onKeyDown={press}
    >
      <button
        type="button"
        aria-expanded={stops.length ? open : undefined}
        aria-controls={stops.length ? id : undefined}
        aria-label={say(text.open, { part: Math.round(part * 100) })}
        disabled={!stops.length}
        style={{ height: length + 20 }}
        onClick={() => setOpen(!open)}
        onPointerMove={touch}
      />
      {stops.length > 0 && (
        <motion.nav
          id={id}
          className="pkm-plane"
          aria-label={text.contents}
          inert={!open}
          initial={false}
          animate={
            open
              ? { clipPath: 'inset(-40px -40px -60px -40px round 22px)', opacity: 1 }
              : {
                  clipPath: `inset(${Math.round(Math.min(34 + part * (long - 34), foot - 20))}px 14px 4px calc(100% - 28px) round 14px)`,
                  opacity: 0,
                }
          }
          transition={
            calm || !alive
              ? { duration: 0 }
              : open
                ? { ...glide, opacity: { duration: 0.12 } }
                : { ...spring(520, 46), opacity: { duration: 0.14, delay: 0.12 } }
          }
          style={{ height: foot }}
        >
          <ol>
            {all.map((stop, i) => (
              <motion.li
                key={stop.id}
                initial={false}
                animate={open ? { x: 0, opacity: 1 } : { x: 'var(--_in)', opacity: 0 }}
                transition={calm ? { duration: 0 } : { ...glide, delay: open ? 0.03 + i * 0.028 : 0 }}
                style={{ top: rows[i] ?? 34 * i }}
              >
                <a
                  href={safeLink('#' + stop.id)}
                  aria-current={i === here ? 'location' : undefined}
                  data-read={i < here || undefined}
                  onClick={(event) => {
                    setOpen(false);
                    if (stop.id) return;
                    event.preventDefault();
                    const at = of.current!.getBoundingClientRect().top - top - 90;
                    scrollBy({ top: at, behavior: calm ? 'auto' : 'smooth' });
                  }}
                >
                  {stop.label}
                </a>
              </motion.li>
            ))}
          </ol>
        </motion.nav>
      )}
      <svg aria-hidden="true" width="1" height="1">
        <path ref={body} className="pkm-ribbon-body" />
        <g ref={shade}>
          {Array.from({ length: KNOTS - 1 }, (_, i) => (
            <path key={i} />
          ))}
        </g>
        <path ref={seam} className="pkm-ribbon-seam" />
      </svg>
      <span ref={tail} className="pkm-ribbon-tail" aria-hidden="true">
        {word && (
          <span data-off={open || undefined}>
            <Written text={word} />
          </span>
        )}
      </span>
    </div>
  );
}
