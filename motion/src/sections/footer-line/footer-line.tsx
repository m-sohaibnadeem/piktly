import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motionValue } from 'motion/react';
import { cx, useCalm, useSize } from '../../foundation/base';
import { Cord, type CordHandle } from '../../foundation/cord';
import { safeLink } from '../../foundation/link';
import { settle, spring } from '../../foundation/springs';
import './footer-line.css';

export type FooterLineProps = {
  /** Your name or your sign. */
  name: ReactNode;
  /** The point lies under the one that is `here`. */
  links?: { label: string; href: string; here?: boolean }[];
  /** The last small words, such as the year. */
  note?: ReactNode;
  /** What the way up is called. Empty, and there is none. */
  top?: string;
  className?: string;
};

/** How deep the point presses into the string while it rolls. */
const DEEP = 7;

/**
 * The end of a page in one line. The point lies on a string and rolls to where your hand is. Press the way up, and it
 * draws a line to the top of the page and takes you along.
 */
export function FooterLine({ name, links = [], note, top = 'Up', className }: FooterLineProps) {
  const root = useRef<HTMLElement>(null);
  const cord = useRef<CordHandle>(null);
  const point = useRef<HTMLSpanElement>(null);
  const way = useRef<HTMLSpanElement>(null);
  const { w } = useSize(root);
  const calm = useCalm();
  const [over, setOver] = useState<Element | null>(null);
  const [x] = useState(() => motionValue(-1));
  const [y] = useState(() => motionValue(0));

  useEffect(() => {
    const show = () => {
      point.current!.style.translate = `${x.get().toFixed(1)}px ${y.get().toFixed(1)}px`;
    };

    const stops = [x.on('change', show), y.on('change', show)];
    return () => stops.forEach((stop) => stop());
  }, [x, y]);

  useEffect(() => {
    if (!w) return;
    const string = cord.current!;
    const box = root.current!.getBoundingClientRect();
    const rest =
      root.current!.querySelector('[aria-current]') ?? root.current!.querySelector('.pkm-fline-name');
    const spot = (over ?? rest)!.getBoundingClientRect();
    const to = spot.left - box.left + spot.width / 2;

    if (calm || x.get() < 0) {
      x.jump(to);
      point.current!.style.translate = `${to}px 0`;
      return;
    }

    if (Math.abs(to - x.get()) < 1) return;
    const down = animate(y, DEEP, spring(700, 36));
    const press = x.on('change', (now) => string.hold(now / w, y.get()));

    const roll = animate(x, to, {
      ...settle,
      restDelta: 2,
      restSpeed: 20,
      onComplete() {
        press();
        string.hold(to / w);
        string.pluck(to / w, -150);
        animate(y, 0, spring(420, 14));
      },
    });

    return () => {
      press();
      down.stop();
      roll.stop();
      string.hold(0.5);
    };
  }, [over, w, calm, x, y]);

  const up = () => {
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (calm) return;
    const line = way.current!;
    const button = line.parentElement!.getBoundingClientRect();
    line.style.left = `${button.left + button.width / 2}px`;
    line.style.height = `${button.top}px`;
    line.style.top = '0';
    const drawn = animate(
      line,
      { scaleY: [0, 1], transformOrigin: '50% 100%' },
      { duration: 0.42, ease: [0.5, 0, 0.2, 1] },
    );
    void drawn.then(() =>
      animate(
        line,
        { scaleY: [1, 0], transformOrigin: '50% 0%' },
        { duration: 0.38, delay: 0.1, ease: [0.5, 0, 0.2, 1] },
      ),
    );
  };

  const watch = {
    onPointerOver: (event: { target: EventTarget }) =>
      setOver((event.target as Element).closest('a, button') ?? over),
    onPointerLeave: () => setOver(null),
    onFocus: (event: { target: EventTarget }) => setOver((event.target as Element).closest('a, button')),
    onBlur: () => setOver(null),
  };

  return (
    <footer ref={root} className={cx('pkm-base pkm-fline', className)} {...watch}>
      <Cord ref={cord} />
      <span ref={point} className="pkm-fline-point" aria-hidden="true" />
      <div className="pkm-fline-name">{name}</div>
      {links.length > 0 && (
        <ul>
          {links.map((link) => (
            <li key={link.href + link.label}>
              <a href={safeLink(link.href)} aria-current={link.here ? 'page' : undefined}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="pkm-fline-end">
        {note && <small>{note}</small>}
        {top && (
          <button type="button" onClick={up}>
            {top}
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5m-5.5 5.5L12 5l5.5 5.5" />
            </svg>
            <span ref={way} className="pkm-fline-way" aria-hidden="true" />
          </button>
        )}
      </div>
    </footer>
  );
}
