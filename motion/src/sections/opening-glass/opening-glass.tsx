import { useRef, type ReactNode, type Ref } from 'react';
import { cx, useSize } from '../../foundation/base';
import { Glass, type GlassHandle, type GlassProps } from '../../backgrounds/glass/glass';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-glass.css';

export type OpeningGlassProps = OpeningWords &
  Pick<GlassProps, 'rib'> & {
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The glass is quiet around what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<GlassHandle>;
    className?: string;
  };

/** How far the pane stands from the edges, and from the bar at the top. */
const EDGE = 20;
const TOP = 100;

/**
 * Words beside a pane of ribbed glass. The full stop of the title falls, goes behind the glass, and lights up what is
 * there. Where there is little room, the pane stands under the words.
 */
export function OpeningGlass({ heading, rib, front, ref, className, ...rest }: OpeningGlassProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { w, h, rtl } = useSize(box);
  const under = useSize(more).h + useSize(words).h;
  const narrow = w > 0 && w < 860;
  const wide = Math.max(1, w);
  const high = Math.max(1, h);
  const from = narrow ? Math.min(0.66, (TOP + under + 76) / high) : TOP / high;

  return (
    <Glass
      ref={ref}
      className={cx('pkm-open-glass', className)}
      from={stop}
      rib={rib ?? (narrow ? 22 : 30)}
      pane={{
        x: narrow || rtl ? EDGE / wide : 0.52,
        y: from,
        w: narrow ? 1 - (2 * EDGE) / wide : 0.48 - EDGE / wide,
        h: 1 - from - EDGE / high,
      }}
      part={0}
    >
      <div ref={box}>
        <Opening {...rest} heading={heading} lay="side" stop={stop} words={words} more={more} />
      </div>
      {front}
    </Glass>
  );
}
