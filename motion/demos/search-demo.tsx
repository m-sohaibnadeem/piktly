import { useState } from 'react';
import parts from '../registry/items/index.mjs';
import { Search, type Found } from '../src/components/search/search';

const EVERYDAY = [
  'pricing',
  'action-button',
  'string-slider',
  'flowing-number',
  'tabs',
  'hold-to-delete',
  'dropdown-menu',
  'email-sign-up',
  'command-menu',
  'file-upload',
  'usage-meter',
  'notifications',
  'dialog',
  'tooltip',
  'switch',
  'date-picker',
  'search',
  'select',
  'one-time-code',
  'choice',
  'checklist',
  'reorder-list',
  'number-stepper',
  'password',
  'tag-input',
  'rating',
  'edit-in-place',
  'people',
  'sheet',
  'table',
  'line-chart',
  'code-block',
  'answer-feedback',
  'carousel',
  'questions',
  'navigation-bar',
  'hero',
  'feature-grid',
  'numbers-row',
  'testimonials',
  'before-after',
];
const RULES: Found[] = [
  ['One surface', 'The thing you press changes its shape. Nothing pops up next to it.'],
  ['One pen line', 'Icons, digits and lines are one stroke, and redraw themselves.'],
  ['Things travel', 'What leaves one place arrives in another. Nothing just vanishes.'],
  [
    'Three springs',
    'Small controls, surfaces, and things coming to rest. Everything moves with one of them.',
  ],
  ['Movement is honest', 'Nothing on the way shows a price, a state or a result that isn’t true.'],
].map(([title, text]) => ({ id: title, title, text, kind: 'Rules' }));
const ALL: Found[] = [
  ...parts.map((p) => ({
    id: p.name,
    title: p.title,
    text: p.about,
    kind: EVERYDAY.includes(p.name) ? 'Everyday' : 'AI',
    href: '#' + p.name,
  })),
  ...RULES,
];
const slow = (q: string, signal: AbortSignal) =>
  new Promise<Found[]>((yes, no) => {
    const t = setTimeout(
      () =>
        /^fail/i.test(q)
          ? no(new Error())
          : yes(ALL.filter((f) => (f.title + ' ' + f.text).toLowerCase().includes(q.toLowerCase()))),
      1300,
    );
    signal.addEventListener('abort', () => clearTimeout(t));
  });

export function SearchDemo() {
  const [last, setLast] = useState('');
  return (
    <main className="steps seeks">
      <div>
        <strong>Piktly</strong>
        <Search
          compact
          hotkey={null}
          items={ALL}
          suggest={['pen', 'price', 'file']}
          onSelect={(f) => setLast(f.title)}
        />
      </div>
      <label>This lab</label>
      <Search
        items={ALL}
        remember="piktly-lab"
        suggest={['pen', 'number', 'answer', 'price']}
        onSelect={(f) => setLast(f.title)}
      />
      <label>A slow server</label>
      <Search
        find={slow}
        hotkey={null}
        words={{ search: 'Try “line”, or “fail”' }}
        onSelect={(f) => setLast(f.title)}
      />
      <small className="fine" role="status">
        {last
          ? `You opened “${last}”.`
          : 'It really searches this lab. Press / to start, use the arrow keys, and watch the glass.'}
      </small>
    </main>
  );
}
