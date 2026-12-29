import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Pool, type PoolHandle, type PoolProps } from '../../backgrounds/pool/pool';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-pool.css';

export type OpeningPoolProps = OpeningWords &
  Pick<PoolProps, 'deep' | 'tile' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The picture is quiet around what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<PoolHandle>;
    className?: string;
  };

/** Words in two corners of a pool. The full stop of the title falls into the water between them, and floats there. */
export function OpeningPool({ heading, deep, tile, fade, front, ref, className, ...rest }: OpeningPoolProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Pool
      ref={ref}
      className={cx('pkm-open-pool', className)}
      from={stop}
      around={[words, more]}
      deep={deep}
      tile={tile}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} lay="corners" stop={stop} words={words} more={more} />
      {front}
    </Pool>
  );
}
