import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Horizon, type HorizonHandle, type HorizonProps } from '../../backgrounds/horizon/horizon';
import './hero.css';

export type HeroProps = {
  /** Without a full stop. That one is drawn, and it is the sun. */
  title: string;
  text?: ReactNode;
  /** Buttons. */
  children?: ReactNode;
  /** A small line under the buttons. */
  note?: ReactNode;
  /** A small line above the title. */
  over?: ReactNode;
  /** Milliseconds before the full stop falls. */
  after?: number;
  className?: string;
};

/**
 * The full stop falls out of the title and into the water, and where it falls in, the whole landscape is
 * drawn. Then it comes up as the sun.
 */
export function Hero({ title, text, children, note, over, after = 900, className }: HeroProps) {
  const view = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const land = useRef<HorizonHandle>(null);
  const [gone, setGone] = useState(false);

  const [room, setRoom] = useState<{ level: number; size: number; quiet?: HorizonProps['quiet'] }>({
    level: 0.74,
    size: 1,
  });

  const cut = title.replace(/\.\s*$/, '');
  const at = cut.lastIndexOf(' ') + 1;

  /* The sun takes the room that the words leave. */
  useIsoLayoutEffect(() => {
    const look = () => {
      const box = root.current!;
      const element = view.current!;
      const w = box.offsetWidth;
      const all = box.offsetHeight;
      if (!all) return;
      const sky = element.offsetHeight * 0.62;
      const size = Math.min(1.25, Math.max(0.3, (sky - 30) / 1.55 / Math.min(w * 0.22, 150)));
      const from = box.getBoundingClientRect();
      const range = document.createRange();
      range.setStart(box, 0);
      range.setEndBefore(element);
      let left = w;
      let right = 0;
      let topEdge = all;
      let b = 0;

      for (const rect of range.getClientRects()) {
        if (rect.width > w - 45 || !rect.width) continue;
        left = Math.min(left, rect.left - from.left);
        right = Math.max(right, rect.right - from.left);
        topEdge = Math.min(topEdge, rect.top - from.top);
        b = Math.max(b, rect.bottom - from.top);
      }

      setRoom({
        level: (element.offsetTop + sky) / all,
        size,
        quiet: right > left ? { x: left, y: topEdge, w: right - left, h: b - topEdge } : undefined,
      });
    };

    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(root.current!);
    resizeObserver.observe(view.current!);
    look();
    let dead = false;

    document.fonts.ready.then(() => {
      if (!dead) look();
    });

    return () => {
      dead = true;
      resizeObserver.disconnect();
    };
  }, [title, text, note, over]);

  useEffect(() => {
    let timer = 0;
    let dead = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const viewObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      viewObserver.disconnect();

      document.fonts.ready.then(() => {
        if (!dead)
          timer = window.setTimeout(
            () => {
              const rect = dot.current!.getBoundingClientRect();

              if (
                land.current?.rise({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                  r: rect.width / 2,
                })
              )
                setGone(true);
            },
            calm ? 0 : after,
          );
      });
    });

    viewObserver.observe(root.current!);

    return () => {
      dead = true;
      viewObserver.disconnect();
      clearTimeout(timer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Horizon
      ref={land}
      level={room.level}
      size={room.size}
      quiet={room.quiet}
      wait
      className={cx('pkm-hero', className)}
    >
      <section ref={root}>
        {over && <div className="pkm-hero-over">{over}</div>}
        <h1>
          {cut.slice(0, at)}
          <span className="pkm-hero-end">
            {cut.slice(at)}
            <span className="pkm-sr">.</span>
            <span
              ref={dot}
              className="pkm-hero-dot"
              data-gone={gone || undefined}
              style={{ animationDelay: `${after - 340}ms` }}
              aria-hidden="true"
            />
          </span>
        </h1>
        {text && <div className="pkm-hero-text">{text}</div>}
        {children && <div className="pkm-hero-do">{children}</div>}
        {note && <div className="pkm-hero-note">{note}</div>}
        <div ref={view} className="pkm-hero-view" />
      </section>
    </Horizon>
  );
}
