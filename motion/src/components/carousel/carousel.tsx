import { Children, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { clamp, cx, say } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import './carousel.css';

const WORDS = { back: 'Back', next: 'Next', of: '{n} of {all}', to: 'Go to {n}' };

export type CarouselProps = {
  label: string;
  children: ReactNode;
  /** How wide one of them is: "100%", "280px" or "80%". */
  slide?: string;
  gap?: number;
  onChange?: (index: number) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * Swipe, and the thread below runs along with your finger: it reaches for the next dot before it lets go of
 * the last.
 */
export function Carousel({
  label,
  children,
  slide = '100%',
  gap = 12,
  onChange,
  words,
  className,
}: CarouselProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const items = Children.toArray(children);
  const list = useRef<HTMLUListElement>(null);
  const thread = useRef<SVGLineElement>(null);
  const [stops, setStops] = useState(items.length);
  const [at, setAt] = useState(0);
  const call = useRef(onChange);

  useIsoLayoutEffect(() => {
    call.current = onChange;
  });

  const degrees = stops > 9 ? 180 / stops : 24;

  const step = () => {
    const c = list.current!.children as HTMLCollectionOf<HTMLElement>;
    return c.length > 1 ? Math.abs(c[1].offsetLeft - c[0].offsetLeft) : 1;
  };

  useIsoLayoutEffect(() => {
    const element = list.current!;
    let raf = 0;

    const read = () => {
      raf = 0;
      const steps = Math.max(1, Math.round((element.scrollWidth - element.clientWidth) / step()) + 1);
      setStops(Math.min(steps, items.length));
      const max = element.scrollWidth - element.clientWidth;
      const progress = max > 0 ? clamp(Math.abs(element.scrollLeft) / max, 0, 1) * (steps - 1) : 0;
      const i = Math.min(steps - 1, Math.floor(progress + 1e-4));
      const offset = progress - i;
      const ease = (value: number) => value * value * (3 - 2 * value);
      const a = i + ease(clamp(offset * 1.7 - 0.7, 0, 1));
      const b = i + ease(clamp(offset * 1.7, 0, 1));
      const d = steps > 9 ? 180 / steps : 24;
      thread.current?.setAttribute('x1', String(d / 2 + a * d));
      thread.current?.setAttribute('x2', String(d / 2 + b * d + 0.01));
      setAt(Math.round(progress));
    };

    const soon = () => {
      raf ||= requestAnimationFrame(read);
    };

    read();
    element.addEventListener('scroll', soon, { passive: true });
    const resizeObserver = new ResizeObserver(soon);
    resizeObserver.observe(element);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      element.removeEventListener('scroll', soon);
    };
  }, [items.length, slide, gap]);

  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }

    call.current?.(at);
  }, [at]);

  const go = (i: number) => {
    const element = list.current!;
    const max = element.scrollWidth - element.clientWidth;
    const to = stops > 1 ? (clamp(i, 0, stops - 1) / (stops - 1)) * max : 0;

    element.scrollTo({
      left: getComputedStyle(element).direction === 'rtl' ? -to : to,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      className={cx('pkm-base pkm-reel', className)}
      aria-roledescription="carousel"
      aria-label={label}
    >
      <ul
        ref={list}
        id={id}
        tabIndex={0}
        aria-label={label}
        style={{ gap, '--_slide': slide } as React.CSSProperties}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const d = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
          const target = { ArrowRight: at + d, ArrowLeft: at - d, Home: 0, End: stops - 1 }[event.key];
          if (target === undefined) return;
          event.preventDefault();
          go(target);
        }}
      >
        {items.map((item, i) => (
          <li key={i} aria-label={say(labels.of, { n: i + 1, all: items.length })}>
            {item}
          </li>
        ))}
      </ul>
      {stops > 1 && (
        <div className="pkm-reel-foot">
          <button
            type="button"
            className="pkm-tap"
            aria-label={labels.back}
            aria-controls={id}
            aria-disabled={at === 0 || undefined}
            onClick={() => go(at - 1)}
          >
            <Ink shape="left" size={20} weight={1.6} />
          </button>
          <div className="pkm-reel-dots" style={{ width: degrees * stops }}>
            <svg width={degrees * stops} height="24" aria-hidden="true">
              {Array.from({ length: stops }, (_, i) => (
                <circle key={i} cx={degrees / 2 + i * degrees} cy="12" r={stops > 9 ? 1.5 : 2.5} />
              ))}
              <line ref={thread} y1="12" y2="12" x1={degrees / 2} x2={degrees / 2 + 0.01} />
            </svg>
            {stops <= 9 &&
              Array.from({ length: stops }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={say(labels.to, { n: i + 1 })}
                  aria-current={i === at || undefined}
                  onClick={() => go(i)}
                />
              ))}
          </div>
          <button
            type="button"
            className="pkm-tap"
            aria-label={labels.next}
            aria-controls={id}
            aria-disabled={at === stops - 1 || undefined}
            onClick={() => go(at + 1)}
          >
            <Ink shape="right" size={20} weight={1.6} />
          </button>
        </div>
      )}
      <span className="pkm-sr" role="status">
        {stops > 1 ? say(labels.of, { n: at + 1, all: stops }) : ''}
      </span>
    </section>
  );
}
