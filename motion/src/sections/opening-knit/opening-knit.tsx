import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Knit, type KnitHandle, type KnitProps } from '../../backgrounds/knit/knit';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-knit.css';

export type OpeningKnitProps = OpeningWords &
  Pick<KnitProps, 'chart' | 'size' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, on the same wool. It is smoother under what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<KnitHandle>;
    className?: string;
  };

/**
 * Words on a jumper. The full stop of the title falls on the chart, and from there it is knitted. Press it and it has a
 * hole, and the point mends it.
 */
export function OpeningKnit({
  heading,
  chart,
  size,
  fade,
  front,
  ref,
  className,
  ...rest
}: OpeningKnitProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Knit
      ref={ref}
      className={cx('pkm-open-knit', className)}
      from={stop}
      around={[words, more]}
      chart={chart}
      size={size}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front}
    </Knit>
  );
}
