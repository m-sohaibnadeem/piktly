import { useMemo, useState, type ReactNode } from 'react';
import { ClosingGlass } from '../../sections/closing-glass/closing-glass';
import { JobText } from '../../components/job-text/job-text';
import { begin } from './shell';
import { understand } from './understand';
import { toParts } from './views';
import { BRAND, CLOSING, TRY, WRITE } from './words';

/** The three examples, as buttons. */
export function Ideas({ now, onPick }: { now: string; onPick: (text: string) => void }) {
  return (
    <div className="pkm-lwork-ideas" role="group" aria-label={WRITE.label}>
      {WRITE.ideas.map((idea) => (
        <button
          key={idea.name}
          type="button"
          className="pkm-pill"
          data-small
          aria-pressed={idea.text === now}
          onClick={() => onPick(idea.text)}
        >
          {idea.name}
        </button>
      ))}
    </div>
  );
}

/** The last question on the page. Its answer is the first workflow. */
export function Closing({ foot }: { foot: ReactNode }) {
  const [text, setText] = useState('');
  const steps = useMemo(() => understand(text), [text]);

  return (
    <ClosingGlass title={CLOSING.title} text={CLOSING.text} name={BRAND.name} foot={foot}>
      <JobText
        label={CLOSING.label}
        placeholder={TRY.hint}
        value={text}
        onChange={setText}
        parts={toParts(steps)}
        onDone={() => begin(text)}
      >
        <button type="button" className="pkm-pill" data-strong data-small onClick={() => begin(text)}>
          {CLOSING.go}
        </button>
      </JobText>
      <Ideas now={text} onPick={setText} />
    </ClosingGlass>
  );
}
