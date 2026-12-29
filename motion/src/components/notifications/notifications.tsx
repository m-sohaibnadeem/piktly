import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion, type PanInfo } from 'motion/react';
import { useIsoLayoutEffect, useNow } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { glide, snap } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { safeLink } from '../../foundation/link';
import { Bell, type BellHandle } from './bell';
import { iconOf, keepsOf, lastsOf, notify, type Note, type Notifier } from './store';
import './notifications.css';

const WORDS = {
  title: 'Notifications',
  unread: (count: number) => `${count} new`,
  clear: 'Clear all',
  undo: 'Undo',
  empty: 'Nothing new',
  emptyText: 'What happens comes out of this bell.',
  dismiss: (title: string) => `Dismiss: ${title}`,
  remove: (title: string) => `Remove: ${title}`,
  now: 'now',
  times: (count: number) => `${count}×`,
};

export type NotificationWords = typeof WORDS;

export type NotificationsProps = {
  /** Your own from `createNotifier()`, if one bell for the whole app isn't enough. */
  notifier?: Notifier;
  locale?: string;
  words?: Partial<NotificationWords>;
  className?: string;
};

const NONE: Note[] = [];
const BAR = 48;
const TALLEST = 420;

/** How long ago, in as few letters as it takes. */
function ago(ms: number, locale: string, now: string) {
  const minutes = Math.floor(ms / 6e4);
  if (minutes < 1) return now;

  const [amount, unit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 1440
        ? [Math.floor(minutes / 60), 'hour']
        : [Math.floor(minutes / 1440), 'day'];

  return new Intl.NumberFormat(locale, { style: 'unit', unit: unit as string, unitDisplay: 'narrow' }).format(
    amount as number,
  );
}

/**
 * The time a note has left: a line that runs out towards the bell. It waits while `hold`, and this line is
 * the clock itself, not a picture of one.
 */
function Fuse({
  lasts,
  turn,
  hold,
  onEnd,
}: {
  lasts: number;
  turn: number;
  hold: boolean;
  onEnd: () => void;
}) {
  const line = useRef<HTMLSpanElement>(null);
  const left = useRef(lasts);
  const end = useRef(onEnd);

  useEffect(() => {
    end.current = onEnd;
  });

  useIsoLayoutEffect(() => {
    left.current = lasts;
  }, [lasts, turn]);

  useEffect(() => {
    if (hold) return;
    const from = performance.now();
    const had = left.current;
    const fuse = line.current!;

    const run = fuse.animate([{ transform: `scaleX(${had / lasts})` }, { transform: 'scaleX(0)' }], {
      duration: had,
      fill: 'forwards',
    });

    const timer = setTimeout(() => end.current(), had);

    return () => {
      clearTimeout(timer);
      left.current = Math.max(1200, had - (performance.now() - from));
      fuse.style.transform = `scaleX(${left.current / lasts})`;
      run.cancel();
    };
  }, [lasts, turn, hold]);

  return <span ref={line} className="pkm-note-fuse" />;
}

type RowProps = {
  note: Note;
  open: boolean;
  fresh: boolean;
  y: number;
  wide: number;
  bell: { x: number; y: number };
  wait: number;
  time: string;
  hold: boolean;
  W: NotificationWords;
  flung: RefObject<Map<string, number>>;
  onTall: (id: string, h: number) => void;
  onAway: (n: Note, by: 'time' | 'hand') => void;
  onFold: () => void;
};

function Row({
  note,
  open,
  fresh,
  y,
  wide,
  bell,
  wait,
  time,
  hold,
  W,
  flung,
  onTall,
  onAway,
  onFold,
}: RowProps) {
  const refObject = useRef<HTMLLIElement>(null);
  const [over, setOver] = useState(false);
  const calm = !!useReducedMotion();
  const moved = useRef(false);
  const lasts = lastsOf(note);
  const icon = iconOf(note);
  const act = note.action;

  useIsoLayoutEffect(() => {
    const box = refObject.current!;
    const read = () => onTall(note.id, box.offsetHeight);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(box);
    return () => resizeObserver.disconnect();
  }, [note.id, onTall]);

  const swiped = (_: unknown, panInfo: PanInfo) => {
    requestAnimationFrame(() => {
      moved.current = false;
    });

    if (Math.abs(panInfo.offset.x) < 96 && Math.abs(panInfo.velocity.x) < 520) return;

    flung.current.set(
      note.id,
      Math.sign(Math.abs(panInfo.velocity.x) > 200 ? panInfo.velocity.x : panInfo.offset.x),
    );

    onAway(note, 'hand');
  };

  const inside = { x: 0, y: bell.y - 22, scale: 0.1, opacity: 0 };

  const press = () => {
    if (moved.current) return;
    note.onOpen?.();
    onAway(note, 'time');
    onFold();
  };

  const body: ReactNode = (
    <>
      <strong>
        {note.times > 1 && <em>{W.times(note.times)}</em>}
        {note.title}
      </strong>
      {note.text && <span>{note.text}</span>}
    </>
  );

  return (
    <motion.li
      ref={refObject}
      className="pkm-note-row"
      data-note={note.id}
      data-tone={note.tone}
      data-fresh={fresh || undefined}
      style={{ width: wide, transformOrigin: `${bell.x}px 22px` }}
      initial={calm ? false : inside}
      animate={{ x: 0, y, scale: 1, opacity: 1 }}
      exit="out"
      variants={{
        out: () => {
          const to = flung.current.get(note.id);

          return to
            ? {
                x: to * (wide + 40),
                opacity: 0,
                transition: { ...glide, opacity: { duration: 0.16, delay: 0.05 } },
              }
            : { ...inside, transition: { ...glide, opacity: { duration: 0.15, delay: 0.03 } } };
        },
      }}
      transition={
        calm ? { duration: 0 } : { ...glide, delay: wait, opacity: { duration: 0.16, delay: wait + 0.05 } }
      }
      drag="x"
      dragDirectionLock
      dragSnapToOrigin
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      dragTransition={{ bounceStiffness: 420, bounceDamping: 36 }}
      onDragStart={() => {
        moved.current = true;
      }}
      onDragEnd={swiped}
    >
      <button
        type="button"
        data-x
        className="pkm-note-x"
        data-over={over || undefined}
        aria-label={(open && keepsOf(note) ? W.remove : W.dismiss)(note.title)}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setOver(true);
        }}
        onPointerLeave={() => setOver(false)}
        onFocus={(event) => setOver(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setOver(false)}
        onClick={() => {
          if (!moved.current) onAway(note, 'hand');
        }}
      >
        {note.image && <img src={note.image} alt="" draggable={false} />}
        <Ink shape={over ? 'cross' : note.image ? null : icon} size={20} weight={1.6} still />
      </button>
      {safeLink(note.href) ? (
        <a
          className="pkm-note-text"
          href={safeLink(note.href)}
          draggable={false}
          onClick={(event) => {
            if (moved.current) event.preventDefault();
            else press();
          }}
        >
          {body}
        </a>
      ) : note.onOpen ? (
        <button type="button" className="pkm-note-text" onClick={press}>
          {body}
        </button>
      ) : (
        <div className="pkm-note-text">{body}</div>
      )}
      {act && (
        <button
          type="button"
          className="pkm-note-act"
          onClick={() => {
            if (moved.current) return;
            if (act.onClick() !== false) onAway(note, 'time');
          }}
        >
          {act.label}
        </button>
      )}
      <span className="pkm-note-time" data-on={open || undefined}>
        {time}
      </span>
      {note.live && Number.isFinite(lasts) && (
        <Fuse lasts={lasts} turn={note.turn} hold={hold} onEnd={() => onAway(note, 'time')} />
      )}
    </motion.li>
  );
}

/** A bell that everything comes out of and goes back into. Put it where the bell of your app is. */
export function Notifications({ notifier = notify, locale = 'en-US', words, className }: NotificationsProps) {
  const labels = { ...WORDS, ...words };
  const all = useSyncExternalStore(notifier.listen, notifier.read, () => NONE);
  const calm = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [inside, setInside] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [back, setBack] = useState<(() => void) | null>(null);
  const [first, setFirst] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const bell = useRef<BellHandle>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const flungRef = useRef(new Map<string, number>());
  const shut = useRef(0);
  const live = all.filter((note) => note.live);
  const shown = open ? all : live;
  const up = open || live.length > 0;
  const unread = all.filter((note) => !note.read && !note.live).length;
  const clock = useNow(open, 20000);
  const [tall, setTall] = useState<Record<string, number>>({});

  const onTall = useCallback(
    (id: string, h: number) =>
      setTall((previous) => {
        if (previous[id] === h) return previous;
        const known = Object.entries({ ...previous, [id]: h });

        /* What was measured long ago is forgotten. */
        return Object.fromEntries(known.slice(-200));
      }),
    [],
  );

  const [spot, setSpot] = useState({ x: 0, y: 0, vw: 400, vh: 800, end: true, above: false });
  const wide = Math.min(384, spot.vw - 24);
  const empty = open && !all.length;
  const highs = shown.map((note) => tall[note.id] ?? 60);
  const start = open && !spot.above ? BAR : 0;
  const values = highs.map((_, i) => highs.slice(0, i).reduce((sum, high) => sum + high, start));

  const full =
    (empty ? BAR + 64 : highs.reduce((sum, high) => sum + high, open ? BAR : 0)) +
    (open ? 8 : spot.above ? 0 : 3);

  const h = up ? Math.min(open ? TALLEST : spot.vh - 24, spot.vh - 24, full) : 44;
  const cut = open && full > h + 1;

  const look = useCallback((fix: boolean) => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = Math.min(384, vw - 24);

    setSpot((previous) => {
      const point = {
        x: rect.left,
        y: rect.top,
        vw,
        vh,
        end: fix ? previous.end : rect.left + w > vw - 12,
        above: fix ? previous.above : rect.top + TALLEST > vh - 12 && rect.top > vh / 2,
      };

      return point.x === previous.x &&
        point.y === previous.y &&
        point.vw === previous.vw &&
        point.vh === previous.vh &&
        point.end === previous.end &&
        point.above === previous.above
        ? previous
        : point;
    });
  }, []);

  useIsoLayoutEffect(() => {
    look(false);
    setFirst(false);
  }, [look]);

  /* While it is more than a bell it lies above the page, on the place of the bell. */
  useIsoLayoutEffect(() => {
    const element = card.current!;
    clearTimeout(shut.current);

    if (!up) {
      if (!element.hasAttribute('popover')) return;

      shut.current = window.setTimeout(() => {
        const on = element.contains(document.activeElement);
        if (element.matches(':popover-open')) element.hidePopover();
        element.removeAttribute('popover');
        element.removeAttribute('data-top');
        if (on) opener.current?.focus({ preventScroll: true });
      }, 560);

      return () => clearTimeout(shut.current);
    }

    if (element.hasAttribute('popover')) look(true);
    else {
      look(false);

      if (element.showPopover) {
        const on = document.activeElement === opener.current;
        element.setAttribute('popover', 'manual');
        element.setAttribute('data-top', '');
        element.showPopover();
        if (on) opener.current?.focus({ preventScroll: true });
      }
    }

    const pin = () => look(true);
    addEventListener('scroll', pin, true);
    addEventListener('resize', pin);

    return () => {
      removeEventListener('scroll', pin, true);
      removeEventListener('resize', pin);
    };
  }, [up, look]);

  useEffect(() => notifier.onRing((force) => bell.current?.ring(force)), [notifier]);

  useEffect(() => {
    const f = () => setAsleep(document.hidden);
    f();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);

  const show = () => {
    const flung = flungRef.current;
    flung.clear();
    setFresh(new Set(all.filter((note) => !note.read).map((note) => note.id)));
    setBack(null);
    setOpen(true);
    notifier.watch(true);
  };

  const hide = useCallback(
    (focus = false) => {
      setOpen(false);
      notifier.watch(false);
      setBack(null);
      scroller.current?.scrollTo({ top: 0 });
      if (focus) opener.current?.focus({ preventScroll: true });
    },
    [notifier],
  );

  useEffect(() => () => notifier.watch(false), [notifier]);

  useEffect(() => {
    if (!open) return;

    const away = (event: Event) => {
      if (!card.current?.contains(event.target as Node)) hide();
    };

    addEventListener('pointerdown', away, true);
    addEventListener('focusin', away);

    return () => {
      removeEventListener('pointerdown', away, true);
      removeEventListener('focusin', away);
    };
  }, [open, hide]);

  useEffect(() => {
    const flung = flungRef.current;
    for (const id of flung.keys()) if (all.some((note) => note.id === id && note.live)) flung.delete(id);
  }, [all]);

  const onAway = useCallback(
    (note: Note, by: 'time' | 'hand') => {
      const flung = flungRef.current;

      const row = [...card.current!.querySelectorAll<HTMLElement>('[data-note]')].find(
        (element) => element.dataset.note === note.id,
      );

      if (row?.contains(document.activeElement)) {
        const next = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector<HTMLElement>(
          '[data-x]',
        );

        (next ?? opener.current)?.focus({ preventScroll: true });
      }

      if (open && keepsOf(note)) {
        if (by === 'hand') {
          if (!flung.has(note.id)) flung.set(note.id, spot.end ? -1 : 1);
          notifier.remove(note.id);
        }
      } else notifier.away(note.id, by === 'hand' || (row?.matches(':hover, :focus-within') ?? false));
    },
    [open, notifier, spot.end],
  );

  const clear = () => {
    const flung = flungRef.current;

    if (back) {
      back();
      setBack(null);
      return;
    }

    all.forEach((note) => flung.set(note.id, spot.end ? -1 : 1));
    const undo = notifier.clear();

    setBack(() => () => {
      flung.clear();
      undo();
    });
  };

  /* What a screen reader hears: every note once, and again when it changes. */
  const told = useRef('');

  const [said, setSaid] = useState({ calm: '', loud: '' });

  const top =
    live.reduce<Note | undefined>(
      (result, note) => (!result || note.at + note.turn > result.at + result.turn ? note : result),
      undefined,
    ) ?? (open ? all[0] : undefined);

  useEffect(() => {
    const key = top ? `${top.id} ${top.turn}` : '';
    if (!key || told.current === key) return;
    const was = told.current;
    told.current = key;
    if (!top!.live && (!was || Date.now() - top!.at > 2000)) return;
    const text = [top!.title, top!.text].filter(Boolean).join('. ');
    setSaid(top!.tone === 'trouble' ? { calm: '', loud: text } : { calm: text, loud: '' });
  }, [top]);

  /* The badge gives a little when a note falls into the bell. */
  const badge = useRef<HTMLSpanElement>(null);

  const had = useRef(unread);

  useEffect(() => {
    if (unread > had.current && had.current > 0 && badge.current && !calm)
      animate(badge.current, { scale: [1, 1.22, 1] }, { duration: 0.34, delay: 0.12 });

    had.current = unread;
  }, [unread, calm]);

  const flow = calm || first ? { duration: 0 } : glide;
  const w = up ? wide : 44;

  const x = !up
    ? 0
    : spot.end
      ? Math.max(12 + wide, Math.min(spot.x + 44, spot.vw - 12)) - spot.x - 44
      : Math.max(12, spot.x) - spot.x;

  const at = { x: spot.end ? wide - 22 : 22, y: spot.above ? h - 22 : 22 };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-note' + (className ? ' ' + className : '')}
        data-side={spot.end ? 'end' : 'start'}
        data-above={spot.above || undefined}
      >
        <motion.div
          ref={card}
          className="pkm-note-card"
          data-up={up || undefined}
          data-open={open || undefined}
          initial={false}
          animate={{ width: w, height: h, '--_c': up ? 24 : 22, x }}
          transition={flow}
          style={
            {
              '--_x': `${spot.end ? spot.vw - spot.x - 44 : spot.x}px`,
              '--_y': `${spot.above ? spot.vh - spot.y - 44 : spot.y}px`,
            } as object
          }
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={(event) =>
            setInside((event.target as Element) !== opener.current && event.target.matches(':focus-visible'))
          }
          onBlur={() => setInside(false)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !up) return;
            event.preventDefault();
            event.stopPropagation();

            if (open) hide(true);
            else {
              live.forEach((note) => {
                if (note.tone !== 'busy') notifier.away(note.id, true);
              });

              opener.current?.focus({ preventScroll: true });
            }
          }}
        >
          <div ref={scroller} className="pkm-note-scroll" data-cut={cut || undefined} style={{ width: wide }}>
            <ol aria-label={labels.title} style={{ height: up ? full : 44 }}>
              <AnimatePresence initial={false}>
                {shown.map((note, i) => (
                  <Row
                    key={note.id}
                    note={note}
                    open={open}
                    fresh={open && fresh.has(note.id)}
                    y={values[i]}
                    wide={wide}
                    bell={at}
                    wait={open && !note.live ? Math.min(i, 7) * 0.026 : 0}
                    time={open && clock !== null ? ago(clock - note.at, locale, labels.now) : ''}
                    hold={hover || inside || asleep}
                    W={labels}
                    flung={flungRef}
                    onTall={onTall}
                    onAway={onAway}
                    onFold={() => hide()}
                  />
                ))}
              </AnimatePresence>
            </ol>
            <p className="pkm-note-empty" data-on={empty || undefined} aria-hidden={!empty}>
              <strong>{labels.empty}</strong>
              <span>{labels.emptyText}</span>
            </p>
          </div>
          <div
            className="pkm-note-bar"
            data-on={open || undefined}
            data-cut={cut || undefined}
            inert={!open}
            style={{ width: wide }}
          >
            <strong>{labels.title}</strong>
            <button
              type="button"
              data-on={all.some((note) => note.tone !== 'busy') || !!back || undefined}
              aria-label={back ? labels.undo : labels.clear}
              disabled={!back && !all.some((note) => note.tone !== 'busy')}
              onClick={clear}
            >
              <Written text={back ? labels.undo : labels.clear} />
            </button>
          </div>
          <button
            ref={opener}
            type="button"
            className="pkm-note-bell"
            aria-label={unread && !open ? `${labels.title}, ${labels.unread(unread)}` : labels.title}
            aria-expanded={open}
            onClick={() => (open ? hide() : show())}
          >
            <Bell ref={bell} />
            <AnimatePresence initial={false}>
              {unread > 0 && !open && (
                <motion.span
                  ref={badge}
                  className="pkm-note-count"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={calm ? { duration: 0 } : snap}
                >
                  <Figures value={Math.min(99, unread)} size={11.5} weight={1.6} group="" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </motion.div>
        <span className="pkm-sr" role="status">
          {said.calm}
        </span>
        <span className="pkm-sr" role="alert">
          {said.loud}
        </span>
      </div>
    </MotionConfig>
  );
}

export { createNotifier, notify } from './store';
export type { Note, NoteOptions, Notifier, Tone } from './store';
