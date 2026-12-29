import { useState, type CSSProperties, type PointerEvent } from 'react';
import { cx, useValue } from '../../foundation/base';
import './speech-bubble.css';

export type SpeechBubbleProps = {
  text: string;
  lang?: string;
  /** What is on the back of it: the same in your language, or the answer. */
  back: string;
  backLang?: string;
  /** Said before the text to everybody who can’t see it: the name of the language, or who says it. */
  label?: string;
  color?: string;
  /** Under which part the one who says it stands. */
  tail?: 'start' | 'middle' | 'end';
  /** Whether it stays on its back. Without it, the bubble keeps that by itself. */
  held?: boolean;
  onHeld?: (held: boolean) => void;
  /** Whether the back is seen, held or only for as long as the pointer is there. */
  onTurn?: (on: boolean) => void;
  className?: string;
};

/** A bubble with two sides. Point at it or press it, and the other side grows from where you touched it. */
export function SpeechBubble({
  text,
  lang,
  back,
  backLang,
  label,
  color = '#ffc83a',
  tail = 'middle',
  held,
  onHeld,
  onTurn,
  className,
}: SpeechBubbleProps) {
  const [kept, keep] = useValue(held, false, onHeld);
  const [over, setOver] = useState(false);
  const on = kept || over;
  const said = on ? back : text;

  /* The other side grows from where it was touched. */
  const from = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--_x', `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty('--_y', `${event.clientY - box.top}px`);
  };

  const point = (now: boolean) => {
    setOver(now);
    onTurn?.(now || kept);
  };

  return (
    <button
      type="button"
      className={cx('pkm-base pkm-bubble', className)}
      data-on={on || undefined}
      data-tail={tail}
      style={{ '--_tone': color } as CSSProperties}
      aria-pressed={kept}
      aria-label={label ? `${label}: ${said}` : said}
      lang={on ? backLang : lang}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        from(event);
        point(true);
      }}
      onPointerLeave={() => point(false)}
      onPointerDown={from}
      onClick={() => {
        keep(!kept);
        onTurn?.(over || !kept);
      }}
    >
      <span lang={lang} aria-hidden="true">
        {text}
      </span>
      <span lang={backLang} aria-hidden="true">
        {back}
      </span>
    </button>
  );
}
