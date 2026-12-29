import { useEffect, useRef, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'motion/react';
import { cx, useCalm, useSeen, useSize } from '../../foundation/base';
import { spring } from '../../foundation/springs';
import './bike-road.css';

export type BikeRoadProps = {
  /** What goes along the road, and how far it has gone, in lengths of itself: for a `PaperBike`. */
  children: (gone: MotionValue<number>) => ReactNode;
  /** What pressing it does, for everybody who can’t see it. */
  label?: string;
  /** How wide the bike is, in pixels. */
  size?: number;
  /** Where it stops: from 0, where lines begin, to 1. */
  at?: number;
  className?: string;
};

const roll = spring(64, 16);

/** A road over a hill of paper. Somebody rides in once and stops. Press them, and they ride a round. */
export function BikeRoad({
  children,
  label = 'Ride a round',
  size = 200,
  at = 0.5,
  className,
}: BikeRoadProps) {
  const calm = useCalm();
  const box = useRef<HTMLDivElement>(null);
  const { w, rtl } = useSize(box);
  const seen = useSeen(box, 0.4);
  const x = useMotionValue(0);
  const gone = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls>(null);
  const been = useRef(false);

  const go = async (from: number | null, to: number, how: object) => {
    run.current?.stop();
    if (from !== null) x.set(from);
    let last = x.get();
    run.current = animate(x, to, {
      ...how,
      onUpdate: (now) => {
        gone.set(gone.get() + (now - last) / size);
        last = now;
      },
    });
    await run.current;
  };

  const spot = Math.max(w * at, size / 2 + 16);
  const behind = -(spot + size / 2 + 40);
  const beyond = w - spot + size / 2 + 40;

  /* It is not on the road until you look. */
  const ready = w > 0 && seen;
  useEffect(() => {
    if (!ready || been.current) return;
    been.current = true;
    if (!calm) void go(behind, 0, roll);
  });
  useEffect(() => () => run.current?.stop(), []);

  const round = async () => {
    if (calm || Math.abs(x.get()) > 4) return;
    await go(null, beyond, { duration: 0.8, ease: [0.55, 0, 0.9, 0.7] });
    await go(behind, 0, roll);
  };

  return (
    <div ref={box} className={cx('pkm-base pkm-ride', className)} data-waits={!seen || undefined}>
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 34C260 -6 420 -4 640 20S1010 50 1200 12V120H0Z" fill="#0c7a54" />
        <path d="M0 62Q600 40 1200 62V120H0Z" fill="#14a06a" />
      </svg>
      <div className="pkm-ride-way" data-back={rtl || undefined}>
        <motion.button
          type="button"
          aria-label={label}
          onClick={round}
          style={{ x, width: size, left: `max(${at * 100}%, ${size / 2 + 16}px)`, marginLeft: -size / 2 }}
        >
          {children(gone)}
        </motion.button>
      </div>
    </div>
  );
}
