import { useEffect, useInsertionEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { feel, snap, spring } from '../../foundation/springs';
import { useChange } from '../../foundation/base';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The line you write on. It is drawn when you start, and it is the same line that wriggles under the letters
 * that are wrong.
 */
export function Rule({
  on,
  wrong,
  tick,
}: {
  on: boolean;
  /** From where to where, in pixels. */
  wrong: { x: number; w: number } | null;
  /** Changes when it should wriggle again. */
  tick: unknown;
}) {
  const box = useRef<SVGSVGElement>(null);
  const liveRef = useRef({ w: 0, reach: 0, amp: 0, x: 0, l: 0, t: 0 });

  const draw = () => {
    const live = liveRef.current;
    if (!box.current) return;
    const [base, ink] = box.current.querySelectorAll('path');
    base.setAttribute('d', `M0 5H${live.w}`);
    const end = live.w * live.reach;

    if (end < 1) {
      ink.setAttribute('d', '');
      return;
    }

    let d = 'M0 5';

    if (live.amp > 0.01) {
      const a = Math.max(0, live.x);
      const b = Math.min(end, live.x + live.l);
      if (a > 0) d += `H${a.toFixed(1)}`;

      for (let x = a; x <= b; x += 1)
        d += `L${x.toFixed(1)} ${(5 + 2.7 * live.amp * Math.sin((x - a) * 0.72 + live.t) * Math.min(1, (x - a) / 4, (b - x) / 4)).toFixed(2)}`;
    }

    ink.setAttribute('d', d + `H${end.toFixed(1)}`);
  };

  useIsoLayoutEffect(() => {
    const live = liveRef.current;

    const resizeObserver = new ResizeObserver(() => {
      live.w = box.current!.clientWidth;
      draw();
    });

    resizeObserver.observe(box.current!);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const live = liveRef.current;

    const timeline = animate(live.reach, on ? 1 : 0, {
      ...(calm() ? { duration: 0 } : spring(190, 30)),
      onUpdate: (value: number) => {
        live.reach = Math.max(0, Math.min(1, value));
        draw();
      },
    });

    return () => timeline.stop();
  }, [on]);

  useEffect(() => {
    const live = liveRef.current;

    if (wrong) {
      live.x = wrong.x;
      live.l = wrong.w;
    }

    const from = live.amp;

    const timeline = animate(0, 1, {
      duration: calm() ? 0 : wrong ? 0.7 : 0.25,
      ease: 'easeOut',
      onUpdate: (strength: number) => {
        live.amp = wrong ? Math.max(from, Math.min(1, strength * 4)) : from * (1 - strength);
        live.t = wrong ? (1 - strength) * 9 : 0;
        draw();
      },
    });

    return () => timeline.stop();
  }, [wrong?.x, wrong?.w, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <svg
      ref={box}
      className="pkm-join-rule"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path strokeWidth="1.25" opacity=".22" />
      <path strokeWidth="1.75" />
    </svg>
  );
}

/** The outline of a stamp: a small bite out of the edge every few pixels. */
const edge = (() => {
  const pad = 6;
  const radius = 1.75;

  const side = (count: number, x: number, y: number) => {
    let d = '';

    for (let i = 0; i < count; i++)
      d += `l${x * (pad / 2 - radius)} ${y * (pad / 2 - radius)}a${radius} ${radius} 0 0 0 ${x * 2 * radius} ${y * 2 * radius}l${x * (pad / 2 - radius)} ${y * (pad / 2 - radius)}`;

    return d;
  };

  return 'M0 0' + side(10, 1, 0) + side(12, 0, 1) + side(10, -1, 0) + side(12, 0, -1) + 'Z';
})();

/**
 * Without a stamp nothing is sent. It lands when the address could work, and comes off when it no longer
 * does.
 */
export function Stamp({ on, art, onLand }: { on: boolean; art?: ReactNode; onLand: () => void }) {
  return (
    <span className="pkm-join-slot">
      <svg viewBox="0 0 60 72" aria-hidden="true" fill="none" stroke="currentColor">
        <rect
          x="1"
          y="1"
          width="58"
          height="70"
          rx="5"
          strokeWidth="1.25"
          strokeDasharray="4 4.2"
          strokeLinecap="round"
        />
      </svg>
      <AnimatePresence initial={false}>
        {on && (
          <motion.span
            className="pkm-join-stamp"
            initial={{ opacity: 0, scale: 1.9, rotate: -16, y: -26, x: 10 }}
            animate={{ opacity: 1, scale: 1, rotate: 2.5, y: 0, x: 0 }}
            exit={{
              opacity: 0,
              scale: 1.25,
              rotate: 14,
              y: -20,
              transition: { duration: 0.22, ease: 'easeIn' },
            }}
            transition={{ ...snap, opacity: { duration: 0.1 } }}
            onAnimationStart={() => {
              setTimeout(onLand, 105);
            }}
          >
            <svg viewBox="0 0 60 72" aria-hidden="true">
              <path d={edge} className="pkm-join-paper" />
            </svg>
            <span>{art ?? <Sea />}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** The picture on it, unless you bring your own: the sun comes up when the stamp lands. */
function Sea() {
  const wave = (y: number) =>
    `M-6 ${y}c4 0 4 -3.4 8 -3.4s4 3.4 8 3.4s4 -3.4 8 -3.4s4 3.4 8 3.4s4 -3.4 8 -3.4s4 3.4 8 3.4s4 -3.4 8 -3.4s4 3.4 8 3.4`;

  return (
    <svg viewBox="0 0 48 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="48" height="60" className="pkm-join-sky" />
      <motion.circle
        cx="24"
        r="12.5"
        className="pkm-join-sun"
        initial={{ cy: 52 }}
        animate={{ cy: 28 }}
        transition={{ ...spring(90, 15), delay: 0.12 }}
      />
      <path d={wave(37) + 'V61H-6Z'} className="pkm-join-sea" />
      <path
        d={wave(44) + wave(51) + wave(58)}
        fill="none"
        className="pkm-join-foam"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The waves run over the stamp while it is on its way to the server. The round mark, with the real time,
 * only comes down once the server has said yes.
 */
export function Postmark({ state, onHit }: { state: 'none' | 'running' | 'hit'; onHit: () => void }) {
  const box = useRef<SVGGElement>(null);
  const liveRef = useRef({ reach: 0, goal: 0, t: 0, speed: 0, raf: 0, last: 0 });
  const [when, setWhen] = useState(() => (state === 'hit' ? new Date() : null));
  const hit = useRef(onHit);

  useInsertionEffect(() => {
    hit.current = onHit;
  });

  useChange(state, () => {
    if (state === 'hit') setWhen(new Date());
  });

  useEffect(() => {
    if (state !== 'hit') return;
    const timer = setTimeout(() => hit.current(), 95);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const live = liveRef.current;
    live.goal = state === 'none' ? 0 : 1;
    const still = calm();

    const paint = () => {
      if (!box.current) return;
      const lines = box.current.children;

      for (let i = 0; i < 5; i++) {
        const from = 150 - 80 * Math.max(0, Math.min(1, live.reach * 1.5 - i * 0.11));
        let d = '';

        if (from < 149)
          for (let x = from; x <= 150; x += 2)
            d +=
              (d ? 'L' : 'M') +
              x.toFixed(1) +
              ' ' +
              (21 + i * 10.5 + 3.3 * Math.sin(x * 0.2 + live.t)).toFixed(2);

        lines[i].setAttribute('d', d);
      }
    };

    if (still) {
      live.reach = live.goal;
      paint();
      return;
    }

    const frame = (ms: number) => {
      const dt = Math.min(0.05, live.last ? ((ms - live.last) / 1000) * feel().pace : 0.016);
      live.last = ms;
      const run = state === 'running' ? 9 : 0;
      live.speed += (run - live.speed) * Math.min(1, dt * 6);
      live.t += live.speed * dt;

      live.reach += Math.sign(live.goal - live.reach) * Math.min(Math.abs(live.goal - live.reach), dt * 1.9);

      paint();

      if (state !== 'running' && live.reach === live.goal && live.speed < 0.05) {
        live.raf = 0;
        live.last = 0;
        return;
      }

      live.raf = requestAnimationFrame(frame);
    };

    live.raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(live.raf);
      live.last = 0;
    };
  }, [state]);

  const two = (count: number) => String(count).padStart(2, '0');

  return (
    <svg
      className="pkm-join-mark"
      viewBox="0 0 150 84"
      width="150"
      height="84"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <g ref={box}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} />
        ))}
      </g>
      <AnimatePresence>
        {state === 'hit' && when && (
          <motion.g
            key="round"
            style={{ transformBox: 'view-box', transformOrigin: '34px 42px' }}
            initial={{ opacity: 0, scale: 2, rotate: -24 }}
            animate={{ opacity: 1, scale: 1, rotate: -9 }}
            exit={{ opacity: 0, scale: 1.4, transition: { duration: 0.18 } }}
            transition={{ ...snap, damping: 34, opacity: { duration: 0.08 } }}
          >
            <circle cx="34" cy="42" r="30" />
            <circle cx="34" cy="42" r="25.5" strokeWidth=".9" />
            <g className="pkm-join-date" stroke="none" fill="currentColor" textAnchor="middle">
              <text x="34" y="32.5" fontSize="9.5" letterSpacing=".08em">
                {when.toLocaleDateString('en', { month: 'short' }).toUpperCase()}
              </text>
              <text x="34" y="48.5" fontSize="17">
                {when.getDate()}
              </text>
              <text x="34" y="58.5" fontSize="8.5">
                {two(when.getHours())}:{two(when.getMinutes())}
              </text>
            </g>
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
}
