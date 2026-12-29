import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx, useCalm } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { safeLink } from '../../foundation/link';
import { Meadow, type MeadowHandle } from '../../backgrounds/meadow/meadow';
import './closing.css';

export type ClosingProps = {
  /** Without a full stop. That one comes by itself. */
  title: string;
  text?: ReactNode;
  /** Buttons. */
  children?: ReactNode;
  /** Your name or your sign. */
  name?: ReactNode;
  links?: { title: string; items: { label: string; href: string }[] }[];
  /** The last small line. */
  note?: ReactNode;
  /** Without the meadow, when your page has something of its own behind it. */
  bare?: boolean;
  className?: string;
};

/**
 * The end of a page. A meadow grows, one flower lets go of its light, and that light flies up and becomes
 * the full stop of the last sentence.
 */
export function Closing({ title, text, children, name, links = [], note, bare, className }: ClosingProps) {
  const land = useRef<MeadowHandle>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [here, setHere] = useState(false);
  const still = useCalm() || bare;
  const [level, setLevel] = useState(0.62);
  const cut = title.replace(/\.\s*$/, '');
  const at = cut.lastIndexOf(' ') + 1;

  useEffect(() => {
    if (still) return;

    let grown = 0;
    let read = false;
    let timer = 0;
    let sent = false;
    let dead = false;

    const send = () => {
      if (dead || sent || !grown || !read) return;
      clearTimeout(timer);

      timer = window.setTimeout(
        () => {
          if (dead || sent || !dot.current) return;
          sent = true;
          const rect = dot.current.getBoundingClientRect();

          if (
            !land.current?.send(
              { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 },
              () => {
                if (!dead) setHere(true);
              },
            )
          )
            setHere(true);
        },
        Math.max(0, grown + 1900 - performance.now()),
      );
    };

    const viewObserver = new IntersectionObserver(
      (list) => {
        for (const entry of list) {
          if (entry.target === view.current && entry.isIntersecting && !grown) {
            const rect = entry.target.getBoundingClientRect();
            grown = performance.now();

            if (!land.current?.grow({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.5 })) {
              sent = true;
              setHere(true);
            }
          }

          if (entry.target === head.current) read = entry.isIntersecting;
        }

        send();
      },
      { threshold: 0.3 },
    );

    viewObserver.observe(view.current!);
    viewObserver.observe(head.current!);

    return () => {
      dead = true;
      viewObserver.disconnect();
      clearTimeout(timer);
    };
  }, [still]);

  useIsoLayoutEffect(() => {
    const element = view.current!;
    const box = element.parentElement!;

    const look = () => {
      if (box.offsetHeight) setLevel(+((element.offsetTop + 74) / box.offsetHeight).toFixed(4));
    };

    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(box);
    resizeObserver.observe(element);
    look();
    return () => resizeObserver.disconnect();
  }, []);

  const last = (
    <section data-stone={bare ? '' : undefined} data-bare={bare || undefined}>
      <h2 ref={head}>
        {cut.slice(0, at)}
        <span className="pkm-close-end">
          {cut.slice(at)}
          <span className="pkm-sr">.</span>
          <span
            ref={dot}
            className="pkm-close-dot"
            data-here={here || still || undefined}
            aria-hidden="true"
          />
        </span>
      </h2>
      {text && <div className="pkm-close-text">{text}</div>}
      {children && <div className="pkm-close-do">{children}</div>}
      <div ref={view} className="pkm-close-view" />
    </section>
  );

  return (
    <div className={cx('pkm-base pkm-close', className)}>
      {bare ? (
        last
      ) : (
        <Meadow ref={land} wait level={level} star={0.5}>
          {last}
        </Meadow>
      )}
      {(name || links.length > 0 || note) && (
        <footer>
          <div className="pkm-close-name">
            {name && <strong>{name}</strong>}
            {note && <small>{note}</small>}
          </div>
          {links.map((link) => (
            <nav key={link.title} aria-label={link.title}>
              <b>{link.title}</b>
              <ul>
                {link.items.map((item) => (
                  <li key={item.href + item.label}>
                    <a href={safeLink(item.href)}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </footer>
      )}
    </div>
  );
}
