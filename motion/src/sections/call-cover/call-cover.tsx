import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx, useCalm, useSize } from '../../foundation/base';
import type { Pattern } from '../../foundation/bath';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { glide, settle } from '../../foundation/springs';
import { Marble, type MarbleHandle } from '../../backgrounds/marble/marble';
import { SectionTitle } from '../../components/section-title/section-title';
import './call-cover.css';

export type CallCoverProps = {
  title: string;
  text?: ReactNode;
  /** What is on the label of the book. */
  book: { title: string; by?: string };
  /** What to do with it when it is made, such as a button to order it. */
  action?: ReactNode;
  /** A line beside the action, such as the price. */
  note?: ReactNode;
  /** Your own inks and what they are called. Without them there are four. */
  inks?: { name: string; colour: string }[];
  /** It begins as this sheet. Then it is changed. */
  seed?: string;
  /** Somebody has lifted a sheet: here it is, for example to send it with the order. */
  onCover?: (paper: HTMLCanvasElement) => void;
  labels?: Partial<typeof LABELS>;
  heading?: 2 | 3;
  className?: string;
};

const LABELS = {
  tray: 'A tray of water with ink on it',
  inks: 'Inks',
  ink1: 'Night',
  ink2: 'Rain',
  ink3: 'Straw',
  ink4: 'Milk',
  combs: 'Combs',
  combed: 'Straight comb',
  waves: 'Waves',
  curls: 'Curls',
  clear: 'Clear water',
  lift: 'Lift the paper',
  again: 'Make another one',
  made: 'Your cover is made',
};

const COMBS: { pattern: Pattern & keyof typeof LABELS; d: string }[] = [
  { pattern: 'combed', d: 'M4 6.5H20M4 12H20M4 17.5H20' },
  { pattern: 'waves', d: 'M4 8q2.7-4 5.3 0t5.3 0 5.4 0M4 16q2.7-4 5.3 0t5.3 0 5.4 0' },
  { pattern: 'curls', d: 'M20 12a8 8 0 1 0-8 8 5.5 5.5 0 0 0 0-11 3 3 0 0 0 0 6' },
];

/**
 * Make the cover yourself. Let ink fall on the water, draw through it, and comb it. Then lift the paper:
 * what was on the water is on the sheet, and the sheet goes around the book.
 */
export function CallCover({
  title,
  text,
  book,
  action,
  note,
  inks,
  seed = 'yours',
  onCover,
  labels,
  heading = 2,
  className,
}: CallCoverProps) {
  const words = { ...LABELS, ...labels };
  const tray = useRef<HTMLDivElement>(null);
  const water = useRef<MarbleHandle>(null);
  const pots = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(tray);
  const [ink, setInk] = useState(0);
  const [drops, setDrops] = useState(0);
  /** The sheet that has been lifted. */
  const [sheet, setSheet] = useState<HTMLCanvasElement | null>(null);
  const hand = useRef<{ id: number; x: number; y: number; draws: boolean } | null>(null);
  const names = inks?.map((one) => one.name) ?? [words.ink1, words.ink2, words.ink3, words.ink4];

  const down = (event: PointerEvent) => {
    if (sheet || event.button || (event.target as Element).closest('button, a')) return;
    tray.current!.setPointerCapture(event.pointerId);
    hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, draws: false };
  };

  const move = (event: PointerEvent) => {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    const far = Math.hypot(event.clientX - now.x, event.clientY - now.y);
    if (far < (now.draws ? 5 : 9)) return;
    water.current!.draw(now, { x: event.clientX, y: event.clientY });
    hand.current = { id: now.id, x: event.clientX, y: event.clientY, draws: true };
  };

  const up = (event: PointerEvent) => {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    hand.current = null;
    if (!now.draws && event.type === 'pointerup') water.current!.drop({ x: now.x, y: now.y }, ink);
  };

  /** A pot is taken, and lets one drop fall over the water. */
  const pour = (i: number) => {
    setInk(i);
    const rect = tray.current!.getBoundingClientRect();
    const turn = drops * 2.4;
    const far = Math.min(rect.width, rect.height) * (0.1 + (drops % 5) * 0.055);
    water.current!.drop(
      {
        x: rect.left + rect.width / 2 + Math.cos(turn) * far * 1.6,
        y: rect.top + (rect.height - 90) / 2 + Math.sin(turn) * far,
      },
      i,
    );
  };

  const choose = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(tray.current!).direction === 'rtl' ? -1 : 1;
    const by = { ArrowRight: rtl, ArrowLeft: -rtl }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = (ink + by + names.length) % names.length;
    setInk(next);
    pots.current!.querySelectorAll('button')[next].focus();
  };

  const lift = () => {
    const paper = document.createElement('canvas');
    /* It is painted as large as the tray is. */
    Object.assign(paper.style, {
      position: 'absolute',
      width: `${w}px`,
      height: `${h}px`,
      visibility: 'hidden',
    });
    tray.current!.append(paper);
    water.current!.print(paper);
    paper.remove();
    paper.removeAttribute('style');
    setSheet(paper);
    water.current!.clear();
    onCover?.(paper);
  };

  return (
    <section className={cx('pkm-base pkm-make', className)}>
      <div className="pkm-make-words">
        <SectionTitle title={title} text={text} heading={heading} />
      </div>
      <div
        ref={tray}
        className="pkm-make-tray"
        role="group"
        aria-label={words.tray}
        data-lifted={sheet ? '' : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <Marble
          ref={water}
          pattern="stones"
          size={26}
          seed={seed}
          hand={false}
          one={false}
          inks={inks?.map((one) => one.colour)}
          onDrops={setDrops}
        >
          <div className="pkm-make-tools" inert={!!sheet}>
            <div ref={pots} role="radiogroup" aria-label={words.inks} onKeyDown={choose}>
              {names.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={i === ink}
                  aria-label={name}
                  tabIndex={i === ink ? 0 : -1}
                  onClick={() => pour(i)}
                >
                  <i data-ink={inks ? undefined : i + 1} style={inks && { color: inks[i].colour }} />
                </button>
              ))}
            </div>
            <div role="group" aria-label={words.combs}>
              {COMBS.map(({ pattern, d }) => (
                <button
                  key={pattern}
                  type="button"
                  className="pkm-tap"
                  aria-label={words[pattern]}
                  disabled={!drops}
                  onClick={() => water.current!.comb(pattern)}
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d={d} />
                  </svg>
                </button>
              ))}
              <button
                type="button"
                className="pkm-pill"
                data-small
                data-quiet
                disabled={!drops}
                onClick={() => water.current!.clear()}
              >
                {words.clear}
              </button>
            </div>
            <button type="button" className="pkm-pill" data-strong disabled={!drops} onClick={lift}>
              {words.lift}
            </button>
          </div>
        </Marble>
        <AnimatePresence>
          {sheet && <Cover key="cover" sheet={sheet} book={book} from={{ w, h }} />}
        </AnimatePresence>
        <AnimatePresence>
          {sheet && (
            <motion.div
              className="pkm-make-done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { ...glide, delay: 0.75 } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
            >
              <span className="pkm-sr" role="status">
                {words.made}
              </span>
              {note && <span>{note}</span>}
              <div>
                <button type="button" className="pkm-pill" onClick={() => setSheet(null)}>
                  {words.again}
                </button>
                {action}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/** The sheet comes off the water, and goes around a book. */
function Cover({
  sheet,
  book,
  from,
}: {
  sheet: HTMLCanvasElement;
  book: CallCoverProps['book'];
  from: { w: number; h: number };
}) {
  const place = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const tall = Math.min(330, from.h - 150);
  const wide = Math.round(tall * 0.71);
  const top = Math.max(22, (from.h - 96 - tall) / 2);

  useIsoLayoutEffect(() => {
    place.current!.replaceChildren(sheet);
  }, [sheet]);

  useEffect(() => {
    /* Whoever has made it with the keyboard goes on from here. */
    if (document.activeElement === document.body)
      place
        .current!.closest('section')
        ?.querySelector<HTMLElement>('.pkm-make-done button')
        ?.focus({ preventScroll: true });
  }, []);

  const flat = { left: 0, top: 0, width: from.w, height: from.h, rotateX: 0, rotateZ: 0, y: 0 };
  const done = { left: (from.w - wide) / 2, top, width: wide, height: tall, rotateX: 0, rotateZ: -2, y: 0 };

  return (
    <motion.div
      className="pkm-make-cover"
      initial={calm ? done : flat}
      animate={calm ? done : { ...done, rotateX: [0, 26, 0], y: [0, -26, 0] }}
      exit={
        calm
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              scale: 0.05,
              y: from.h - top - tall / 2 - 50,
              opacity: 0,
              transition: { ...glide, opacity: { duration: 0.12, delay: 0.24 } },
            }
      }
      transition={
        calm
          ? { duration: 0 }
          : {
              ...settle,
              delay: 0.34,
              rotateX: { duration: 0.9, times: [0, 0.36, 1], ease: ['easeOut', 'easeInOut'] },
              y: { duration: 0.9, times: [0, 0.36, 1], ease: ['easeOut', 'easeInOut'] },
            }
      }
    >
      <div ref={place} />
      <motion.i
        initial={{ scaleX: calm ? 1 : 0 }}
        animate={{ scaleX: 1 }}
        transition={calm ? { duration: 0 } : { ...glide, delay: 0.86 }}
      />
      <motion.span
        initial={{ opacity: calm ? 1 : 0, scale: calm ? 1 : 1.5, rotate: calm ? 0 : 5 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={calm ? { duration: 0 } : { ...glide, delay: 1.02 }}
      >
        <strong>{book.title}</strong>
        {book.by && <small>{book.by}</small>}
      </motion.span>
    </motion.div>
  );
}
