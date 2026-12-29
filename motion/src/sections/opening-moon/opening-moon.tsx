import { useRef, type ReactNode, type Ref } from 'react';
import { cx, useSize } from '../../foundation/base';
import { Moon, type MoonHandle, type MoonProps } from '../../backgrounds/moon/moon';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-moon.css';

export type OpeningMoonProps = OpeningWords &
  Pick<MoonProps, 'at' | 'size' | 'gap' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The dots leave room for what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<MoonHandle>;
    className?: string;
  };

/** Words beside a moon. The full stop of the title falls, all dots come out of it, and then it goes around the moon as its light. Where there is little room, the moon rises under the words. */
export function OpeningMoon({
  heading,
  at,
  size,
  gap,
  fade,
  front,
  ref,
  className,
  ...rest
}: OpeningMoonProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { w } = useSize(box);
  const narrow = w > 0 && w < 860;

  return (
    <Moon
      ref={ref}
      className={cx('pkm-open-moon', className)}
      from={stop}
      around={[words, more]}
      at={at ?? (narrow ? { x: 0.5, y: 0.94 } : { x: 0.75, y: 0.54 })}
      size={size ?? (narrow ? 1.1 : 0.94)}
      gap={gap}
      fade={fade}
      part={0}
    >
      <div ref={box}>
        <Opening {...rest} heading={heading} lay="side" stop={stop} words={words} more={more} />
      </div>
      {front}
    </Moon>
  );
}
