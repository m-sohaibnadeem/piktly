import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { feel } from '../../foundation/springs';
import './dot-ground.css';

const GAP = 22;
const REACH = 300;

export type DotGroundProps = {
  children: ReactNode;
  /**
   * Where something has just happened: a CSS selector of something on the ground. When it changes, a ring goes
   * through the dots from there.
   */
  from?: string | null;
  /** The ring is in the colour of what waits for a person. */
  turn?: boolean;
  className?: string;
};

/** A quiet ground of dots, for things that are connected. It rests until something happens on it. */
export function DotGround({ children, from, turn, className }: DotGroundProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ground = root.current;
    const element = canvas.current;
    const spot = from ? ground?.querySelector(from) : null;
    if (!ground || !element || !spot) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const context = element.getContext('2d');
    if (!context) return;
    const scale = Math.min(2, devicePixelRatio || 1);
    element.width = element.height = REACH * 2 * scale;
    const css = getComputedStyle(ground);
    const color = css.getPropertyValue(turn ? '--_turn' : '--_ink');
    const probe = document.createElement('i');
    probe.style.color = color;
    ground.append(probe);
    context.fillStyle = getComputedStyle(probe).color;
    probe.remove();

    let raf = 0;
    let start = 0;
    const frame = (ms: number) => {
      start ||= ms;
      const t = ((ms - start) / 1000) * feel().pace;
      const box = ground.getBoundingClientRect();
      const place = spot.getBoundingClientRect();
      const cx = place.left - box.left + place.width / 2;
      const cy = place.top - box.top + place.height / 2;
      /* The canvas lies on the same dots as the ground. */
      const left = Math.round((cx - REACH) / GAP) * GAP;
      const top = Math.round((cy - REACH) / GAP) * GAP;
      element.style.transform = `translate(${left}px, ${top}px)`;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, REACH * 2, REACH * 2);
      const ring = 40 + t * 330;
      const fade = Math.max(0, 1 - t / 0.85);
      for (let x = GAP / 2; x < REACH * 2; x += GAP)
        for (let y = GAP / 2; y < REACH * 2; y += GAP) {
          /* From the edge of the thing, not from its middle. */
          const dx = Math.max(0, Math.abs(left + x - cx) - place.width / 2);
          const dy = Math.max(0, Math.abs(top + y - cy) - place.height / 2);
          const far = Math.hypot(dx, dy);
          const near = Math.exp(-(((far - ring + 40) / 34) ** 2)) * fade * Math.max(0, 1 - far / REACH);
          if (near < 0.03) continue;
          context.globalAlpha = near * 0.8;
          context.beginPath();
          context.arc(x, y, 1 + near * 1.3, 0, 7);
          context.fill();
        }
      if (t < 0.85) raf = requestAnimationFrame(frame);
      else context.clearRect(0, 0, REACH * 2, REACH * 2);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      context.clearRect(0, 0, element.width, element.height);
    };
  }, [from, turn]);

  return (
    <div ref={root} className={cx('pkm-base pkm-dots', className)}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
