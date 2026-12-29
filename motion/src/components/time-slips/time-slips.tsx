import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './time-slips.css';

export type TimeSlip = { id: string; label: string };

export type TimeSlipsProps = {
  /** What they are: "Free times on Tuesday". */
  label: string;
  items: TimeSlip[];
  value: string | null;
  onChange: (id: string) => void;
  /** All of them lie on the chosen one. */
  folded?: boolean;
  /** The pile was pressed. */
  onUnfold?: () => void;
  /** The one that somebody points at, or null. */
  onPoint?: (id: string | null) => void;
  /** Said for the pile: "2:30 PM, choose another time". */
  another?: string;
  className?: string;
};

const TALL = 46;

/** Times on slips of paper. They are dealt from one pile, and when you take one, the others go under it. */
export function TimeSlips({
  label,
  items,
  value,
  onChange,
  folded: asked = false,
  onUnfold,
  onPoint,
  another = 'choose another time',
  className,
}: TimeSlipsProps) {
  const calm = useCalm();
  const box = useRef<HTMLUListElement>(null);
  const [spots, setSpots] = useState<{ all: [number, number][]; tall: number }>({ all: [], tall: 0 });
  const [dealt, setDealt] = useState(false);
  const folded = asked && items.some((one) => one.id === value);
  const pile = folded || !dealt;

  /* Where each of them lies. Moving them does not change that. */
  useLayoutEffect(() => {
    const element = box.current!;
    const read = () => {
      const [first, ...rest] = [...element.children] as HTMLElement[];
      if (!first) return;
      const all = [first, ...rest].map((one): [number, number] => [
        first.offsetLeft - one.offsetLeft,
        first.offsetTop - one.offsetTop,
      ]);
      const tall = element.offsetHeight;
      setSpots((old) => (old.tall === tall && String(old.all) === String(all) ? old : { all, tall }));
    };
    read();
    const size = new ResizeObserver(read);
    size.observe(element);
    const frame = requestAnimationFrame(() => setDealt(true));
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [items.length]);

  return (
    <motion.div
      className={cx('pkm-base pkm-slips', className)}
      initial={false}
      animate={{ height: folded ? TALL : spots.tall || 'auto' }}
      transition={calm || !dealt ? { duration: 0 } : glide}
      onPointerLeave={() => onPoint?.(null)}
    >
      <ul ref={box} role="list" aria-label={label}>
        {items.map((one, index) => {
          const [x, y] = spots.all[index] ?? [0, 0];
          const mine = one.id === value;
          const away = folded && !mine;
          return (
            <motion.li
              key={index}
              inert={away}
              style={{ zIndex: mine ? 2 : 1 }}
              initial={false}
              animate={{ x: pile ? x : 0, y: pile ? y : 0, opacity: away ? 0 : 1 }}
              transition={
                calm || !spots.tall
                  ? { duration: 0 }
                  : {
                      ...glide,
                      delay: pile ? 0 : Math.min(index, 11) * 0.014,
                      opacity: { duration: 0.12, delay: away ? 0.14 : 0 },
                    }
              }
            >
              <button
                type="button"
                aria-pressed={mine}
                aria-label={folded && mine ? `${one.label}, ${another}` : one.label}
                onClick={() => (folded ? onUnfold?.() : onChange(one.id))}
                onPointerEnter={() => onPoint?.(one.id)}
                onFocus={() => onPoint?.(one.id)}
                onBlur={() => onPoint?.(null)}
              >
                <span aria-hidden="true">
                  <Fit text={one.label} />
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );
}
