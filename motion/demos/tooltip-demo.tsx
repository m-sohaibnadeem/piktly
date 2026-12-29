import { useEffect, useState } from 'react';
import { Ink, type InkShape } from '../src/foundation/ink';
import { Tooltip } from '../src/components/tooltip/tooltip';

const TOOLS: { icon: InkShape; text: string; keys?: string; more?: string }[] = [
  { icon: 'back', text: 'Undo', keys: '⌘ Z' },
  { icon: 'pencil', text: 'Rename', keys: 'R' },
  { icon: 'folder', text: 'Move to a folder', keys: '⇧ ⌘ M' },
  { icon: 'person', text: 'Share', more: 'Anyone you invite can see and change it.' },
];
export function TooltipDemo() {
  const [copied, setCopied] = useState(false);
  const [star, setStar] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <main className="steps tips">
      <div className="set" role="toolbar" aria-label="Document">
        {TOOLS.map((t) => (
          <Tooltip key={t.text} {...t}>
            <button type="button">
              <Ink shape={t.icon} size={20} weight={1.6} />
            </button>
          </Tooltip>
        ))}
        <Tooltip text={copied ? 'Copied' : 'Copy the link'}>
          <button type="button" onClick={() => setCopied(true)}>
            <Ink shape={copied ? 'check' : 'copy'} size={20} weight={1.6} />
          </button>
        </Tooltip>
        <Tooltip text={star ? 'Remove from favourites' : 'Add to favourites'}>
          <button type="button" aria-pressed={star} onClick={() => setStar(!star)}>
            <Ink shape="star" size={20} weight={1.6} />
          </button>
        </Tooltip>
      </div>
      <p>
        Sea otters eat about a quarter of their{' '}
        <Tooltip text="Weight" more="An adult weighs between 14 and 45 kilograms.">
          <button type="button" className="word">
            weight
          </button>
        </Tooltip>{' '}
        every day.
      </p>
      <div className="four">
        {(['left', 'top', 'bottom', 'right'] as const).map((s) => (
          <Tooltip
            key={s}
            text={`${s === 'top' ? 'Above' : s === 'bottom' ? 'Below' : `To the ${s}`}, if there is room`}
            side={s}
          >
            <button type="button">{s[0].toUpperCase() + s.slice(1)}</button>
          </Tooltip>
        ))}
      </div>
      <small className="fine">
        Nothing is copied or shared. Go along the buttons without stopping, press Copy, or use the Tab key. On
        a phone, hold a button.
      </small>
    </main>
  );
}
