import { useEffect, useRef } from 'react';
import { combs, createBath, dice, falls, type Pattern } from './bath';
import './marbled.css';

/**
 * One sheet of marbled paper, dry. The same word is always the same sheet. It is painted once, when somebody is going to see
 * it, and again when the colours change.
 */
export function Marbled({
  seed,
  pattern = 'combed',
  size = 13,
  on = true,
  onPaint,
  className,
}: {
  seed: string;
  pattern?: Pattern;
  size?: number;
  /** False: not yet. */
  on?: boolean;
  /** It has been painted, for the first time or again. */
  onPaint?: (sheet: HTMLCanvasElement) => void;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pots = useRef<HTMLSpanElement>(null);

  const told = useRef(onPaint);

  useEffect(() => {
    told.current = onPaint;
  });

  useEffect(() => {
    const paper = canvas.current!;
    if (!on) return;
    let bath: ReturnType<typeof createBath> | null = null;
    let [w, h] = [0, 0];

    const make = () => {
      bath = createBath();
      const random = dice(seed);

      falls(w, h, size, 4, { x: w * random(), y: h * random() }, random).forEach((fall, i) => {
        bath!.add(fall.x, fall.y, fall.ink);
        bath!.grow([{ x: fall.x, y: fall.y, more: fall.r ** 2 }]);
        if (i % 8 === 7) bath!.tidy(w, h);
      });

      bath.tidy(w, h);

      for (const comb of combs(pattern, size))
        for (let i = 0; i < 6; i++) {
          bath.comb(comb, w, h, i / 6, (i + 1) / 6);
          bath.tidy(w, h);
        }
    };

    const paint = () => {
      const [wide, high] = [paper.offsetWidth, paper.offsetHeight];
      const to = paper.getContext('2d');
      if (!wide || !to) return;

      if (!bath || wide > w * 1.3 || high > h * 1.3) {
        [w, h] = [wide, high];
        make();
      }

      const density = Math.min(devicePixelRatio || 1, 2);
      paper.width = Math.round(wide * density);
      paper.height = Math.round(high * density);
      const k = Math.max(wide / w, high / h) * density;
      const [water, ...inks] = [...pots.current!.children].map((pot) => getComputedStyle(pot).color);
      to.fillStyle = water;
      to.fillRect(0, 0, paper.width, paper.height);
      to.setTransform(k, 0, 0, k, 0, 0);
      to.lineWidth = 0.7;
      bath!.paint(to, w, h, inks, water);
      told.current?.(paper);
    };

    paint();
    const watch = new ResizeObserver(paint);
    watch.observe(paper);
    paper.addEventListener('transitionend', paint);

    return () => {
      watch.disconnect();
      paper.removeEventListener('transitionend', paint);
    };
  }, [seed, pattern, size, on]);

  return (
    <>
      <canvas
        ref={canvas}
        className={'pkm-marbled' + (className ? ' ' + className : '')}
        aria-hidden="true"
      />
      <span ref={pots} className="pkm-marbled-pots" hidden>
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </>
  );
}
