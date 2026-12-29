// A whole template, running. Point at any piece of it: a line goes around that piece, and you get its name and its command.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { CopyIcon, MonitorIcon, SmartphoneIcon, TabletIcon } from '@piktly/react';
import { Ink } from '~/foundation/ink';
import { glide } from '~/foundation/springs';
import { useCalm } from '~/foundation/base';
import { Select } from '~/components/select/select';
import { Tabs } from '~/components/tabs/tabs';
import APART from '@/content/apart.json';
import { PAGES, PARTS, partHref } from '@/links';
import { HOME } from '@/home';

const OF = APART.of as Record<string, string>;
const SAY = APART.say as Record<string, string>;
const TITLE = new Map(PARTS.map((p) => [p.name, p.title]));
const LEVEL = new Map(PARTS.map((p) => [p.name, p]));
/** A piece on the page, and the element that holds all of it. */
type Found = { name: string; el: HTMLElement };
type Room = 'desk' | 'tablet' | 'phone';
const ROOMS: [Room, string, typeof MonitorIcon, number][] = [
  ['desk', 'On a desk', MonitorIcon, Infinity],
  ['tablet', 'On a tablet', TabletIcon, 820],
  ['phone', 'On a phone', SmartphoneIcon, 390],
];
const MODES = [
  { id: 'apart', label: 'Take it apart' },
  { id: 'use', label: 'Use it' },
];

const whose = (el: Element) => {
  for (const c of el.classList) {
    const word = /^pkm-([a-z0-9]+)/.exec(c)?.[1];
    if (word && Object.hasOwn(OF, word)) return OF[word];
  }
  return null;
};
/** Everything it lies in, from the whole page to the smallest piece. The outermost element of a piece is all of it. */
function way(el: Element | null, whole: string): Found[] {
  const all = new Map<string, HTMLElement>();
  let top: HTMLElement | null = null;
  for (let e = el; e && e.id !== 'root'; e = e.parentElement) {
    const n = whose(e);
    if (n) {
      all.delete(n);
      all.set(n, e as HTMLElement);
    }
    top = e as HTMLElement;
  }
  all.delete(whole);
  return top ? [{ name: whole, el: top }, ...[...all].reverse().map(([name, el]) => ({ name, el }))] : [];
}
/** All pieces on the page, in the order in which they stand. */
const every = (doc: Document, whole: string) => {
  const seen = new Set<HTMLElement>();
  const list: Found[][] = [];
  for (const e of doc.querySelectorAll('#root [class*="pkm-"]')) {
    const w = way(e, whole);
    const last = w.at(-1);
    if (last && w.length > 1 && !seen.has(last.el) && last.el.getBoundingClientRect().width > 0) {
      seen.add(last.el);
      list.push(w);
    }
  }
  return list;
};

type Box = Record<'x' | 'y' | 'w' | 'h' | 'r', MotionValue<number>>;
const pathOf = (x: number, y: number, w: number, h: number, r: number) => {
  const c = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + c} ${y}H${x + w - c}A${c} ${c} 0 0 1 ${x + w} ${y + c}V${y + h - c}A${c} ${c} 0 0 1 ${x + w - c} ${y + h}H${x + c}A${c} ${c} 0 0 1 ${x} ${y + h - c}V${y + c}A${c} ${c} 0 0 1 ${x + c} ${y}Z`;
};

export default function Apart({
  ids,
  origin,
  apart: begins,
}: {
  ids: string[];
  origin: string;
  apart?: boolean;
}) {
  const sites = ids.map((id) => PAGES.find((p) => p.id === id)!);
  const [id, setId] = useState(ids[0]);
  const site = sites.find((s) => s.id === id)!;
  const [page, setPage] = useState('top');
  const [mode, setMode] = useState(begins ? 'apart' : 'use');
  const [room, setRoom] = useState<Room>('desk');
  const [begun, setBegun] = useState(false);
  const [ready, setReady] = useState(false);
  const [path, setPath] = useState<Found[]>([]);
  const [level, setLevel] = useState(0);
  const [copied, setCopied] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const calm = useCalm();
  const apart = mode === 'apart' && ready;
  const box: Box = {
    x: useMotionValue(0),
    y: useMotionValue(0),
    w: useMotionValue(0),
    h: useMotionValue(0),
    r: useMotionValue(0),
  };
  const wide = useMotionValue(0);
  const high = useMotionValue(0);
  const now = apart ? path[level] : undefined;
  const name = now?.name ?? id;
  const pinned = useRef(false);
  const latest = useRef({ path, level, now });
  latest.current = { path, level, now };
  const at = useRef<Found | undefined>(undefined);

  /* ---------- The line around it ---------- */
  const place = useCallback(
    (jump = false) => {
      const found = at.current;
      const win = frame.current?.contentWindow;
      if (!found?.el.isConnected || !win) return;
      const b = found.el.getBoundingClientRect();
      const W = win.innerWidth;
      const H = win.innerHeight;
      wide.set(W);
      high.set(H);
      /* What goes on below the edge is only shown as far as you see it. */
      const edge = 5;
      const x = Math.max(edge, b.left - 4);
      const y = Math.max(edge, b.top - 4);
      const to = {
        x,
        y,
        w: Math.max(0, Math.min(W - edge, b.right + 4) - x),
        h: Math.max(0, Math.min(H - edge, b.bottom + 4) - y),
        r: Math.min(28, (parseFloat(getComputedStyle(found.el).borderTopLeftRadius) || 4) + 4),
      };
      for (const k of Object.keys(to) as (keyof Box)[])
        if (jump || calm) box[k].jump(to[k]);
        else animate(box[k], to[k], glide);
    },
    [calm],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  const take = useCallback(
    (next: Found[], n = next.length - 1) => {
      if (!next.length) return;
      if (latest.current.now?.el === next[n].el && latest.current.path.length === next.length) return;
      const first = !at.current;
      at.current = next[n];
      setPath(next);
      setLevel(n);
      setCopied(false);
      if (first) {
        const b = next[n].el.getBoundingClientRect();
        box.x.jump(b.left + b.width / 2);
        box.y.jump(b.top + b.height / 2);
      }
      place();
    },
    [place],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  /** Without a hand on it, it is about what is in view. */
  const middle = useCallback(() => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    const b = frame.current!.getBoundingClientRect();
    const low = Math.min(win.innerHeight, innerHeight - b.top - (dock.current?.offsetHeight ?? 0) - 16);
    const y = low < 120 ? win.innerHeight * 0.7 : low - 60;
    take(way(win.document.elementFromPoint(win.innerWidth / 2, y), id));
  }, [take, id]);

  /* The picture is there at once. The template itself comes when the page has nothing else to do. */
  useEffect(() => {
    const start = () => {
      const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
      idle(() => setBegun(true), { timeout: 2500 });
    };
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          seen.disconnect();
          if (document.readyState === 'complete') start();
          else addEventListener('load', start, { once: true });
        }
      },
      { rootMargin: '300px' },
    );
    seen.observe(stage.current!);
    return () => {
      seen.disconnect();
      removeEventListener('load', start);
    };
  }, []);
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === frame.current?.contentWindow &&
        typeof e.data?.stage === 'number'
      )
        setReady(true);
    };
    addEventListener('message', f);
    return () => removeEventListener('message', f);
  }, []);

  /* Its own links work as well, so the list of pages follows it. */
  useEffect(() => {
    const win = frame.current?.contentWindow;
    if (!ready || !win) return;
    const f = () => {
      const h = win.location.hash.slice(1);
      if (site.whole?.some(([, to]) => to === h)) setPage(h);
      else if (!h) setPage('top');
    };
    win.addEventListener('hashchange', f);
    return () => win.removeEventListener('hashchange', f);
  }, [ready, site]);

  /* While you take it apart, a press chooses and does nothing else. */
  useEffect(() => {
    const win = frame.current?.contentWindow;
    if (!apart || !win) return;
    const doc = win.document;
    const style = doc.createElement('style');
    style.textContent = '*{cursor:default!important}';
    doc.head.append(style);
    let raf = 0;
    let hand: [number, number] | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      hand = [e.clientX, e.clientY];
      if (!pinned.current) take(way(e.target as Element, id));
    };
    const hold = (e: Event) => {
      e.stopImmediatePropagation();
      if (e.type !== 'pointerdown') e.preventDefault();
    };
    const press = (e: MouseEvent) => {
      hold(e);
      if (!e.isTrusted) return;
      const next = way(e.target as Element, id);
      const same = latest.current.now?.el === next.at(-1)?.el;
      pinned.current = !(pinned.current && same);
      take(next);
    };
    /* What comes under your hand while it scrolls counts as well. */
    const roll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        place(true);
        if (!pinned.current && hand) take(way(doc.elementFromPoint(...hand), id));
      });
    };
    const turn = () => {
      pinned.current = false;
      setTimeout(middle, 420);
    };
    const kinds = [
      'pointerdown',
      'pointerup',
      'mousedown',
      'mouseup',
      'dblclick',
      'submit',
      'focusin',
    ] as const;
    for (const k of kinds) win.addEventListener(k, hold, true);
    win.addEventListener('pointermove', move, true);
    win.addEventListener('click', press, true);
    win.addEventListener('scroll', roll, { passive: true, capture: true });
    win.addEventListener('hashchange', turn);
    const size = new ResizeObserver(() => {
      if (at.current && !at.current.el.isConnected) middle();
      else place();
    });
    size.observe(doc.body);
    size.observe(frame.current!);
    const first = setTimeout(() => {
      if (!at.current?.el.isConnected) middle();
      else place();
    }, 350);
    return () => {
      style.remove();
      cancelAnimationFrame(raf);
      clearTimeout(first);
      size.disconnect();
      for (const k of kinds) win.removeEventListener(k, hold, true);
      win.removeEventListener('pointermove', move, true);
      win.removeEventListener('click', press, true);
      win.removeEventListener('scroll', roll, { capture: true });
      win.removeEventListener('hashchange', turn);
    };
  }, [apart, id, middle, place, take]);

  const open = (to: string) => {
    setPage(to);
    const win = frame.current?.contentWindow;
    if (win) win.location.replace(new URL(`#${to}`, win.location.href));
  };
  const other = (to: string) => {
    if (to === id) return;
    setReady(false);
    setPath([]);
    at.current = undefined;
    pinned.current = false;
    setPage('top');
    setId(to);
  };
  /** Brings a piece into view inside the frame, and leaves the page around it where it is. */
  const show = (next: Found[], n = next.length - 1) => {
    const win = frame.current?.contentWindow;
    if (!win || !next[n]) return;
    const b = next[n].el.getBoundingClientRect();
    if (n && (b.top < 40 || b.bottom > win.innerHeight - 20))
      win.scrollTo({
        top: Math.max(0, win.scrollY + b.top - Math.max(48, (win.innerHeight - b.height) / 2)),
        behavior: 'instant',
      });
    pinned.current = true;
    take(next, n);
    place();
  };
  const step = (by: 1 | -1) => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const all = every(doc, id);
    const i = all.findIndex((w) => w.at(-1)!.el === now?.el);
    show(all[(Math.max(i, by < 0 ? 0 : -1) + by + all.length) % all.length]);
  };
  const inwards = () => {
    if (path[level + 1]) {
      show(path, level + 1);
      return;
    }
    const doc = frame.current?.contentDocument;
    const next = doc && every(doc, id).find((w) => w.length > path.length && w.some((f) => f.el === now?.el));
    if (next) show(next);
  };
  const keys = (e: KeyboardEvent) => {
    const to = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      ArrowUp: () => level && show(path, level - 1),
      ArrowDown: inwards,
    }[e.key];
    if (apart && to) {
      e.preventDefault();
      to();
    }
  };

  const file = name === id ? (site.add ?? id) : name;
  const command = `npx shadcn@latest add ${origin || HOME}/r/${file}.json`;
  const copy = () =>
    navigator.clipboard.writeText(command).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      },
      () => {},
    );
  const line = useTransform([box.x, box.y, box.w, box.h, box.r], ([x, y, w, h, r]: number[]) =>
    pathOf(x, y, w, h, r),
  );
  const rest = useTransform(() => `M0 0H${wide.get()}V${high.get()}H0Z${line.get()}`);
  /* Its name stands on the line. Where there is no room above, it goes inside, to the middle, where a page is mostly empty. */
  const tag = useRef<HTMLSpanElement>(null);
  const inside = () => Math.max(0, Math.min(1, (40 - box.y.get()) / 34));
  const tagX = useTransform(() => {
    const x = box.x.get();
    const w = box.w.get();
    const k = inside();
    return Math.max(6, x + k * Math.max(0, w / 2 - (tag.current?.offsetWidth ?? 0) / 2));
  });
  const tagY = useTransform(() => box.y.get() - 31 + 37 * inside());
  const tagOn = useTransform(() => (inside() > 0.5 && wide.get() < 600 ? 0 : 1));
  const about = name === id ? site.about : SAY[name];
  const title = name === id ? site.name : TITLE.get(name)!;
  const width = ROOMS.find(([r]) => r === room)![3];

  return (
    <div className="pkm-base apart">
      <div className="apart-bar">
        {sites.length > 1 && (
          <Tabs
            label="Template"
            value={id}
            onChange={other}
            items={sites.map((s) => ({ id: s.id, label: s.name }))}
          />
        )}
        {site.whole && (
          <Select
            label="Page"
            value={page}
            onChange={open}
            options={site.whole.map(([label, value]) => ({ value, label }))}
          />
        )}
        <div className="apart-rooms" role="group" aria-label="How wide you see it">
          {ROOMS.map(([r, label, Icon]) => (
            <button
              key={r}
              type="button"
              className="pkm-tap"
              aria-label={label}
              aria-pressed={room === r}
              onClick={() => setRoom(r)}
            >
              <Icon size={18} activeVariant="solid" />
            </button>
          ))}
        </div>
        <Tabs
          label="What a press does"
          value={mode}
          onChange={(m) => {
            setMode(m);
            pinned.current = false;
          }}
          items={MODES}
        />
      </div>
      <div ref={stage} className="apart-stage" data-goes-on={apart || undefined}>
        <div className="apart-frame" style={{ width: Number.isFinite(width) ? width : undefined }}>
          <span className="apart-shot" key={id}>
            {(['light', 'dark'] as const).map((t) => (
              <img
                key={t}
                src={`/shots/${id}-${t}.webp`}
                alt=""
                width="1200"
                height="780"
                decoding="async"
                {...{ [`data-${t}`]: '' }}
              />
            ))}
          </span>
          {begun && (
            <iframe
              key={`${id}-frame`}
              ref={frame}
              src={`/stage/${id}`}
              title={`${site.name}, running`}
              data-on={ready || undefined}
            />
          )}
          {apart && now && (
            <div className="apart-over" aria-hidden="true">
              <svg>
                <motion.path className="apart-rest" d={rest} fillRule="evenodd" />
                <motion.path className="apart-line" d={line} />
              </svg>
              <motion.span ref={tag} className="apart-tag" style={{ x: tagX, y: tagY, opacity: tagOn }}>
                {title}
              </motion.span>
            </div>
          )}
        </div>
      </div>
      <div
        ref={dock}
        className="apart-dock"
        tabIndex={apart ? 0 : undefined}
        role="group"
        aria-label="The piece you point at. The arrow keys go to the next one, and in and out."
        onKeyDown={keys}
      >
        <div className="apart-words">
          <nav aria-label="What it lies in">
            <ol>
              {(apart && path.length ? path : [{ name: id, el: null }]).map((f, i) => (
                <li key={f.name}>
                  <button
                    type="button"
                    aria-current={(apart ? i === level : true) ? 'true' : undefined}
                    disabled={!apart}
                    onClick={() => show(path, i)}
                  >
                    {i ? TITLE.get(f.name) : site.name}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <p aria-live="polite">{about}</p>
        </div>
        <div className="apart-take">
          <button
            type="button"
            className="apart-copy"
            onClick={copy}
            aria-label={copied ? 'Copied' : `Copy the command for ${title}`}
          >
            <code>
              npx shadcn@latest add <span>{command.replace(/^.*? add /, '').replace(/[^/]+$/, '')}</span>
              {file}.json
            </code>
            {copied ? <Ink shape="check" size={18} weight={1.8} /> : <CopyIcon size={18} />}
          </button>
          <div>
            {apart && (
              <span>
                <button
                  type="button"
                  className="pkm-tap"
                  aria-label="The piece before it"
                  onClick={() => step(-1)}
                >
                  <Ink shape="left" size={20} still />
                </button>
                <button type="button" className="pkm-tap" aria-label="The next piece" onClick={() => step(1)}>
                  <Ink shape="right" size={20} still />
                </button>
              </span>
            )}
            <a
              className="pkm-pill"
              data-small
              href={
                name !== id
                  ? partHref(LEVEL.get(name)!)
                  : sites.length > 1
                    ? `/templates/${id}`
                    : `/stage/${id}`
              }
            >
              {name !== id ? 'See it alone' : sites.length > 1 ? `About ${site.name}` : 'Open it full size'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
