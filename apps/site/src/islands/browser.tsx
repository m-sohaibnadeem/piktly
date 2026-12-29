import { note } from '@/lib/go';
import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { toSvg } from '@piktly/core/runtime';
import { ActionButton } from '~/components/action-button/action-button';
import { glide, snap } from '~/foundation/springs';
import { Select } from '~/components/select/select';
import { StringSlider } from '~/components/string-slider/string-slider';
import { Tabs } from '~/components/tabs/tabs';
import { CATEGORIES, COUNT, META, PRIMARY, VARIANTS, find, snippets, svgOf, type Meta } from '@/data';
import { ICONS, ensure, isReady, useLayers, type Variant } from '@/icons';
import { copy, save, savePng } from '@/lib/files';
import { zip } from '@/lib/zip';
import { categoryHref, iconHref } from '@/links';

const KEY = 'bi-collection';
const HEAD = 62;
const ALL = 'Every subject';
const SSR = typeof document === 'undefined';
type Row = { y: number; h: number; head?: string; n?: number; items?: Meta[] };
const rowAt = (rows: Row[], y: number) => {
  let a = 0;
  let b = rows.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (rows[m].y + rows[m].h < y) a = m + 1;
    else b = m;
  }
  return a;
};
const Line = memo(function Line({
  row,
  cols,
  size,
  html,
  active,
  open,
  kept,
}: {
  row: Row;
  cols: number;
  size: number;
  html: (m: Meta) => string;
  active: string | null;
  open: string | null;
  kept: ReadonlySet<string>;
}) {
  return (
    <div
      className="tile-row"
      style={
        {
          top: row.y,
          height: row.h,
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          '--s': `${size}px`,
        } as object
      }
    >
      {row.items!.map((m) => (
        <a
          key={m.name}
          href={iconHref(m.name)}
          data-n={m.name}
          data-open={open === m.name || undefined}
          data-kept={kept.has(m.name) || undefined}
          tabIndex={active === m.name ? 0 : -1}
          aria-label={`${m.name.replaceAll('-', ' ')}${kept.has(m.name) ? ', kept' : ''}`}
          dangerouslySetInnerHTML={{ __html: html(m) }}
        />
      ))}
    </div>
  );
});

/** One icon, close. It is the tile you pressed: it grows, and goes back when you are done. */
function Close({
  m,
  from,
  variant,
  kept,
  onKeep,
  onClose,
}: {
  m: Meta;
  from: DOMRect;
  variant: Variant;
  kept: boolean;
  onKeep: () => void;
  onClose: () => void;
}) {
  const calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const w = Math.min(340, innerWidth - 24);
  const h = 344;
  const x = Math.min(innerWidth - w - 12, Math.max(12, from.left + from.width / 2 - w / 2));
  const y = Math.min(innerHeight - h - 12, Math.max(76, from.top + from.height / 2 - 130));
  const back = { x: from.left, y: from.top, width: from.width, height: from.height, borderRadius: 12 };
  const s = Math.min(from.width, from.height);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const out = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) onClose();
    };
    const roll = () => onClose();
    addEventListener('keydown', key);
    addEventListener('pointerdown', out, true);
    addEventListener('scroll', roll, { passive: true, once: true });
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('pointerdown', out, true);
      removeEventListener('scroll', roll);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const code = snippets(m.name, variant);
  const quick = calm ? { duration: 0 } : glide;
  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-label={m.name.replaceAll('-', ' ')}
      tabIndex={-1}
      className="pkm-base pkm-plane close"
      initial={back}
      animate={{ x, y, width: w, height: h, borderRadius: 22 }}
      exit={back}
      transition={quick}
    >
      <motion.a
        href={iconHref(m.name)}
        className="close-icon"
        aria-label="Open its page"
        initial={{ height: s }}
        animate={{ height: 188 }}
        exit={{ height: s }}
        transition={quick}
      >
        <motion.span
          initial={{ scale: 0.2 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.2 }}
          transition={quick}
          dangerouslySetInnerHTML={{ __html: svgOf(m.name, variant, null, 120) }}
        />
      </motion.a>
      <motion.div
        className="close-more"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: calm ? 0 : 0.08, duration: 0.18 } }}
        exit={{ opacity: 0, transition: { duration: 0.08 } }}
        style={{ width: w }}
      >
        <div>
          <b>{m.name.replaceAll('-', ' ')}</b>
          <a href={iconHref(m.name)}>Its page</a>
        </div>
        <div className="close-do">
          <ActionButton onPress={() => copy(code.svg)} done="Copied" failed="Blocked">
            Copy SVG
          </ActionButton>
          <ActionButton tone="soft" onPress={() => copy(code.react)} done="Copied" failed="Blocked">
            React
          </ActionButton>
        </div>
        <div className="close-do">
          <button
            type="button"
            className="pkm-pill"
            data-small
            onClick={() => save(`${m.name}.svg`, new Blob([code.svg], { type: 'image/svg+xml' }))}
          >
            SVG file
          </button>
          <button
            type="button"
            className="pkm-pill"
            data-small
            onClick={() => void savePng(`${m.name}.png`, svgOf(m.name, variant, null, 1024), 1024)}
          >
            PNG
          </button>
          <button type="button" className="pkm-pill" data-small aria-pressed={kept} onClick={onKeep}>
            {kept ? 'Kept' : 'Keep'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Browser() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(ALL);
  const [variant, setVariant] = useState<Variant>('line');
  const [size, setSize] = useState(28);
  const [w, setW] = useState(0);
  const [range, setRange] = useState([0, 0]);
  const [focus, setFocus] = useState<string | null>(null);
  const [open, setOpen] = useState<{ m: Meta; from: DOMRect } | null>(null);
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [here, setHere] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);
  const bar = useRef<HTMLDivElement>(null);
  const version = useLayers();
  const words = useDeferredValue(q);
  const shown = isReady(variant) ? variant : 'line';
  const calm = useReducedMotion();
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const c = p.get('c') ?? '';
    const v = p.get('style') as Variant;
    setQ(p.get('q') ?? '');
    if (CATEGORIES.includes(c)) setCat(c);
    if (VARIANTS.some(([x]) => x === v)) setVariant(v);
    try {
      setKept(new Set((JSON.parse(localStorage.getItem(KEY) || '[]') as string[]).filter((n) => ICONS[n])));
    } catch {
      /* private mode */
    }
    setHere(true);
    const key = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target as Element).closest?.('input, textarea, [contenteditable]')) {
        e.preventDefault();
        field.current?.focus();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    void ensure(variant);
  }, [variant]);
  useEffect(() => {
    if (!here) return;
    const p = new URLSearchParams();
    if (words.trim()) p.set('q', words.trim());
    if (cat !== ALL) p.set('c', cat);
    if (variant !== 'line') p.set('style', variant);
    note('/icons' + (p.size ? '?' + p : ''));
  }, [words, cat, variant, here]);
  const keep = (names: ReadonlySet<string>) => {
    setKept(names);
    try {
      localStorage.setItem(KEY, JSON.stringify([...names]));
    } catch {
      /* private mode */
    }
  };
  const flip = (n: string) => {
    const s = new Set(kept);
    if (!s.delete(n)) s.add(n);
    keep(s);
  };
  useLayoutEffect(() => {
    const el = root.current!;
    const o = new ResizeObserver(() => setW(el.offsetWidth));
    o.observe(el);
    setW(el.offsetWidth);
    return () => o.disconnect();
  }, []);
  const found = useMemo(() => {
    const list = words.trim() ? find(words) : META;
    return cat === ALL ? list : list.filter((m) => m.categories.includes(cat));
  }, [words, cat]);
  const { rows, cols, height } = useMemo(() => {
    const cols = Math.max(4, Math.floor(w / (size + 36)));
    const h = w / cols;
    const rows: Row[] = [];
    let y = 0;
    const put = (items: Meta[]) => {
      for (let i = 0; i < items.length; i += cols) {
        rows.push({ y, h, items: items.slice(i, i + cols) });
        y += h;
      }
    };
    if (words.trim() || cat !== ALL) put(found);
    else
      for (const c of PRIMARY) {
        const items = found.filter((m) => m.category === c);
        rows.push({ y, h: HEAD, head: c, n: items.length });
        y += HEAD;
        put(items);
        y += 22;
      }
    return { rows, cols, height: y };
  }, [found, w, size, words, cat]);
  const html = useMemo(() => {
    const cache = new Map<string, string>();
    return (m: Meta) => {
      let s = cache.get(m.name);
      if (s === undefined)
        cache.set(m.name, (s = toSvg(ICONS[m.name], { variant: shown, size, uid: 'b-' + m.name })));
      return s;
    };
  }, [shown, size, version]); // eslint-disable-line react-hooks/exhaustive-deps
  /* First what is on the screen, and what is around it a moment later. */
  const wide = useRef(80);
  useLayoutEffect(() => {
    const f = () => {
      const stuck = bar.current!.getBoundingClientRect().top < 78;
      const y = -root.current!.getBoundingClientRect().top;
      if (bar.current!.hasAttribute('data-stuck') !== stuck)
        bar.current!.toggleAttribute('data-stuck', stuck);
      const a = rowAt(rows, y - wide.current);
      const b = Math.min(rows.length, rowAt(rows, y + innerHeight + wide.current) + 1);
      setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]));
    };
    f();
    const more =
      rows.length > 1 && wide.current < 700
        ? setTimeout(() => {
            wide.current = 700;
            f();
          }, 400)
        : 0;
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    return () => {
      clearTimeout(more);
      removeEventListener('scroll', f);
      removeEventListener('resize', f);
    };
  }, [rows]);
  const active = focus && found.some((m) => m.name === focus) ? focus : (found[0]?.name ?? null);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const e = root.current!.querySelector<HTMLElement>(`[data-n="${focus}"]`);
    e?.focus({ preventScroll: true });
    e?.scrollIntoView({ block: 'nearest' });
  }, [focus]);
  const press = (el: HTMLElement) => {
    const m = META.find((x) => x.name === el.dataset.n)!;
    setFocus(m.name);
    setOpen({ m, from: el.getBoundingClientRect() });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-n]');
    if (!el || e.metaKey || e.ctrlKey || e.altKey) return;
    const lines = rows.filter((r) => r.items);
    const r = lines.findIndex((x) => x.items!.some((m) => m.name === el.dataset.n));
    const c = lines[r].items!.findIndex((m) => m.name === el.dataset.n);
    const by = (i: number) => lines[i]?.items![Math.min(c, lines[i].items!.length - 1)];
    if (e.key === ' ') {
      e.preventDefault();
      press(el);
      return;
    }
    const next =
      e.key === 'ArrowRight'
        ? (lines[r].items![c + 1] ?? lines[r + 1]?.items![0])
        : e.key === 'ArrowLeft'
          ? (lines[r].items![c - 1] ?? lines[r - 1]?.items!.at(-1))
          : e.key === 'ArrowDown'
            ? by(r + 1)
            : e.key === 'ArrowUp'
              ? by(r - 1)
              : undefined;
    if (next) {
      e.preventDefault();
      refocus.current = true;
      setFocus(next.name);
    }
  };
  const list: number[] = [];
  for (let i = range[0]; i < Math.min(range[1], rows.length); i++) list.push(i);
  const mine = rows.findIndex((r) => r.items?.some((m) => m.name === active));
  if (mine >= 0 && !list.includes(mine)) list.push(mine);
  const files = () => [...kept].map((n) => [`${n}.svg`, svgOf(n as Meta['name'], shown)] as [string, string]);
  return (
    <>
      <div ref={bar} className="pkm-base tools">
        <label className="find">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M20 20l-4.3-4.3M17.5 10.75a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 0 1 13.5 0z" />
          </svg>
          <input
            ref={field}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Say what it means: money, danger, new friend"
            aria-label={`Search ${COUNT} icons`}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd aria-hidden="true">/</kbd>
        </label>
        <div className="tools-more">
          <Select label="Subject" options={[ALL, ...CATEGORIES]} value={cat} onChange={setCat} />
          <div className="tools-size">
            <StringSlider label="Size" min={16} max={56} value={size} onChange={setSize} unit=" px" />
          </div>
        </div>
        <div className="tools-style">
          <Tabs
            label="Style"
            value={variant}
            onChange={(v) => setVariant(v as Variant)}
            items={VARIANTS.map(([id, label]) => ({ id, label }))}
          />
        </div>
      </div>
      <p className="count" role="status">
        {words.trim() || cat !== ALL
          ? `${found.length.toLocaleString('en')} ${found.length === 1 ? 'icon' : 'icons'}`
          : ''}
      </p>
      <div
        ref={root}
        className="lines"
        style={{ height: SSR || !w ? undefined : height }}
        onKeyDown={onKey}
        onClick={(e) => {
          const el = (e.target as Element).closest<HTMLElement>('[data-n]');
          if (!el || e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          if (e.shiftKey) flip(el.dataset.n!);
          else press(el);
        }}
      >
        {!w ? (
          <>
            <h2 className="first">{PRIMARY[0]}</h2>
            <div className="tile-row first">
              {META.filter((m) => m.category === PRIMARY[0])
                .slice(0, 80)
                .map((m) => (
                  <a
                    key={m.name}
                    href={iconHref(m.name)}
                    aria-label={m.name.replaceAll('-', ' ')}
                    dangerouslySetInnerHTML={{
                      __html: toSvg(ICONS[m.name], { size: 28, uid: 'b-' + m.name }),
                    }}
                  />
                ))}
            </div>
          </>
        ) : (
          list.map((i) => {
            const r = rows[i];
            if (r.head)
              return (
                <h2 key={r.head} style={{ top: r.y, height: r.h }}>
                  <a href={categoryHref(r.head)}>{r.head}</a>
                  <small>{r.n}</small>
                </h2>
              );
            const has = (n: string | null) => (r.items!.some((m) => m.name === n) ? n : null);
            return (
              <Line
                key={r.items![0].name}
                row={r}
                cols={cols}
                size={size}
                html={html}
                active={has(active)}
                open={has(open?.m.name ?? null)}
                kept={kept}
              />
            );
          })
        )}
        {!!w && !found.length && (
          <div className="none">
            <p>Nothing is called “{words.trim()}”. Try a word for what it means.</p>
            <button
              type="button"
              className="pkm-pill"
              onClick={() => {
                setQ('');
                setCat(ALL);
                field.current?.focus();
              }}
            >
              Show all of them
            </button>
          </div>
        )}
      </div>
      {here &&
        createPortal(
          <>
            <AnimatePresence>
              {open && (
                <Close
                  key={open.m.name}
                  m={open.m}
                  from={open.from}
                  variant={shown}
                  kept={kept.has(open.m.name)}
                  onKeep={() => flip(open.m.name)}
                  onClose={() => {
                    setOpen(null);
                    root
                      .current!.querySelector<HTMLElement>(`[data-n="${open.m.name}"]`)
                      ?.focus({ preventScroll: true });
                  }}
                />
              )}
            </AnimatePresence>
            <AnimatePresence>
              {kept.size > 0 && (
                <motion.div
                  className="pkm-base pkm-plane tray"
                  initial={{ y: 90 }}
                  animate={{ y: 0 }}
                  exit={{ y: 90 }}
                  transition={calm ? { duration: 0 } : snap}
                >
                  <span className="tray-icons">
                    {[...kept].slice(-6).map((n) => (
                      <motion.i
                        layout
                        key={n}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={snap}
                        dangerouslySetInnerHTML={{ __html: svgOf(n as Meta['name'], shown, null, 20) }}
                      />
                    ))}
                  </span>
                  <b>{kept.size} kept</b>
                  <button
                    type="button"
                    className="pkm-pill"
                    data-small
                    data-strong
                    onClick={() => save('piktly-icons.zip', zip(files()))}
                  >
                    Save all
                  </button>
                  <button
                    type="button"
                    className="pkm-pill"
                    data-small
                    data-quiet
                    onClick={() => keep(new Set())}
                  >
                    Let go
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </>
  );
}
