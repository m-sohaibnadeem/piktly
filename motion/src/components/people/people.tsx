import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clamp, cx, say, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Face } from '../../foundation/face';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import './people.css';

const WORDS = {
  all: '{n} people',
  one: '1 person',
  close: 'Close',
  here: 'Here now',
  remove: 'Remove {name}',
};

export type PeopleItem = {
  id: string;
  name: string;
  src?: string;
  note?: string;
  /** A dot on the picture. */
  here?: boolean;
};

export type PeopleProps = {
  people: PeopleItem[];
  /** How many circles before "+3". */
  max?: number;
  label?: string;
  onRemove?: (id: string) => void;
  /** One more line at the end, such as "Invite someone". */
  onAdd?: () => void;
  add?: string;
  /** What stands at the end of a line. */
  end?: (p: PeopleItem) => ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const SIZE = 36;
const STEP = 26;
const ROW = 52;
const PAD = 8;
const TOP = 44;

/** The circles are the list. Press them, and each one goes to its own line, and back into the stack. */
export function People({
  people,
  max = 4,
  label,
  onRemove,
  onAdd,
  add = 'Invite someone',
  end,
  words,
  className,
}: PeopleProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { rtl } = useSize(root);
  const [spot, setSpot] = useState({ end: false, up: false, w: 280, h: 300 });
  const many = Math.max(0, people.length - max);
  const seen = many ? max : people.length;
  const last = many ? max : Math.max(0, people.length - 1);
  const narrow = SIZE + last * STEP + PAD;
  const name = label ?? (people.length === 1 ? labels.one : say(labels.all, { n: people.length }));
  const full = TOP + (people.length + (onAdd ? 1 : 0)) * ROW + PAD;
  const flow = calm ? { duration: 0 } : glide;
  const high = Math.min(full, spot.h);

  useIsoLayoutEffect(() => {
    if (!open) return;
    const rect = root.current!.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const w = Math.min(280, vw - 24);
    const right = rtl ? rect.right : vw - rect.left;
    const below = innerHeight - rect.top - 12;
    const above = rect.bottom - 12;
    const up = below < Math.min(full, 260) && above > below;
    setSpot({ w, end: right - 8 < w, up, h: Math.max(160, Math.min(380, up ? above : below)) });
    setLive(true);
  }, [open, full, rtl]);

  useEffect(() => {
    if (!open) return;

    const off = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);

  const was = useRef(false);

  useEffect(() => {
    if (open) card.current?.querySelector<HTMLElement>('.pkm-crew-shut')?.focus({ preventScroll: true });
    else if (was.current) {
      if (list.current) list.current.scrollTop = 0;
      if (card.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
    }

    was.current = open;
  }, [open]);

  const sign = rtl ? -1 : 1;
  const row = (i: number) => TOP + i * ROW;

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-crew', className)}
      style={{ width: narrow, height: SIZE + PAD }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus({ preventScroll: true });
        }
      }}
      onBlur={(event) => {
        if (open && event.relatedTarget && !root.current?.contains(event.relatedTarget as Node))
          setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="pkm-crew-all"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${name}: ${people
          .slice(0, 3)
          .map((peopleItem) => peopleItem.name)
          .join(', ')}${people.length > 3 ? '…' : ''}`}
        onClick={() => setOpen(true)}
        inert={open}
      />
      <motion.div
        ref={card}
        id={id}
        className="pkm-crew-card"
        data-open={open || undefined}
        data-live={live || undefined}
        role="group"
        aria-label={name}
        style={{ [spot.end ? 'insetInlineEnd' : 'insetInlineStart']: 0, [spot.up ? 'bottom' : 'top']: 0 }}
        initial={false}
        animate={{ width: open ? spot.w : narrow, height: open ? high : SIZE + PAD, '--_c': 22 }}
        transition={flow}
        onAnimationComplete={() => {
          if (!open) setLive(false);
        }}
      >
        <motion.div
          className="pkm-crew-head"
          initial={false}
          animate={{ opacity: open ? 1 : 0 }}
          transition={{ duration: calm ? 0 : open ? 0.2 : 0.08, delay: open && !calm ? 0.08 : 0 }}
          inert={!open}
          style={{ width: spot.w }}
        >
          <b>{name}</b>
          <button
            type="button"
            className="pkm-tap pkm-crew-shut"
            aria-label={labels.close}
            onClick={() => {
              setOpen(false);
              button.current?.focus({ preventScroll: true });
            }}
          >
            <Ink shape="cross" size={18} weight={1.5} />
          </button>
        </motion.div>
        <div ref={list} className="pkm-crew-list" style={{ width: open || live ? spot.w : undefined }}>
          <ul style={{ height: open ? full - PAD : undefined }}>
            {people.map((peopleItem, i) => {
              const slot = Math.min(i, last);
              const hid = i > last || (many > 0 && i >= seen);

              return (
                <li key={peopleItem.id} aria-hidden={!open || undefined}>
                  <motion.span
                    className="pkm-crew-one"
                    style={{ zIndex: people.length - i }}
                    initial={false}
                    animate={{
                      x: sign * (open ? 14 : PAD / 2 + slot * STEP),
                      y: open ? row(i) + 8 : PAD / 2,
                      opacity: !open && hid ? 0 : 1,
                    }}
                    transition={{
                      ...flow,
                      delay: calm ? 0 : Math.min(i, 8) * (open ? 0.022 : 0.012),
                      opacity: { duration: calm ? 0 : 0.14, delay: !open && hid && !calm ? 0.12 : 0 },
                    }}
                  >
                    <Face name={peopleItem.name} src={peopleItem.src} size={SIZE} />
                    {peopleItem.here && <i title={labels.here} />}
                  </motion.span>
                  <motion.span
                    className="pkm-crew-text"
                    initial={false}
                    animate={{ opacity: open ? 1 : 0, x: sign * (open ? 0 : -14) }}
                    transition={{
                      ...flow,
                      opacity: { duration: calm ? 0 : open ? 0.2 : 0.08 },
                      delay: open && !calm ? 0.14 + Math.min(i, 8) * 0.03 : 0,
                    }}
                    style={{ top: row(i) }}
                    inert={!open}
                  >
                    <span>
                      <b>{peopleItem.name}</b>
                      {(peopleItem.note || peopleItem.here) && (
                        <small>
                          {peopleItem.note ?? labels.here}
                          {peopleItem.note && peopleItem.here && (
                            <span className="pkm-sr">, {labels.here}</span>
                          )}
                        </small>
                      )}
                    </span>
                    {end?.(peopleItem)}
                    {onRemove && (
                      <button
                        type="button"
                        className="pkm-tap"
                        aria-label={say(labels.remove, { name: peopleItem.name })}
                        onClick={() => onRemove(peopleItem.id)}
                      >
                        <Ink shape="cross" size={16} weight={1.5} />
                      </button>
                    )}
                  </motion.span>
                </li>
              );
            })}
            {onAdd && (
              <li aria-hidden={!open || undefined}>
                <motion.span
                  className="pkm-crew-text pkm-crew-add"
                  initial={false}
                  animate={{ opacity: open ? 1 : 0 }}
                  transition={{ duration: calm ? 0 : open ? 0.2 : 0.08, delay: open && !calm ? 0.12 : 0 }}
                  style={{ top: row(people.length) }}
                  inert={!open}
                >
                  <button type="button" onClick={() => onAdd()}>
                    <i>
                      <Ink shape="plus" size={18} weight={1.6} />
                    </i>
                    {add}
                  </button>
                </motion.span>
              </li>
            )}
          </ul>
        </div>
        {many > 0 && (
          <motion.span
            className="pkm-crew-more"
            aria-hidden="true"
            initial={false}
            animate={{
              x: sign * (PAD / 2 + max * STEP),
              y: PAD / 2,
              opacity: open ? 0 : 1,
              scale: open ? 0.4 : 1,
            }}
            transition={{
              ...flow,
              opacity: { duration: calm ? 0 : open ? 0.1 : 0.18, delay: open || calm ? 0 : 0.14 },
            }}
          >
            +{clamp(many, 0, 999)}
          </motion.span>
        )}
      </motion.div>
    </div>
  );
}
