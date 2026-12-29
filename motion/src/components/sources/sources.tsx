import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { createPen, rowsOf, type Stroke } from '../../foundation/pen';
import { travel } from '../../foundation/point';
import { corner, glide, snap } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { hostOf, webLink } from '../../foundation/link';
import { claimOf } from './claim';
import './sources.css';

export type Source = {
  id: string;
  title: string;
  url: string;
  /** The words on that page that say it. Only pass words that are really there. */
  quote?: string;
  /** "Nature". Without it, the address of the page. */
  site?: string;
  /** "March 2024", as you want it to read. */
  date?: string;
  /** The page can no longer be opened. */
  gone?: boolean;
};

export type SourcesProps = {
  /** In the order of their numbers: the first one is 1. */
  sources: Source[];
  /** The answer, with a `Cite` after the words that a source is for. */
  children: ReactNode;
  /** The AI is still looking. More sources may come. */
  finding?: boolean;
  /** A source was opened in the text. */
  onOpen?: (source: Source) => void;
};

type Rect = { x: number; y: number; w: number; h: number };
type Here = { key: string; id: string; el: HTMLElement };

type Shared = {
  numbers: Map<string, number>;
  sources: Source[];
  finding: boolean;
  hole: string | null;
  shown: string | null;
  press: (h: Here) => void;
  point: (h: Here | null) => void;
};

const Context = createContext<Shared | null>(null);
const CITE = '.pkm-ref-cite';
const EDGE = 12;
const WIDE = 392;
const FOOT = 52;
const right = (element: Element) => getComputedStyle(element).direction === 'rtl';

/** A number in the text. Put it after the words it is for, or put those words inside it. */
export function Cite({
  ids,
  children,
}: {
  /** The `id` of a source, or several. */
  ids: string | string[];
  children?: ReactNode;
}) {
  const list = typeof ids === 'string' ? [ids] : ids;

  return (
    <span className="pkm-ref-cite">
      {children !== undefined && <span data-words>{children}</span>}
      <span className="pkm-ref-ns">
        {'\u2060'}
        {list.map((id) => (
          <Number key={id} id={id} />
        ))}
      </span>
    </span>
  );
}

function Number({ id }: { id: string }) {
  const shared = useContext(Context);
  if (!shared) throw new Error('<Cite> has to be inside <Sources>.');
  const key = useId();
  const number = shared.numbers.get(id);
  const source = number ? shared.sources[number - 1] : undefined;
  const me = (item: { currentTarget: HTMLElement }) => ({ key, id, el: item.currentTarget });

  return (
    <button
      type="button"
      className="pkm-ref-n"
      data-key={key}
      data-id={id}
      data-hole={shared.hole === key || undefined}
      data-none={!source || undefined}
      data-gone={source?.gone || undefined}
      data-wait={(!source && shared.finding) || undefined}
      aria-expanded={shared.shown === key}
      aria-label={
        source
          ? `Source ${number}: ${source.title}${source.gone ? ', no longer there' : ''}`
          : shared.finding
            ? 'Source, still looking'
            : 'Source not found'
      }
      onClick={(event) => shared.press(me(event))}
      onPointerEnter={(event) => event.pointerType === 'mouse' && shared.point(me(event))}
      onPointerLeave={() => shared.point(null)}
      onFocus={(event) => event.currentTarget.matches(':focus-visible') && shared.point(me(event))}
      onBlur={() => shared.point(null)}
    >
      <Digit n={number} />
    </button>
  );
}

const Digit = ({ n }: { n?: number }) =>
  n ? <Figures value={n} size={14} weight={1.5} /> : <i className="pkm-ref-dot" />;

export function Sources({ sources, children, finding = false, onOpen }: SourcesProps) {
  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const pen = useRef<ReturnType<typeof createPen>>(null);
  const id = useId();
  const numbers = useMemo(() => new Map(sources.map((source, i) => [source.id, i + 1])), [sources]);

  const [here, setHere] = useState<(Here & { at: number; of: number; dir: number; from?: Rect }) | null>(
    null,
  );

  const [leaving, setLeaving] = useState(false);
  const [near, setNear] = useState<Here | null>(null);
  const [list, setList] = useState(false);
  const [row, setRow] = useState<string | null>(null);
  const all = () => [...text.current!.querySelectorAll<HTMLElement>('.pkm-ref-n')];

  const inside = (element: Element): Rect => {
    const rect = root.current!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return { x: box.left - rect.left, y: box.top - rect.top, w: box.width, h: box.height };
  };

  /* One card for all numbers. It grows out of the number, moves on to the next one, and goes back into the
     last. */
  const go = useCallback(
    (otherHere: Here, from?: Rect) => {
      const els = all();
      const at = els.indexOf(otherHere.el);
      setLeaving(false);
      setList(false);
      setNear(null);

      setHere((previous) => ({
        ...otherHere,
        at,
        of: els.length,
        dir: previous ? Math.sign(at - previous.at) || 1 : 0,
        from: previous ? previous.from : from,
      }));

      const source = sources.find((candidate) => candidate.id === otherHere.id);
      if (source) onOpen?.(source);
      requestAnimationFrame(() => card.current?.focus({ preventScroll: true }));
    },
    [sources, onOpen],
  );

  const close = useCallback(
    (back = true) => {
      if (back && card.current?.contains(document.activeElement)) here?.el.focus({ preventScroll: true });
      setNear(null);
      setLeaving(true);
    },
    [here],
  );

  const press = useCallback(
    (otherHere: Here) => (here?.key === otherHere.key && !leaving ? close() : go(otherHere)),
    [here, leaving, go, close],
  );

  const step = (d: number) => {
    const els = all();
    const at = here!.el.isConnected ? els.indexOf(here!.el) : here!.at;
    const element = els[(at + d + els.length) % els.length];
    if (!element) return;
    const item = { key: element.dataset.key!, id: element.dataset.id!, el: element };
    go(item);
    setHere((previous) => previous && { ...previous, dir: d });
  };

  const goTo = (sid: string, from: HTMLElement) => {
    const element = all().find((target) => target.dataset.id === sid);
    if (element) go({ key: element.dataset.key!, id: sid, el: element }, inside(from));
  };

  useEffect(() => {
    if (!here || leaving) return;

    const away = (event: PointerEvent) => {
      const element = event.target as Element;

      if (
        !card.current?.contains(element) &&
        !(element.closest?.('.pkm-ref-n') && text.current?.contains(element))
      )
        close(false);
    };

    addEventListener('pointerdown', away);
    return () => removeEventListener('pointerdown', away);
  }, [here, leaving, close]);

  /* The text changed, and the number that this card belongs to is gone. */
  useEffect(() => {
    if (!here) return;

    const observer = new MutationObserver(() => {
      if (here.el.isConnected) return;
      setHere(null);
      setLeaving(false);
    });

    observer.observe(text.current!, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [here]);

  /* The pen shows which words a source is for. The line runs out of the number, and back into it. */
  const draw = useCallback(
    (jump = false) => {
      const box = root.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      const rtl = right(box);
      const strokes: Stroke[] = [];

      const add = (element: HTMLElement, look: Stroke['look']) => {
        const cite = element.closest<HTMLElement>(CITE);
        const range = cite && claimOf(cite, CITE);
        if (!range) return;
        const key = 'c' + cite!.querySelector<HTMLElement>('.pkm-ref-n')!.dataset.key;
        if (strokes.some((stroke) => stroke.id === key)) return;
        const rows = rowsOf([range], box, 1);
        if (!rows.length) return;
        const bounds = cite!.querySelector('.pkm-ref-n')!.getBoundingClientRect();
        const last = rows.at(-1)!;

        if (Math.abs(bounds.top - rect.top + bounds.height - last.y) < 14) {
          if (rtl) last.a = Math.min(last.a, bounds.right - rect.left + 1);
          else last.b = Math.max(last.b, bounds.left - rect.left - 1);
        }

        strokes.push({ id: key, look, rows, back: true });
      };

      if (here && !leaving && here.el.isConnected) add(here.el, 'under');
      if (near?.el.isConnected && !(here && !leaving)) add(near.el, 'soft');
      if (row && list)
        all()
          .filter((element) => element.dataset.id === row)
          .forEach((element) => add(element, 'soft'));

      pen.current?.set(strokes, { rtl, jump });
    },
    [here, leaving, near, row, list],
  );

  useIsoLayoutEffect(() => {
    pen.current = createPen(svg.current!, 'pkm-ref-pen');
    return () => pen.current?.end();
  }, []);

  useIsoLayoutEffect(() => draw(), [draw]);
  const [turn, setTurn] = useState(0);
  const redraw = useRef(draw);

  useInsertionEffect(() => {
    redraw.current = draw;
  });

  useEffect(() => {
    let first = true;

    const resizeObserver = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }

      if (!root.current) return;
      redraw.current(true);
      setTurn((previous) => previous + 1);
    });

    resizeObserver.observe(text.current!);
    return () => resizeObserver.disconnect();
  }, []);

  const shared = useMemo<Shared>(
    () => ({
      numbers,
      sources,
      finding,
      hole: here?.key ?? null,
      shown: here && !leaving ? here.key : null,
      press,
      point: setNear,
    }),
    [numbers, sources, finding, here, leaving, press],
  );

  return (
    <MotionConfig reducedMotion="user">
      <Context.Provider value={shared}>
        <div ref={root} className="pkm-ref">
          <svg ref={svg} className="pkm-ref-lines" aria-hidden="true" />
          <div ref={text} className="pkm-ref-text">
            {children}
          </div>
          <All
            {...{ sources, finding, id }}
            open={list}
            onOpen={(next) => {
              if (next) {
                setNear(null);
                if (here) setLeaving(true);
              }

              setList(next);
              setRow(null);
            }}
            onRow={setRow}
            uses={(sid) => (text.current ? all().filter((element) => element.dataset.id === sid).length : 0)}
            onGo={goTo}
          />
          {here && (
            <Card
              key="card"
              ref={card}
              here={here}
              turn={turn}
              leaving={leaving}
              n={numbers.get(here.id)}
              source={sources.find((source) => source.id === here.id)}
              finding={finding}
              inside={inside}
              onStep={step}
              onClose={close}
              onGone={() => {
                setHere(null);
                setLeaving(false);
              }}
            />
          )}
        </div>
      </Context.Provider>
    </MotionConfig>
  );
}

/** What the number becomes. */
function Card({
  here,
  turn,
  leaving,
  n,
  source,
  finding,
  inside,
  onStep,
  onClose,
  onGone,
  ref,
}: {
  here: Here & { at: number; of: number; dir: number; from?: Rect };
  turn: number;
  leaving: boolean;
  n?: number;
  source?: Source;
  finding: boolean;
  inside: (el: Element) => Rect;
  onStep: (d: number) => void;
  onClose: (back?: boolean) => void;
  onGone: () => void;
  ref: React.RefObject<HTMLDivElement | null>;
}) {
  const calm = useReducedMotion();
  const inner = useRef<HTMLDivElement>(null);
  const [high, setHigh] = useState(0);
  const [spot, setSpot] = useState<(Rect & { rtl: boolean; jump?: boolean }) | null>(null);
  const num = () => inside(here.el);
  const [start] = useState(() => here.from ?? num());
  const up = useRef<{ key: string; up: boolean } | null>(null);
  const lastTurn = useRef(turn);

  useIsoLayoutEffect(() => {
    const element = inner.current!.querySelector<HTMLElement>(`[data-body="${here.key}"]`);
    if (!element) return;
    const look = () => setHigh(element.offsetHeight + FOOT);
    look();
    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [here.key]);

  /* Under its number. The page moves up a little if it has to; only where it cannot, the card goes above the words. */
  useIsoLayoutEffect(() => {
    if (!high) return;
    const rect = num();
    const box = ref.current!.offsetParent as HTMLElement;
    const full = box.clientWidth;
    const w = Math.min(WIDE, full);
    const rtl = right(box);
    const mid = rect.x + rect.w / 2;
    const x = Math.max(0, Math.min(full - w, rtl ? mid - w + 30 : mid - 30));
    const seen = here.el.getBoundingClientRect();
    const out = seen.top < 0 || seen.bottom > innerHeight;
    const page = document.documentElement;
    const need = seen.bottom + 10 + high + EDGE - innerHeight;
    const bar = (parseFloat(getComputedStyle(page).scrollPaddingTop) || 0) + EDGE;
    const claim = claimOf(here.el.closest<HTMLElement>(CITE)!, CITE)?.getClientRects()[0];
    const above = Math.min(seen.top, claim?.top ?? seen.top) - 6 - high;

    if (up.current?.key !== here.key)
      up.current = {
        key: here.key,
        up: !out && need > 0 && need > page.scrollHeight - innerHeight - scrollY && above > bar,
      };

    setSpot({
      rtl,
      x,
      y: up.current.up ? rect.y - seen.top + above : rect.y + rect.h + 10,
      w,
      h: high,
      jump: lastTurn.current !== turn,
    });

    lastTurn.current = turn;
    const smooth = calm ? 'auto' : 'smooth';

    if (out && !leaving) here.el.scrollIntoView({ block: 'center', behavior: smooth });
    else if (!leaving && !up.current.up && need > 0)
      scrollBy({ top: Math.min(need, Math.max(0, seen.top - bar)), behavior: smooth });
  }, [here.key, high, turn]);

  const open = !leaving && !!spot;
  const first = useRef(true);

  useIsoLayoutEffect(() => {
    if (!spot && !leaving) return;
    const box = inner.current!;
    const w = box.offsetWidth;
    const rtl = right(box);

    travel(box.querySelectorAll<HTMLElement>('[data-i]'), box, { x: rtl ? w - 30 : 30, y: 30 }, open, {
      delay: first.current ? 0.02 : 0,
    });

    first.current = false;
  }, [open, !!spot]);

  const to = open ? spot! : leaving ? num() : start;
  const still = calm || (open && spot!.jump);

  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (here.of > 1 && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      onStep((event.key === 'ArrowRight') === right(ref.current!) ? -1 : 1);
    }
  };

  const link = source && !source.gone ? webLink(source.url) : undefined;

  const name = source
    ? `Source ${n}: ${source.title}`
    : finding
      ? 'Still looking for this source'
      : 'Source not found';

  return (
    <motion.div
      ref={ref}
      className="pkm-ref-card"
      role="group"
      aria-label={name}
      tabIndex={-1}
      inert={leaving}
      data-open={open || undefined}
      initial={{
        left: start.x,
        top: start.y,
        width: start.w,
        height: start.h,
        borderRadius: corner(here.from ? 20 : 10),
      }}
      animate={{ left: to.x, top: to.y, width: to.w, height: to.h, borderRadius: corner(open ? 24 : 10) }}
      transition={still ? { duration: 0 } : glide}
      onAnimationComplete={() => {
        if (leaving) onGone();
      }}
      onKeyDown={keys}
      onBlur={(event) => {
        const element = event.relatedTarget as Element | null;

        if (element && !event.currentTarget.contains(element) && !element.closest('.pkm-ref-n'))
          onClose(false);
      }}
    >
      <motion.span
        className="pkm-ref-badge"
        data-none={!source || undefined}
        data-gone={source?.gone || undefined}
        initial={false}
        animate={{
          [spot?.rtl ? 'right' : 'left']: open ? 20 : 0,
          top: open ? 20 : 0,
        }}
        transition={still ? { duration: 0 } : glide}
      >
        <Digit n={n} />
      </motion.span>
      <div ref={inner} className="pkm-ref-in" style={{ width: spot?.w ?? WIDE, height: spot?.h }}>
        <AnimatePresence initial={false} custom={here.dir}>
          <motion.div
            key={here.key}
            data-body={here.key}
            className="pkm-ref-body"
            custom={here.dir}
            variants={{
              in: (d: number) => ({ x: d * (spot?.w ?? WIDE) }),
              on: { x: 0 },
              out: (d: number) => ({ x: d * -(spot?.w ?? WIDE) }),
            }}
            initial="in"
            animate="on"
            exit="out"
            transition={glide}
          >
            {source ? (
              <>
                <div data-i>
                  <strong>{source.title}</strong>
                  <small>
                    {source.site ?? hostOf(source.url)}
                    {source.date && <> · {source.date}</>}
                  </small>
                </div>
                {source.quote && (
                  <blockquote data-i cite={webLink(source.url)}>
                    {source.quote}
                  </blockquote>
                )}
                {source.gone && (
                  <p data-i className="pkm-ref-sad">
                    This page can’t be opened any more.
                  </p>
                )}
              </>
            ) : (
              <div data-i>
                <strong>{finding ? 'Still looking' : 'No source for this'}</strong>
                <small>
                  {finding
                    ? 'The page will show here once it is found.'
                    : 'The answer names a source that is not in the list. Check this one yourself.'}
                </small>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="pkm-ref-foot">
          {here.of > 1 && (
            <>
              <button
                type="button"
                data-i
                className="pkm-ref-round"
                aria-label="Source before"
                onClick={() => onStep(-1)}
              >
                <Ink shape="left" size={18} weight={1.6} />
              </button>
              <span data-i className="pkm-ref-at">
                <Figures value={here.at + 1} size={14} weight={1.4} /> of {here.of}
              </span>
              <button
                type="button"
                data-i
                className="pkm-ref-round"
                aria-label="Next source"
                onClick={() => onStep(1)}
              >
                <Ink shape="right" size={18} weight={1.6} />
              </button>
            </>
          )}
          {link && (
            <a data-i className="pkm-ref-link" href={link} target="_blank" rel="noreferrer">
              Open page
              <Ink shape="up" size={18} weight={1.6} />
            </a>
          )}
        </div>
      </div>
      <span className="pkm-sr" role="status">
        {open ? name : ''}
      </span>
    </motion.div>
  );
}

/** All of them, folded into one point at the end of the answer. */
function All({
  sources,
  finding,
  id,
  open,
  onOpen,
  onRow,
  uses,
  onGo,
}: {
  sources: Source[];
  finding: boolean;
  id: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  onRow: (id: string | null) => void;
  uses: (id: string) => number;
  onGo: (id: string, from: HTMLElement) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const rows = useRef<HTMLUListElement>(null);
  const [size, setSize] = useState({ head: 0, full: 0, rows: 0 });
  const count = sources.length;
  const calm = useReducedMotion();

  const words = finding
    ? count
      ? 'found so far'
      : 'Looking for sources'
    : count === 1
      ? 'source'
      : count
        ? 'sources'
        : 'No sources';

  const was = useRef(false);

  useIsoLayoutEffect(() => {
    const look = () => {
      if (!head.current || !rows.current) return;

      setSize({
        head: head.current.offsetWidth,
        full: box.current!.parentElement!.clientWidth,
        rows: rows.current.offsetHeight,
      });
    };

    look();
    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(head.current!);
    resizeObserver.observe(rows.current!);
    resizeObserver.observe(box.current!.parentElement!);
    return () => resizeObserver.disconnect();
  }, []);

  useIsoLayoutEffect(() => {
    const element = box.current!;
    const rtl = right(element);

    travel(
      rows.current!.querySelectorAll<HTMLElement>('[data-i]'),
      element,
      { x: rtl ? element.clientWidth - 24 : 24, y: 24 },
      open,
      { still: !was.current && !open },
    );

    was.current = true;
  }, [open, count]);

  const shut = () => {
    onOpen(false);
    head.current?.focus({ preventScroll: true });
  };

  const go = (source: Source) => (event: MouseEvent<HTMLElement>) => onGo(source.id, event.currentTarget);

  return (
    <div
      className="pkm-ref-end"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          shut();
        }
      }}
    >
      <motion.div
        ref={box}
        className="pkm-ref-all"
        data-open={open || undefined}
        initial={false}
        animate={{
          width: open ? size.full || '100%' : size.head || 'auto',
          height: open ? 48 + size.rows : 48,
        }}
        transition={calm || !size.head ? { duration: 0 } : glide}
      >
        <button
          ref={head}
          type="button"
          className="pkm-ref-head"
          aria-expanded={open}
          aria-controls={id}
          aria-label={(count ? count + ' ' : '') + words}
          disabled={!count}
          onClick={() => onOpen(!open)}
        >
          <span className="pkm-ref-count" data-finding={finding || undefined} data-none={!count || undefined}>
            {count ? (
              <Figures value={count} size={15} weight={1.6} />
            ) : finding ? null : (
              <Ink shape="cross" size={14} weight={1.6} />
            )}
            {finding && (
              <svg viewBox="0 0 28 28" aria-hidden="true">
                <circle cx="14" cy="14" r="13" pathLength="100" />
              </svg>
            )}
          </span>
          <Fit text={words} />
          <motion.span
            className="pkm-ref-turn"
            initial={false}
            animate={{ rotate: open ? -90 : 90 }}
            transition={snap}
          >
            {!!count && <Ink shape="right" size={16} weight={1.5} />}
          </motion.span>
        </button>
        <ul ref={rows} id={id} className="pkm-ref-rows" inert={!open} onPointerLeave={() => onRow(null)}>
          {sources.map((source, i) => {
            const used = open ? uses(source.id) : 0;
            const url = source.gone ? undefined : webLink(source.url);

            const what = (
              <>
                <span className="pkm-ref-badge" data-gone={source.gone || undefined}>
                  <Digit n={i + 1} />
                </span>
                <span>
                  <strong>{source.title}</strong>
                  <small>
                    {source.site ?? hostOf(source.url)} ·{' '}
                    {source.gone
                      ? 'no longer there'
                      : used
                        ? used === 1
                          ? 'used once'
                          : `used ${used} times`
                        : 'read, not used'}
                  </small>
                </span>
              </>
            );

            return (
              <li
                key={source.id}
                data-i
                onPointerEnter={(event) => event.pointerType === 'mouse' && onRow(source.id)}
                onFocus={() => onRow(source.id)}
                onBlur={() => onRow(null)}
              >
                {used ? (
                  <button type="button" className="pkm-ref-row" onClick={go(source)}>
                    {what}
                  </button>
                ) : (
                  <span className="pkm-ref-row">{what}</span>
                )}
                {url && (
                  <a
                    className="pkm-ref-round"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${source.title}`}
                  >
                    <Ink shape="up" size={18} weight={1.6} />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </motion.div>
      <span className="pkm-sr" role="status">
        {finding ? 'Looking for sources' : ''}
      </span>
    </div>
  );
}
