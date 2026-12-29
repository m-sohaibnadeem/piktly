import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { cx, useSeen, useServed } from '../../foundation/base';
import { FootLinks, type FootColumn } from '../../foundation/foot-links';
import { createType, type Type } from './type';
import './footer-dots.css';

export type FooterDotsProps = {
  /** Set in your own font, as big as there is room. Any language will do. */
  name: string;
  /** From one dot to the next, in pixels. They get closer by themselves when the name is small. */
  gap?: number;
  /** Columns of links, each with a title. */
  links?: FootColumn[];
  /** The last small line. */
  note?: ReactNode;
  /** The words of the link to the top. Empty, and there is none. */
  top?: string;
  className?: string;
};

/**
 * The end of a page, with your name over the whole width, made of dots. All of them come out of its full stop. Go through
 * them with your hand, or press.
 */
export function FooterDots({ name, gap = 9, links = [], note, top, className }: FooterDotsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const type = useRef<Type>(null);
  const seen = useSeen(canvas, 0.5);
  const served = useServed();

  useEffect(() => {
    const element = canvas.current!;
    const made = createType(element, { name, gap });
    type.current = made;
    const sizes = new ResizeObserver(() => made.set());
    sizes.observe(element);
    void document.fonts?.ready.then(() => made.set());
    const looks = new MutationObserver(() => made.colours());
    looks.observe(document.documentElement, { attributeFilter: ['class', 'style', 'data-theme'] });
    const night = matchMedia('(prefers-color-scheme: dark)');
    night.addEventListener('change', made.colours);

    return () => {
      sizes.disconnect();
      looks.disconnect();
      night.removeEventListener('change', made.colours);
      made.end();
    };
  }, [name, gap]);

  useEffect(() => {
    if (seen) type.current!.open(served);
  }, [seen, served, name, gap]);

  const spot = (event: PointerEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };

  return (
    <footer className={cx('pkm-base pkm-fdots', className)}>
      <FootLinks links={links} note={note} top={top} />
      <strong className="pkm-sr">{name}</strong>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerMove={(event) => type.current!.hand(...spot(event), true)}
        onPointerLeave={(event) => type.current!.hand(...spot(event), false)}
        onPointerDown={(event) => type.current!.blow(...spot(event))}
      />
    </footer>
  );
}
