import { useState, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { SpeechBubble } from '../speech-bubble/speech-bubble';
import './language-bubbles.css';

export type LanguageBubble = {
  lang: string;
  /** The name of the language, in your own. */
  label: string;
  text: string;
  color: string;
  /** Who says it. It is told whether it is being listened to. */
  who?: (heard: boolean) => ReactNode;
};

export type LanguageBubblesProps = {
  items: LanguageBubble[];
  /** The same question in your language: all of them ask it. */
  yours: string;
  yourLang?: string;
  className?: string;
};

/** The same question in every language, as large as it was said. Point at one, or press it, and it is in yours. */
export function LanguageBubbles({ items, yours, yourLang = 'en', className }: LanguageBubblesProps) {
  const [held, setHeld] = useState<number>();
  const [heard, setHeard] = useState<number>();

  return (
    <div className={cx('pkm-base pkm-says', className)}>
      {items.map((one, index) => (
        <div key={one.lang}>
          <SpeechBubble
            text={one.text}
            lang={one.lang}
            back={yours}
            backLang={yourLang}
            label={one.label}
            color={one.color}
            tail={(['start', 'middle', 'end'] as const)[index % 3]}
            held={held === index}
            onHeld={(on) => setHeld(on ? index : undefined)}
            onTurn={(on) => setHeard(on ? index : undefined)}
          />
          {one.who && <div aria-hidden="true">{one.who(held === index || heard === index)}</div>}
        </div>
      ))}
    </div>
  );
}
