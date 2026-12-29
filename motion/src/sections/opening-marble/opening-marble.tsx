import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Marble, type MarbleHandle, type MarbleProps } from '../../backgrounds/marble/marble';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-marble.css';

export type OpeningMarbleProps = OpeningWords &
  Pick<MarbleProps, 'pattern' | 'size' | 'inks' | 'seed'> & {
    heading?: 1 | 2;
    /** Small words above the title, on the same label, such as the number of the issue. */
    above?: ReactNode;
    ref?: Ref<MarbleHandle>;
    className?: string;
  };

/**
 * Words on a label, as on the cover of an old book, and around it marbled paper that is being made. The full stop of the
 * title is the first drop of ink.
 */
export function OpeningMarble({
  heading,
  above,
  pattern,
  size,
  inks,
  seed,
  ref,
  className,
  ...rest
}: OpeningMarbleProps) {
  const stop = useRef<HTMLElement>(null);
  const label = useRef<HTMLDivElement>(null);

  return (
    <Marble
      ref={ref}
      className={cx('pkm-open-marble', className)}
      from={stop}
      around={[label]}
      pattern={pattern}
      size={size}
      inks={inks}
      seed={seed}
      part={0}
    >
      <div ref={label} className="pkm-open-marble-label">
        <svg aria-hidden="true">
          <rect x="0.5" y="0.5" pathLength="1" />
          <rect x="4.5" y="4.5" pathLength="1" />
        </svg>
        {above && <div className="pkm-open-marble-above">{above}</div>}
        <Opening {...rest} heading={heading} stop={stop} />
      </div>
    </Marble>
  );
}
