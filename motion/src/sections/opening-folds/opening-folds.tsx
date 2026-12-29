import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Folds, type FoldsHandle, type FoldsProps } from '../../backgrounds/folds/folds';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-folds.css';

export type OpeningFoldsProps = OpeningWords &
  Pick<FoldsProps, 'fold' | 'size' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, on the same sheet. It lies flat under what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<FoldsHandle>;
    className?: string;
  };

/**
 * Words on a sheet of paper. The full stop of the title falls on it, and from there it is folded, all at
 * once. Under the words it stays flat.
 */
export function OpeningFolds({
  heading,
  fold,
  size,
  fade,
  front,
  ref,
  className,
  ...rest
}: OpeningFoldsProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Folds
      ref={ref}
      className={cx('pkm-open-folds', className)}
      from={stop}
      around={[words, more]}
      fold={fold}
      size={size}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front}
    </Folds>
  );
}
