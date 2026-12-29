import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cx, useCalm, useSeen, useServed } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { feel } from '../../foundation/springs';
import './call-lamp.css';

export type CallLampProps = {
  title: string;
  text?: ReactNode;
  /** Buttons. They can be pressed in the dark, too. */
  children?: ReactNode;
  heading?: 2 | 3;
  /** What the switch is called, for those who can't see the lamp. */
  label?: string;
  /** It hangs there in the dark until somebody pulls the cord. Otherwise it goes on when you come to it. */
  dark?: boolean;
  /** When somebody pulls the cord: true if it is on now. */
  onLight?: (on: boolean) => void;
  className?: string;
};

/** How long the cable is, from the ceiling to the bulb, and how far the light falls to the words. */
const CABLE = 118;
const PULL = 26;

/**
 * The last word under a lamp that hangs on one line. Pull its cord for light, or give the lamp a push: it swings, and
 * the light goes over the words as it does.
 */
export function CallLamp({
  title,
  text,
  children,
  heading = 2,
  label = 'Light',
  dark,
  onLight,
  className,
}: CallLampProps) {
  const Heading = `h${heading}` as 'h2';
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const cord = useRef<HTMLButtonElement>(null);
  const calm = useCalm();
  const served = useServed();
  const seen = useSeen(root, 0.5);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [came, setCame] = useState(served);
  const on = chosen ?? (!dark && came);

  const kept = useRef({ angle: 0, speed: 0, pull: 0, pullSpeed: 0, held: false, down: 0, wake: () => {} });

  useEffect(() => {
    if (!seen || came) return;

    const timer = setTimeout(
      () => {
        setCame(true);
        kept.current.speed += 1.5;
        kept.current.pullSpeed += 160;
        kept.current.wake();
      },
      calm ? 0 : 420,
    );

    return () => clearTimeout(timer);
  }, [seen, came, calm]);

  /* A real pendulum. What is written stays where it is; only the light goes over it. */
  useIsoLayoutEffect(() => {
    const element = root.current!;
    const live = kept.current;
    const eye = createEye(element);
    let raf = 0;
    let last = 0;

    const paint = () => {
      lamp.current!.style.rotate = `${live.angle.toFixed(4)}rad`;
      cord.current!.style.translate = `0 ${live.pull.toFixed(2)}px`;
      element.style.setProperty('--_x', Math.tan(-live.angle).toFixed(4));
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;

      for (let rest = dt; rest > 0; rest -= 0.004) {
        live.speed += (-Math.sin(live.angle) * 21 - live.speed * 0.62) * 0.004;
        live.angle += live.speed * 0.004;

        if (!live.held) {
          live.pullSpeed += (-live.pull * 620 - live.pullSpeed * 17) * 0.004;
          live.pull += live.pullSpeed * 0.004;
        }
      }

      paint();

      if (
        !live.held &&
        Math.abs(live.angle) + Math.abs(live.speed) * 0.2 < 0.0012 &&
        Math.abs(live.pull) + Math.abs(live.pullSpeed) * 0.05 < 0.05
      ) {
        Object.assign(live, { angle: 0, speed: 0, pull: 0, pullSpeed: 0 });
        paint();
        raf = 0;
        last = 0;
        return;
      }

      raf = eye.next(frame);
    };

    live.wake = () => {
      if (!raf && !matchMedia('(prefers-reduced-motion: reduce)').matches) raf = eye.next(frame) || 1;
    };

    return () => {
      eye.end();
      live.wake = () => {};
    };
  }, []);

  const flip = () => {
    const next = !on;
    setChosen(next);
    onLight?.(next);
    kept.current.speed += next ? 0.7 : -0.7;
    kept.current.pullSpeed += 190;
    kept.current.wake();
  };

  /* The hand goes by, and takes the lamp along as fast as it was. */
  const nudge = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && event.type !== 'pointerdown') return;
    const by = event.type === 'pointerdown' ? 60 : event.movementX;
    kept.current.speed += Math.max(-1.1, Math.min(1.1, -by * 0.035));
    kept.current.wake();
  };

  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    Object.assign(kept.current, { held: true, down: event.clientY });
  };

  const drag = (event: PointerEvent) => {
    const live = kept.current;
    if (!live.held) return;
    const far = Math.max(0, event.clientY - live.down);
    live.pull = PULL * 1.5 * (1 - Math.exp(-far / (PULL * 1.5)));
    live.wake();
  };

  const release = () => {
    kept.current.held = false;
    kept.current.wake();
  };

  return (
    <section
      ref={root}
      aria-labelledby={id}
      data-on={on || undefined}
      className={cx('pkm-base pkm-clamp', className)}
    >
      <div ref={lamp} className="pkm-clamp-lamp">
        <span className="pkm-clamp-beam" />
        <svg width="150" height={CABLE + 34} viewBox={`-75 0 150 ${CABLE + 34}`} aria-hidden="true">
          <path className="pkm-clamp-line" d={`M0-40V${CABLE - 44}`} />
          <path
            className="pkm-clamp-shade"
            d={`M-9 ${CABLE - 44}h18c2 13 9 21 23 27 17 7 27 17 30 31h-124c3-14 13-24 30-31 14-6 21-14 23-27z`}
          />
          <circle className="pkm-clamp-bulb" cy={CABLE + 15} r="8.5" />
        </svg>
        <span className="pkm-clamp-touch" onPointerMove={nudge} onPointerDown={nudge} aria-hidden="true" />
        <button
          ref={cord}
          type="button"
          className="pkm-clamp-cord"
          aria-pressed={on}
          aria-label={label}
          onClick={flip}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <svg width="12" height="74" viewBox="0 0 12 74" aria-hidden="true">
            <path d="M6-40V62" />
            <circle cx="6" cy="66" r="5" />
          </svg>
        </button>
      </div>
      <Heading id={id}>{title}</Heading>
      {text && <p>{text}</p>}
      {children && <div className="pkm-clamp-do">{children}</div>}
    </section>
  );
}
