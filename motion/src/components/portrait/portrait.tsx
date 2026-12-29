import { useEffect, useRef } from 'react';
import { cx } from '../../foundation/base';
import { createEye } from '../../foundation/eye';
import { Portrait as Drawing } from './drawing';
import { guess, mouth, type Person } from './person';
import './portrait.css';

export type { Hair, Person, Tone, Wear } from './person';

export type PortraitProps = {
  /** Without a `look`, hair and clothes come from the name, and stay the same. */
  name: string;
  look?: Person;
  /** They speak. */
  talking?: boolean;
  /** They look after your hand. */
  watch?: boolean;
  size?: number | string;
  className?: string;
};

type Spring = { x: number; v: number };

const pull = (spring: Spring, to: number, stiffness: number, damping: number, dt: number) => {
  spring.v += ((to - spring.x) * stiffness - spring.v * damping) * dt;
  spring.x += spring.v * dt;
};

const round = (x: number) => +x.toFixed(2);

/**
 * Somebody, drawn with a pen for whoever has no photo. They look after your hand, blink when they look
 * elsewhere, and can speak.
 */
export function Portrait({
  name,
  look,
  talking = false,
  watch = true,
  size = 120,
  className,
}: PortraitProps) {
  const box = useRef<HTMLSpanElement>(null);
  const says = useRef(talking);
  const wake = useRef<() => void>(() => {});
  const person = look ?? guess(name);

  useEffect(() => {
    const element = box.current!;
    const $ = (query: string) => element.querySelector<SVGElement>(query);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const item = { x: 0, v: 0 };
    const entry = { x: 0, v: 0 };
    const record = { x: 0, v: 0 };
    let tx = 0;
    let ty = 0;
    let blink = -1;
    let raf = 0;
    const eye = createEye(element);
    let last = 0;
    let elapsed = 0;
    let word = 0;
    let wide = 0;

    const draw = () => {
      $('[data-head]')?.setAttribute(
        'transform',
        `translate(${round(item.x * 0.5)} ${round(entry.x * 0.35 - record.x)}) rotate(${round(item.x * 0.9)} 50 70)`,
      );

      $('[data-face]')?.setAttribute('transform', `translate(${round(item.x)} ${round(entry.x)})`);

      element
        .querySelectorAll('[data-front]')
        .forEach((target) => target.setAttribute('transform', `translate(${round(item.x * 0.18)} 0)`));

      const closed = blink < 0 ? 0 : Math.max(0, 1 - Math.abs(blink / 0.07 - 1));

      $('[data-eyes]')?.setAttribute(
        'transform',
        `translate(${round(item.x * 0.3)} ${round(entry.x * 0.3 + 43.5 * closed * 0.9)}) scale(1 ${round(1 - closed * 0.9)})`,
      );

      $('[data-brows]')?.setAttribute(
        'transform',
        `translate(0 ${round(-record.x * 1.6 + Math.min(0, entry.x) * 0.3)})`,
      );

      $('[data-mouth]')?.setAttribute('d', mouth(Math.max(0, Math.min(1, record.x))));
    };

    const step = (dt: number) => {
      elapsed += dt;

      if (says.current) {
        if (elapsed > word) {
          word = elapsed + 0.09 + Math.random() * 0.13;
          wide = Math.random() < 0.18 ? 0 : 0.25 + Math.random() * 0.75;
        }
      } else wide = 0;

      pull(record, wide, 900, 46, dt);
      pull(item, tx, 120, 17, dt);
      pull(entry, ty, 120, 17, dt);

      if (blink >= 0) {
        blink += dt;
        if (blink > 0.14) blink = -1;
      }
    };

    const frame = (ms: number) => {
      raf = 0;
      let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
      last = ms;
      for (; dt > 1e-6; dt -= 0.006) step(Math.min(dt, 0.006));
      draw();

      if (
        says.current ||
        blink >= 0 ||
        Math.abs(item.x - tx) + Math.abs(entry.x - ty) + Math.abs(record.x) > 0.01 ||
        Math.abs(item.v) + Math.abs(entry.v) + Math.abs(record.v) > 0.1
      )
        raf = eye.next(frame);
      else last = 0;
    };

    const go = () => {
      if (calm.matches) {
        tx = ty = 0;
        draw();
        return;
      }

      if (!raf) raf = eye.next(frame);
    };

    wake.current = go;
    go();

    const to = (event: PointerEvent) => {
      if (!watch || calm.matches) return;
      const rect = element.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) / Math.max(120, rect.width);
      const dy = (event.clientY - rect.top - rect.height * 0.4) / Math.max(120, rect.height);
      const far = Math.hypot(dx, dy);
      const k = far > 9 ? 0 : 1 / Math.max(1, Math.hypot(dx, dy) * 0.8);
      const nx = dx * k * 4;
      if (Math.abs(nx - tx) > 3.4 && blink < 0) blink = 0;
      tx = nx;
      ty = dy * k * 2.6;
      go();
    };

    const off = (event: PointerEvent) => {
      if (!event.relatedTarget || event.pointerType === 'touch') {
        tx = ty = 0;
        go();
      }
    };

    addEventListener('pointermove', to, { passive: true });
    addEventListener('pointerdown', to, { passive: true });
    addEventListener('pointerout', off);

    return () => {
      eye.end();
      removeEventListener('pointermove', to);
      removeEventListener('pointerdown', to);
      removeEventListener('pointerout', off);
    };
  }, [watch]);

  useEffect(() => {
    says.current = talking;
    wake.current();
  }, [talking]);

  return (
    <span
      ref={box}
      role="img"
      aria-label={name}
      className={cx('pkm-base pkm-portrait', className)}
      style={{ width: size }}
    >
      <Drawing person={person} />
    </span>
  );
}
