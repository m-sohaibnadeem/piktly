import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { clamp, cx, say, useCalm, useChange, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { hold } from '../../foundation/hold';
import { Ink } from '../../foundation/ink';
import { feel, settle } from '../../foundation/springs';
import { createLine, type Line } from './line';
import './picture-line.css';

export type HungPicture = {
  title: string;
  text?: ReactNode;
  /** An address, or something that is drawn. A drawing fills its box: give an SVG a `viewBox`. */
  src?: string;
  drawing?: ReactNode;
  /** What is to be seen on it. Without it, the title says it. */
  alt?: string;
  /** Its width for a height of 1. */
  ratio?: number;
};

export type PictureLineProps = {
  pictures: HungPicture[];
  /** Which one somebody has taken down to look at. Null: none. */
  open?: number | null;
  defaultOpen?: number | null;
  onOpen?: (open: number | null) => void;
  /** How high they are on the line, in pixels. */
  tall?: number;
  /** What hangs here, for people who hear the page. */
  label: string;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = {
  look: 'Look at {title}',
  back: 'Hang it back',
  before: 'The one before',
  after: 'The next one',
};

const GAP = 40;
const DROP = 26;

/** The white around it, as a part of its height. */
const EDGE = 0.05;

type Box = { left: number; top: number; width: number };

/**
 * Pictures on a string, with pegs. They swing when the page goes by. Take one down, and it comes to you, while the string springs
 * up without it. Then it is hung back.
 */
export function PictureLine({
  pictures,
  open: given,
  defaultOpen = null,
  onOpen,
  tall = 196,
  label,
  labels,
  className,
}: PictureLineProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const thread = useRef<SVGPathElement>(null);
  const front = useRef<HTMLDialogElement>(null);
  const { w } = useSize(root);
  const [open, setOpen] = useValue(given, defaultOpen, onOpen);
  /** Those on their way back to the string. */
  const [homeward, setHomeward] = useState<number[]>([]);
  const wake = useRef<() => void>(() => {});
  const line = useRef<Line | null>(null);
  const away = useRef<Set<number>>(new Set());

  useChange(open, (before) => {
    if (before !== null) setHomeward((all) => [...all.filter((i) => i !== open), before]);
    else setHomeward((all) => all.filter((i) => i !== open));
  });

  const { widths, places, total } = useMemo(() => {
    const all = pictures.map((picture) => Math.round(tall * clamp(picture.ratio ?? 1, 0.4, 2.4)));
    const before = (i: number) => all.slice(0, i).reduce((sum, width) => sum + width + GAP, 0);
    return {
      widths: all,
      places: all.map((width, i) => before(i) + width / 2),
      total: Math.max(0, before(all.length) - GAP),
    };
  }, [pictures, tall]);

  const spare = Math.max(26, (w - total) / 2);
  const out = useMemo(() => [...new Set([...homeward, ...(open === null ? [] : [open])])], [homeward, open]);

  /** The picture as it hangs, before anything has been measured. */
  const first = useMemo(
    () => createLine(places, -spare, total + spare, 20 + places.length * 2),
    [places, spare, total],
  );

  useIsoLayoutEffect(() => {
    line.current = createLine(places, -spare, total + spare, 20 + places.length * 2);
    for (const i of away.current) line.current.heavy[i] = 0.08;
    line.current.rest();
    wake.current();
  }, [places, spare, total]);

  useEffect(() => {
    const element = root.current!;
    const eye = createEye(element);
    let last = 0;
    let runs = false;
    let top = element.getBoundingClientRect().top;
    let side = list.current!.parentElement!.scrollLeft;

    const paint = () => {
      const now = line.current!;
      thread.current!.setAttribute('d', now.path());

      list.current!.querySelectorAll<HTMLElement>(':scope > li').forEach((item, i) => {
        item.style.transform = `translateY(${now.y[i + 1].toFixed(2)}px) rotate(${now.turn[i].toFixed(2)}deg)`;
      });
    };

    const frame = (ms: number) => {
      const dt = last ? Math.min(0.04, (ms - last) / 1000) * feel().pace : 0.004;
      last = ms;
      const most = line.current!.step(dt);
      paint();

      if (most < 0.5) {
        runs = false;
        last = 0;
        return;
      }

      eye.next(frame);
    };

    const quiet = matchMedia('(prefers-reduced-motion: reduce)');

    wake.current = () => {
      if (quiet.matches) {
        line.current?.rest();
        paint();
        return;
      }

      if (runs || !line.current) return;
      runs = true;
      eye.next(frame);
    };

    /* The page goes by, and there is a little wind. */
    const scroll = () => {
      const [now, across] = [element.getBoundingClientRect().top, list.current!.parentElement!.scrollLeft];
      const by = clamp((now - top) * 0.34 + (side - across) * 1.1, -26, 26);
      [top, side] = [now, across];
      if (!line.current || now > innerHeight || now + element.offsetHeight < 0 || Math.abs(by) < 0.2) return;
      line.current.turn.forEach((_, i) => line.current!.push(i, by * (0.6 + ((i * 7) % 5) * 0.2)));
      wake.current();
    };

    addEventListener('scroll', scroll, { passive: true, capture: true });
    wake.current();

    return () => {
      removeEventListener('scroll', scroll, { capture: true });
      wake.current = () => {};
      eye.end();
    };
  }, []);

  /* What has been taken down does not pull any more. */
  useIsoLayoutEffect(() => {
    const now = line.current!;

    pictures.forEach((_, i) => {
      const gone = out.includes(i);
      if (gone === away.current.has(i)) return;
      now.heavy[i] = gone ? 0.08 : 1;
      if (gone) away.current.add(i);
      else away.current.delete(i);
      if (gone) now.strike(i, -160);
      else now.push(i, i % 2 ? 46 : -46);
    });

    wake.current();
  }, [out, pictures]);

  const shows = out.length > 0;

  useEffect(() => {
    const dialog = front.current!;

    if (shows) return hold();
    if (dialog.open) dialog.close();
  }, [shows]);

  const boxOf = useCallback((i: number): Box & { turn: number } => {
    const item = list.current!.children[i] as HTMLElement;
    const card = item.querySelector<HTMLElement>('.pkm-hung-card')!;
    const rect = card.getBoundingClientRect();
    /* The box of something turned is larger than the thing: go from its middle. */
    const [x, y] = [rect.left + rect.width / 2, rect.top + rect.height / 2];
    return {
      left: x - card.offsetWidth / 2,
      top: y - card.offsetHeight / 2,
      width: card.offsetWidth,
      turn: line.current?.turn[i] ?? 0,
    };
  }, []);

  const go = (by: number) => {
    if (open !== null && pictures.length > 1) setOpen((open + by + pictures.length) % pictures.length);
  };

  const chosen = open === null ? null : pictures[open];

  return (
    <div ref={root} className={cx('pkm-base pkm-hung', className)}>
      <div className="pkm-hung-room" style={{ height: tall * (1 + EDGE * 2) + DROP + 96 }}>
        <ul ref={list} aria-label={label} style={{ width: total }}>
          {pictures.map((picture, i) => (
            <li
              key={picture.title + i}
              style={{
                left: places[i],
                transform: `translateY(${first.y[i + 1].toFixed(2)}px)`,
              }}
              data-out={out.includes(i) || undefined}
            >
              <button
                type="button"
                aria-label={say(text.look, { title: picture.title })}
                style={{ width: widths[i] + tall * EDGE * 2, marginLeft: -widths[i] / 2 - tall * EDGE }}
                onPointerMove={(event) => {
                  if (event.pointerType === 'touch' || calm) return;
                  line.current!.push(i, clamp(event.movementX, -14, 14) * -2.4);
                  wake.current();
                }}
                onClick={() => setOpen(i)}
              >
                <Card picture={picture} />
              </button>
              <svg className="pkm-hung-peg" viewBox="0 0 14 32" width="14" height="32" aria-hidden="true">
                <rect x="1.5" y="0.5" width="5" height="30" rx="1.6" />
                <rect x="7.5" y="0.5" width="5" height="30" rx="1.6" />
                <path d="M0.8 11.5H13.2" />
              </svg>
            </li>
          ))}
        </ul>
        <svg className="pkm-hung-line" aria-hidden="true" style={{ width: total }}>
          <path ref={thread} d={first.path()} />
        </svg>
      </div>
      <dialog
        ref={front}
        className="pkm-hung-front"
        data-on={open !== null || undefined}
        aria-labelledby={id}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(null);
        }}
        onClick={(event) => {
          if (!(event.target as Element).closest('figure, .pkm-hung-words')) setOpen(null);
        }}
        onKeyDown={(event) => {
          const rtl = getComputedStyle(root.current!).direction === 'rtl' ? -1 : 1;
          if (event.key === 'ArrowRight') go(rtl);
          if (event.key === 'ArrowLeft') go(-rtl);
        }}
      >
        {out.map((i) => (
          <Taken
            key={i}
            picture={pictures[i]}
            calm={calm}
            home={i !== open}
            from={() => boxOf(i)}
            onHome={() => setHomeward((all) => all.filter((one) => one !== i))}
          />
        ))}
        <div className="pkm-hung-words">
          <motion.div key={open ?? 'none'} initial={{ opacity: 0 }} animate={{ opacity: chosen ? 1 : 0 }}>
            <b id={id}>{chosen?.title}</b>
            {chosen?.text && <p>{chosen.text}</p>}
          </motion.div>
          <div>
            {pictures.length > 1 && (
              <button type="button" className="pkm-tap" aria-label={text.before} onClick={() => go(-1)}>
                <Ink shape="left" size={20} still />
              </button>
            )}
            <button type="button" className="pkm-pill" onClick={() => setOpen(null)}>
              {text.back}
            </button>
            {pictures.length > 1 && (
              <button type="button" className="pkm-tap" aria-label={text.after} onClick={() => go(1)}>
                <Ink shape="right" size={20} still />
              </button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}

/** A print: a picture, and white paper around it. */
function Card({ picture }: { picture: HungPicture }) {
  return (
    <span
      className="pkm-hung-card"
      style={{ aspectRatio: `${clamp(picture.ratio ?? 1, 0.4, 2.4) + EDGE * 2} / ${1 + EDGE * 2}` }}
    >
      <span>
        {picture.src ? (
          <img src={picture.src} alt={picture.alt ?? picture.title} draggable={false} />
        ) : (
          picture.drawing
        )}
      </span>
    </span>
  );
}

/** The one that has been taken down. It is as large as the window lets it be. */
function Taken({
  picture,
  home,
  calm,
  from,
  onHome,
}: {
  picture: HungPicture;
  home: boolean;
  calm: boolean;
  from: () => Box & { turn: number };
  onHome: () => void;
}) {
  const figure = useRef<HTMLElement>(null);
  const [x, y, scale, rotate] = [useMotionValue(0), useMotionValue(0), useMotionValue(1), useMotionValue(0)];
  const call = useRef({ from, onHome });
  const begun = useRef(false);

  useIsoLayoutEffect(() => {
    call.current = { from, onHome };
  });

  useIsoLayoutEffect(() => {
    const element = figure.current!;
    const dialog = element.closest('dialog')!;

    /* It has to be open before anything in it can be measured. */
    if (!dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('.pkm-pill')?.focus({ preventScroll: true });
    }

    const box = call.current.from();
    const small = box.width / element.offsetWidth;
    const at = {
      x: box.left + box.width / 2 - element.offsetLeft - element.offsetWidth / 2,
      y: box.top + (element.offsetHeight * small) / 2 - element.offsetTop - element.offsetHeight / 2,
    };

    if (!begun.current) {
      begun.current = true;
      x.set(at.x);
      y.set(at.y);
      scale.set(small);
      rotate.set(box.turn);
    }

    const goal = home ? [at.x, at.y, small, box.turn] : [0, 0, 1, 0];
    const how = calm ? { duration: 0 } : settle;
    const all = [x, y, scale, rotate].map((value, i) => animate(value, goal[i], how));
    let live = true;
    if (home) Promise.all(all).then(() => live && call.current.onHome());

    return () => {
      live = false;
      all.forEach((one) => one.stop());
    };
  }, [home, calm, x, y, scale, rotate]);

  return (
    <motion.figure
      ref={figure}
      style={{ x, y, scale, rotate, ['--_ratio' as string]: clamp(picture.ratio ?? 1, 0.4, 2.4) }}
      data-home={home || undefined}
    >
      <Card picture={picture} />
    </motion.figure>
  );
}
