import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import { Sand, type SandHandle, type SandProps } from '../../backgrounds/sand/sand';
import './opening-sand.css';

export type OpeningSandProps = OpeningWords &
  Pick<SandProps, 'stones' | 'day' | 'laps' | 'long' | 'fade'> & {
    heading?: 1 | 2;
    /**
     * What comes after the words, in the same sand. The rake goes around what is marked with `data-stone`.
     */
    front?: ReactNode;
    ref?: Ref<SandHandle>;
    className?: string;
  };

/**
 * Words that lie in raked sand like stones. The full stop of the title falls into it, and rakes around them.
 */
export function OpeningSand({
  heading,
  stones,
  day,
  laps,
  long,
  fade,
  front,
  ref,
  className,
  ...rest
}: OpeningSandProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Sand
      ref={ref}
      className={cx('pkm-open-sand', className)}
      from={stop}
      around={[words, more]}
      stones={stones}
      day={day}
      laps={laps}
      long={long}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front}
    </Sand>
  );
}
