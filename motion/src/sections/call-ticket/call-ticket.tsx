import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { clamp, cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { Ink } from '../../foundation/ink';
import { feel } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import './call-ticket.css';

const WORDS = {
  tear: 'Tear it off',
  copy: 'Copy the code',
  copied: 'Copied',
  failed: 'Select it and copy it',
};

export type CallTicketProps = {
  title: string;
  text?: ReactNode;
  /** More buttons, under the text. */
  children?: ReactNode;
  heading?: 2 | 3;
  /** What it is worth, big on the part that is torn off: “3 cards”. */
  worth: string;
  /** A small line over it: “Free”. */
  kind?: string;
  /** What is written there once it is torn off. Everybody can read it in the page, so it can't be a secret. */
  code: string;
  /** When the last point has let go. */
  onTear?: () => void;
  /** When the code has been copied. */
  onCopy?: (code: string) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** How many holes there are between the two parts. */
const HOLES = 22;

type Hole = { x: number; y: number; vx: number; vy: number; free: boolean; home: boolean };

/**
 * A ticket, and a row of points holds it together. Take its end and tear: one point after another lets go,
 * and all of them roll into one, which is the button for the code.
 */
export function CallTicket({
  title,
  text,
  children,
  heading = 2,
  worth,
  kind,
  code,
  onTear,
  onCopy,
  words,
  className,
}: CallTicketProps) {
  const say = { ...WORDS, ...words };
  const Heading = `h${heading}` as 'h2';
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const stub = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLSpanElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const [torn, setTorn] = useState(false);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');

  const kept = useRef({
    /** How far it is torn, from 0 to 1, how fast, and where to. */
    k: 0,
    speed: 0,
    goal: 0,
    off: false,
    grip: null as { x: number; y: number; far: boolean } | null,
    /** It was dragged, and that is not a press. */
    dragged: false,
    tear: () => {},
    wake: () => {},
  });

  const told = useRef(onTear);

  useEffect(() => {
    told.current = onTear;
  });

  useIsoLayoutEffect(() => {
    const live = kept.current;
    const box = root.current!;
    const svg = drawing.current!;
    const eye = createEye(box);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const dots = [...svg.querySelectorAll('circle')];
    let holes: Hole[] = [];
    let raf = 0;
    let last = 0;
    let away = 0;
    let awaySpeed = 0;
    let full = 0;
    let line = { x: 0, y: 0, w: 0, h: 0, down: false, left: false };

    /** Lays the points along the edge between the two parts. That is on the side, or below where it is narrow. */
    const lay = () => {
      const { offsetWidth: w, offsetHeight: h, offsetLeft: x, offsetTop: y } = stub.current!;
      const down = y > 8;
      const left = !down && x < box.offsetWidth / 2;
      line = { x, y, w, h, down, left };
      svg.setAttribute('viewBox', `0 0 ${box.offsetWidth} ${box.offsetHeight}`);

      const spots = dots.map((_, i) => {
        const t = (i + 0.5) / HOLES;
        return down ? { x: x + w * t, y } : { x: left ? x + w : x, y: y + h * t };
      });

      if (live.off) return;
      holes = spots.map((spot) => ({ ...spot, vx: 0, vy: 0, free: false, home: false }));
      paint();
    };

    const middle = () => ({
      x: line.x + seal.current!.offsetLeft + seal.current!.offsetWidth / 2,
      y: line.y + seal.current!.offsetTop + seal.current!.offsetHeight / 2,
    });

    const paint = () => {
      holes.forEach((hole, i) => {
        dots[i].setAttribute('cx', hole.x.toFixed(1));
        dots[i].setAttribute('cy', hole.y.toFixed(1));
        dots[i].style.visibility = hole.home ? 'hidden' : 'visible';
      });

      /* It turns around the last point that still holds. */
      const { down, left } = line;
      const side = left ? -1 : 1;
      const turn = (live.k * 5.5 + away * 1.5) * (down ? -0.5 : side);
      const style = stub.current!.style;
      style.transformOrigin = down ? '100% 0' : `${left ? 100 : 0}% 100%`;
      style.transform = `translate(${(away * (down ? 0 : 14 * side)).toFixed(2)}px, ${(away * (down ? 14 : 5)).toFixed(2)}px) rotate(${turn.toFixed(3)}deg)`;
      seal.current!.style.scale = String(clamp(full, 0, 1.2).toFixed(3));
    };

    const finish = () => {
      live.off = true;
      live.grip = null;
      setTorn(true);
      told.current?.();
    };

    const rest = () => {
      holes.forEach((hole) => Object.assign(hole, { free: true, home: true }));
      Object.assign(live, { k: 1, speed: 0 });
      away = full = 1;
      paint();
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      const to = middle();
      let busy = false;

      for (let left = dt; left > 0; left -= 0.004) {
        const h = 0.004;

        if (live.grip) live.k += (live.goal - live.k) * h * 34;
        else {
          live.speed +=
            ((live.goal - live.k) * (live.off ? 60 : 190) - live.speed * (live.off ? 15 : 17)) * h;
          live.k = Math.max(0, live.k + live.speed * h);
        }

        if (live.off) {
          awaySpeed += ((1 - away) * 150 - awaySpeed * 15) * h;
          away += awaySpeed * h;
        }

        let arrived = 0;

        holes.forEach((hole, i) => {
          if (hole.home) {
            arrived++;
            return;
          }

          /* What is torn does not grow together again. */
          if (!hole.free && live.k * (HOLES + 1) > i + 1) {
            hole.free = true;
            hole.vx = Math.cos(i * 2.4) * 90;
            hole.vy = -120 - 60 * Math.sin(i * 1.7);
          }

          if (!hole.free) return;
          const pull = live.off ? 90 : 46;
          hole.vx += ((to.x - hole.x) * pull - hole.vx * 11) * h;
          hole.vy += ((to.y - hole.y) * pull - hole.vy * 11) * h;
          hole.x += hole.vx * h;
          hole.y += hole.vy * h;
          if (Math.hypot(to.x - hole.x, to.y - hole.y) < 9) hole.home = true;
        });

        full += (arrived / HOLES - full) * h * 16;
        if (!live.off && live.k > 0.97) finish();
      }

      const waits = holes.some((hole) => hole.free && !hole.home);
      if (live.off && !waits && full > 0.995 && Math.abs(1 - away) + Math.abs(awaySpeed) < 0.004) rest();
      else busy = live.off || waits || !!live.grip || live.k + Math.abs(live.speed) > 0.002;
      paint();

      if (busy) raf = eye.next(frame);
      else {
        raf = 0;
        last = 0;
      }
    };

    live.wake = () => {
      if (!raf) raf = eye.next(frame) || 1;
    };

    live.tear = () => {
      if (live.off) return;

      if (calm.matches) {
        finish();
        rest();
        return;
      }

      live.goal = 1.08;
      live.wake();
    };

    const sizes = new ResizeObserver(lay);
    sizes.observe(box);
    sizes.observe(stub.current!);

    return () => {
      eye.end();
      sizes.disconnect();
      Object.assign(live, { wake() {}, tear() {} });
    };
  }, []);

  useEffect(() => {
    if (copied === 'no') return;
    const timer = setTimeout(() => setCopied('no'), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  const press = async () => {
    const live = kept.current;
    if (live.dragged) return;

    if (!torn) {
      live.tear();
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      setCopied('yes');
      onCopy?.(code);
    } catch {
      setCopied('failed');
    }
  };

  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    const live = kept.current;
    live.dragged = false;
    if (live.off || event.button) return;
    live.grip = { x: event.clientX, y: event.clientY, far: false };
  };

  const pull = (event: PointerEvent<HTMLButtonElement>) => {
    const live = kept.current;
    const { grip } = live;
    if (!grip || live.off) return;
    const far = Math.hypot(event.clientX - grip.x, event.clientY - grip.y);

    if (!grip.far && far > 6) {
      grip.far = live.dragged = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (!grip.far) return;
    live.goal = clamp(far / 170, 0.01, 1.05);
    live.wake();
  };

  const letGo = () => {
    const live = kept.current;
    if (!live.grip) return;
    const { far } = live.grip;
    live.grip = null;
    if (!far || live.off) return;
    live.goal = live.k > 0.5 ? 1.08 : 0;
    live.wake();
  };

  const under = copied === 'yes' ? say.copied : copied === 'failed' ? say.failed : torn ? say.copy : say.tear;

  return (
    <section
      ref={root}
      aria-labelledby={id}
      data-torn={torn || undefined}
      className={cx('pkm-base pkm-cticket', className)}
    >
      <div className="pkm-cticket-main">
        <Heading id={id}>{title}</Heading>
        {text && <p>{text}</p>}
        {children && <div className="pkm-cticket-do">{children}</div>}
      </div>

      <div ref={stub} className="pkm-cticket-stub">
        <button
          type="button"
          onClick={() => void press()}
          onKeyDown={() => (kept.current.dragged = false)}
          onPointerDown={grab}
          onPointerMove={pull}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          <span className="pkm-sr">
            {kind} {worth}. {torn && `${code}. `}
            {under}
          </span>
          <small aria-hidden="true">{kind}</small>
          <strong aria-hidden="true">
            <span>{worth}</span>
            <span>{code}</span>
            <Written text={torn ? code : worth} />
          </strong>
          <em aria-hidden="true">
            <Written text={under} />
          </em>
          <span ref={seal} className="pkm-cticket-seal">
            <Ink
              shape={!torn ? null : copied === 'yes' ? 'check' : copied === 'failed' ? 'warn' : 'copy'}
              size={20}
              weight={1.6}
              delay={torn && copied === 'no' ? 0.4 : 0}
            />
          </span>
        </button>
      </div>

      <svg ref={drawing} className="pkm-cticket-points" aria-hidden="true">
        {Array.from({ length: HOLES }, (_, i) => (
          <circle key={i} r="3.5" />
        ))}
      </svg>
      <span className="pkm-sr" role="status">
        {copied === 'yes' ? say.copied : ''}
      </span>
    </section>
  );
}
