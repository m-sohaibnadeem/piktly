import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Mist, type MistHandle, type MistProps } from '../../backgrounds/mist/mist';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-mist.css';

export type OpeningMistProps = OpeningWords &
  Pick<MistProps, 'thick' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The picture is quiet around what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<MistHandle>;
    className?: string;
  };

/** Words that stand in the mist, as large as they can be. The full stop of the title falls behind them and is a light, and every letter throws its shadow, or lets the light through at night. */
export function OpeningMist({ heading, thick, fade, front, ref, className, ...rest }: OpeningMistProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Mist
      ref={ref}
      className={cx('pkm-open-mist', className)}
      from={stop}
      cast={words}
      around={[more]}
      thick={thick}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} lay="foot" stop={stop} words={words} more={more} />
      {front}
    </Mist>
  );
}
