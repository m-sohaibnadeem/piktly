import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { safeLink } from '../../foundation/link';
import { feel } from '../../foundation/springs';
import { TabSheet } from './tab-sheet';
import './tabs.css';

export type TabItem = {
  id: string;
  label: string;
  /** What it shows. Leave it out if you show it yourself. */
  panel?: ReactNode;
  /** Makes them links to pages instead of tabs. Give it to all of them. */
  href?: string;
  disabled?: boolean;
};

export type TabsProps = {
  items: TabItem[];
  /** What the tabs are for, for people who can't see them. */
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  className?: string;
};

/**
 * One line. It runs to the tab you choose, and bends on the way. Give the tabs something to show, and the
 * line goes on around it: tabs and page are one sheet.
 */
export function Tabs({ items, label, value, defaultValue, onChange, className }: TabsProps) {
  const [own, setOwn] = useState(defaultValue ?? items.find((item) => !item.disabled)?.id);
  const found = items.findIndex((item) => item.id === (value ?? own));
  const at = Math.max(0, found);
  const now = items[at];
  const links = items.some((item) => item.href);
  const sheet = !links && items.some((item) => item.panel !== undefined);
  const bar = useRef<HTMLElement>(null);
  const line = useRef<SVGPathElement>(null);
  const entryRef = useRef({ a: 0, b: 0, va: 0, vb: 0, raf: 0, last: 0, on: false });

  useIsoLayoutEffect(() => {
    const entry = entryRef.current;
    if (sheet) return;
    const nav = bar.current!;

    const goal = () => {
      const element = nav.children[at] as HTMLElement | undefined;
      return element ? [element.offsetLeft, element.offsetLeft + element.offsetWidth] : [0, 0];
    };

    const paint = () => {
      let d = '';
      const lift = Math.max(-7, Math.min(7, (entry.va + entry.vb) / 260));

      for (let i = 0; i <= 24; i++) {
        const share = i / 24;

        d +=
          (i ? 'L' : 'M') +
          (entry.a + (entry.b - entry.a) * share).toFixed(1) +
          ' ' +
          (9 + lift * Math.sin(Math.PI * share)).toFixed(2);
      }

      line.current?.setAttribute('d', d);
    };

    const land = () => {
      const [a, b] = goal();
      Object.assign(entry, { a, b, va: 0, vb: 0, last: 0, on: true });
      paint();
    };

    const show = (smooth: boolean) => {
      const [a, b] = goal();
      nav.scrollTo({ left: (a + b - nav.clientWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    };

    if (!entry.on || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      land();
      show(false);
    } else {
      show(true);
      const [startTo, endTo] = goal();
      const ahead = endTo > entry.b;
      entry.last = 0;

      const frame = (ms: number) => {
        let dt = Math.min(0.05, entry.last ? ((ms - entry.last) / 1000) * feel().pace : 0.016);

        entry.last = ms;

        for (; dt > 0; dt -= 0.004) {
          entry.va += ((startTo - entry.a) * (ahead ? 260 : 620) - entry.va * (ahead ? 22 : 30)) * 0.004;

          entry.vb += ((endTo - entry.b) * (ahead ? 620 : 260) - entry.vb * (ahead ? 30 : 22)) * 0.004;

          entry.a += entry.va * 0.004;
          entry.b += entry.vb * 0.004;
        }

        if (
          Math.abs(entry.va) + Math.abs(entry.vb) > 0.5 ||
          Math.abs(startTo - entry.a) + Math.abs(endTo - entry.b) > 0.1
        ) {
          paint();
          entry.raf = requestAnimationFrame(frame);
        } else land();
      };

      entry.raf = requestAnimationFrame(frame);
    }

    let seen = goal().join();

    const resizeObserver = new ResizeObserver(() => {
      const now = goal().join();
      if (now === seen) return;
      seen = now;
      cancelAnimationFrame(entry.raf);
      land();
    });

    [...nav.children].forEach((element) => resizeObserver.observe(element)); // new words or a new font: be under them at once

    return () => {
      cancelAnimationFrame(entry.raf);
      resizeObserver.disconnect();
    };
  }, [at, items.length, sheet]);

  const pick = (tabItem: TabItem) => {
    if (tabItem.disabled || tabItem.id === now?.id) return;
    setOwn(tabItem.id);
    onChange?.(tabItem.id);
  };

  const keys = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowRight: rtl, ArrowLeft: -rtl, Home: 0, End: 0 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const count = items.length;
    let i = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : (at + step + count) % count;

    for (let tries = 0; tries < count && items[i].disabled; tries++)
      i = (i + (step || (event.key === 'End' ? -1 : 1)) + count) % count;

    if (items[i].disabled) return;
    pick(items[i]);
    (bar.current!.children[i] as HTMLElement).focus({ preventScroll: true });
  };

  const row = (
    <svg aria-hidden="true" key="line">
      <path ref={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );

  const cls = 'pkm-tabs' + (className ? ' ' + className : '');

  if (links)
    return (
      <nav ref={bar} className={cls} aria-label={label}>
        {items.map((item, i) => (
          <a
            key={item.id}
            href={item.disabled ? undefined : safeLink(item.href)}
            aria-disabled={item.disabled || undefined}
            aria-current={i === at && found >= 0 ? 'page' : undefined}
            onClick={(event) => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) pick(item);
            }}
          >
            {item.label}
          </a>
        ))}
        {row}
      </nav>
    );

  if (sheet)
    return (
      <TabSheet items={items} label={label} at={at} pick={pick} keys={keys} bar={bar} className={className} />
    );

  return (
    <div ref={bar as never} className={cls} role="tablist" aria-label={label} onKeyDown={keys}>
      {items.map((item, i) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={i === at}
          disabled={item.disabled}
          tabIndex={i === at ? 0 : -1}
          onClick={() => pick(item)}
        >
          {item.label}
        </button>
      ))}
      {row}
    </div>
  );
}
