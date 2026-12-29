import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './story-steps.css';

export type StoryStep = {
  id: string;
  /** A few small words above the title: when it was. */
  when?: string;
  title: string;
  text: ReactNode;
};

export type StoryStepsProps = {
  items: StoryStep[];
  /** One picture for all of them. It gets the step that is being read, and goes there. */
  picture: (now: number) => ReactNode;
  /** What this is, for people who can’t see it. */
  label: string;
  heading?: 2 | 3;
  className?: string;
};

/** A text in steps, and one picture that stays beside it while you read. The picture changes with what you read, and never jumps ahead. */
export function StorySteps({ items, picture, label, heading = 2, className }: StoryStepsProps) {
  const Title = `h${heading}` as 'h2';
  const [now, setNow] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const steps = [...box.current!.children];
    /* A step is read from when its top has come over the middle of the window. */
    const look = new IntersectionObserver(
      () => {
        const line = innerHeight * 0.62;
        const over = steps.filter((one) => one.getBoundingClientRect().top < line).length;
        setNow(Math.max(0, over - 1));
      },
      { rootMargin: '0px 0px -38% 0px', threshold: [0, 0.02] },
    );
    for (const one of steps) look.observe(one);
    return () => look.disconnect();
  }, [items.length]);

  return (
    <section className={cx('pkm-base pkm-beside', className)} aria-label={label}>
      <div className="pkm-beside-room">
        <div ref={box}>
          {items.map((one, index) => (
            <div key={one.id} className="pkm-beside-step" data-now={index === now || undefined}>
              {one.when && <p className="pkm-beside-when">{one.when}</p>}
              <Title>{one.title}</Title>
              {one.text}
            </div>
          ))}
        </div>
        <div className="pkm-beside-picture">
          <div>{picture(now)}</div>
        </div>
      </div>
    </section>
  );
}
