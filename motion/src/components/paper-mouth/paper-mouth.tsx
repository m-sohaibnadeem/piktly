import { useEffect, useId, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { cx, useCalm, useValue } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { corner, glide, settle, snap } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { PaperEyes, type Look, type Mood } from '../paper-eyes/paper-eyes';
import { PaperSlip, PaperThing } from '../paper-things/paper-things';
import { useLift, useRoom } from './room';
import './paper-mouth.css';

const WORDS = { close: 'Close', news: '{n} new' };

export type PaperMouthProps = {
  /** What the button does, for people who can't see it: "Ask Askerby". */
  label: string;
  /** Who it is. Stands beside the eyes when the mouth is open. */
  title: string;
  /** A few words under the name. */
  text?: string;
  /** What is in the open mouth. Whatever can be written in first gets the keyboard. */
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  mood?: Mood;
  look?: Look;
  /** How many new things wait inside. It holds them up on a slip of paper. */
  news?: number;
  /** Somebody who stands behind it and looks over the edge. */
  behind?: ReactNode;
  /** In the corner of the window, or of the box around it. That box needs `position: relative`. */
  place?: 'corner' | 'here';
  /** A selector for something at the end of the page that it should not cover. It goes up with that. */
  above?: string;
  width?: number;
  height?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const FACE = 64;
const HEAD = 72;
const EDGE = 8;
/** How much of whoever stands behind it is seen over the edge. */
const PEEK = 72;
/** The mouth of the closed face, wide and high. */
const MOUTHS: Record<Mood, [number, number]> = {
  waits: [18, 7],
  asks: [10, 10],
  happy: [24, 13],
  rests: [14, 4],
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A face in the corner. Press it, and its mouth opens: that is the room for whatever you put in. */
export function PaperMouth({
  label,
  title,
  text,
  children,
  open: given,
  defaultOpen = false,
  onOpenChange,
  mood = 'waits',
  look,
  news = 0,
  behind,
  place = 'corner',
  above,
  width = 392,
  height = 620,
  words,
  className,
}: PaperMouthProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const [open, setOpen] = useValue(given, defaultOpen, onOpenChange);
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<HTMLButtonElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const room = useRoom(root, place, width, height, behind ? PEEK : 0);
  const side = room?.rtl ? -1 : 1;

  /* From 0, a face, to 1, an open mouth. Everything below follows from it, so it can turn round at any time. */
  const p = useMotionValue(defaultOpen || given ? 1 : 0);
  const w = useMotionValue(width);
  const h = useMotionValue(height);
  const up = useMotionValue(0);
  const lift = useMotionValue(0);
  const mouthW = useMotionValue(MOUTHS.waits[0]);
  const mouthH = useMotionValue(MOUTHS.waits[1]);
  useLift(place === 'corner' ? above : undefined, room?.gap ?? 24, lift);

  const small = (goal: Mood) => {
    animate(mouthW, MOUTHS[goal][0], calm ? { duration: 0 } : snap);
    animate(mouthH, MOUTHS[goal][1], calm ? { duration: 0 } : snap);
  };

  useEffect(() => {
    const move = animate(p, open ? 1 : 0, calm ? { duration: 0 } : glide);
    return () => move.stop();
  }, [open, calm, p]);

  useEffect(() => {
    if (!room) return;
    const how = calm || p.get() < 0.01 ? { duration: 0 } : glide;
    const moves = [animate(w, room.w, how), animate(h, room.h, how), animate(up, room.up, how)];
    return () => moves.forEach((move) => move.stop());
  }, [room, calm, p, w, h, up]);

  useEffect(() => {
    const moves = [
      animate(mouthW, MOUTHS[mood][0], calm ? { duration: 0 } : snap),
      animate(mouthH, MOUTHS[mood][1], calm ? { duration: 0 } : snap),
    ];
    return () => moves.forEach((move) => move.stop());
  }, [mood, calm, mouthW, mouthH]);

  /* The keyboard goes in with you, and comes back to the face. On a phone, it waits until you touch the line. */
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (!open) {
      const { activeElement } = document;
      if (!activeElement || activeElement === document.body || root.current?.contains(activeElement))
        press.current!.focus({ preventScroll: true });
      return;
    }
    const line = matchMedia('(pointer: fine)').matches
      ? inside.current!.querySelector<HTMLElement>('textarea, input')
      : null;
    (line ?? inside.current!).focus({ preventScroll: true });
  }, [open]);

  /* Escape closes it, also when the button that had the keyboard is gone. It does nothing for the rest of the page. */
  useEffect(() => {
    if (!open) return;
    const keys = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const { activeElement } = document;
      if (activeElement === document.body || root.current?.contains(activeElement)) setOpen(false);
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [open, setOpen]);

  const y = useTransform(() => -lift.get() * (1 - p.get()) - up.get() * p.get());
  const faceW = useTransform(() => mix(FACE, w.get(), p.get()));
  const faceH = useTransform(() => mix(FACE, h.get(), p.get()));
  const roomW = useTransform(() => Math.max(0, mix(mouthW.get(), w.get() - EDGE * 2, p.get())));
  const roomH = useTransform(() => Math.max(0, mix(mouthH.get(), h.get() - HEAD - EDGE, p.get())));
  const roomX = useTransform(() => -side * mix((FACE - mouthW.get()) / 2, EDGE, p.get()));
  const roomLow = useTransform(() => mix(17 - mouthH.get() / 2, EDGE, p.get()));
  const upper = useTransform(() => corner(mix(3, 24, p.get())));
  const lower = useTransform(() => corner(mix(12, 24, p.get())));
  const last = useTransform(() => corner(mix(12, 6, p.get())));
  const dark = useTransform(p, [0, 0.3], [1, 0]);
  const shown = useTransform(p, [0.45, 0.9], [0, 1]);
  const eyesX = useTransform(() => -side * mix(FACE / 2, w.get() / 2, p.get()));
  const eyesY = useTransform(() => -mix(40, h.get() - HEAD / 2, p.get()));
  const eyesSize = useTransform(p, [0, 1], [0.7, 1]);
  const behindY = useTransform(() => -mix(8, h.get() + PEEK - 92, p.get()));
  const behindX = useTransform(() => -side * mix(-5, 58, p.get()));
  const headLow = useTransform(() => faceH.get() - HEAD);
  const behindSize = useTransform(p, [0, 1], [0.4, 1]);

  const heard = labels.news.replace('{n}', String(news));

  return (
    <motion.div
      ref={root}
      className={cx('pkm-base pkm-mouth', className)}
      data-place={place}
      data-open={open || undefined}
      data-ready={!!room || undefined}
      style={{ y, ['--_gap' as string]: `${room?.gap ?? 24}px` }}
    >
      <motion.div
        className="pkm-mouth-behind"
        aria-hidden="true"
        style={{ x: behindX, y: behindY, scale: behindSize }}
      >
        <motion.div
          initial={false}
          animate={{ y: behind ? 0 : 96 }}
          transition={calm ? { duration: 0 } : settle}
        >
          {behind}
        </motion.div>
      </motion.div>

      <motion.div
        className="pkm-mouth-news"
        aria-hidden="true"
        initial={false}
        animate={
          news && !open
            ? { x: 0, y: 0, rotate: -9 * side, scale: 1 }
            : { x: 18 * side, y: 46, rotate: 0, scale: 0.75 }
        }
        transition={calm ? { duration: 0 } : settle}
      >
        <PaperThing size={52}>
          <PaperSlip text={news > 9 ? '9+' : String(news || 1)} />
        </PaperThing>
      </motion.div>

      <motion.div className="pkm-mouth-face" style={{ width: faceW, height: faceH }} />
      <motion.div
        className="pkm-mouth-eyes"
        aria-hidden="true"
        style={{ x: eyesX, y: eyesY, scale: eyesSize }}
      >
        <PaperEyes size={56} mood={mood} look={look} />
      </motion.div>

      <div id={id} role="dialog" aria-label={title} inert={!open}>
        <motion.div
          className="pkm-mouth-head"
          style={{ opacity: shown, width: faceW, height: HEAD, bottom: headLow }}
        >
          <p>
            <b>
              <span className="pkm-sr">{title}</span>
              <Written text={title} />
            </b>
            {text && (
              <span>
                <span className="pkm-sr">{text}</span>
                <Written text={text} />
              </span>
            )}
          </p>
          <button type="button" className="pkm-tap" aria-label={labels.close} onClick={() => setOpen(false)}>
            <Ink shape="more" size={20} weight={1.8} />
          </button>
        </motion.div>
        <motion.div
          className="pkm-mouth-room"
          style={{
            width: roomW,
            height: roomH,
            bottom: roomLow,
            x: roomX,
            borderTopLeftRadius: upper,
            borderTopRightRadius: upper,
            borderBottomLeftRadius: side > 0 ? lower : last,
            borderBottomRightRadius: side > 0 ? last : lower,
          }}
        >
          <motion.div
            ref={inside}
            tabIndex={-1}
            className="pkm-mouth-inside"
            style={{
              opacity: shown,
              width: (room?.w ?? width) - EDGE * 2,
              height: (room?.h ?? height) - HEAD - EDGE,
            }}
          >
            {children}
          </motion.div>
          <motion.i style={{ opacity: dark }} />
        </motion.div>
      </div>

      <button
        ref={press}
        type="button"
        className="pkm-mouth-press"
        aria-label={news ? `${label}, ${heard}` : label}
        aria-expanded={open}
        aria-controls={id}
        inert={open}
        onClick={() => setOpen(true)}
        onPointerEnter={() => small('happy')}
        onPointerLeave={() => small(mood)}
      />
      <span className="pkm-sr" role="status">
        {news && !open ? heard : ''}
      </span>
    </motion.div>
  );
}
