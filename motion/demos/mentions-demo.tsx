import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';
import { glide } from '../src/foundation/springs';
import {
  MentionField,
  MentionText,
  type Mention,
  type MentionValue,
} from '../src/components/mentions/mentions';
import { Face } from '../src/components/mentions/face';

/* Five made-up people, drawn here. */
const draw = (back: string, skin: string, hair: string, shirt: string, over: string, under = '') =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${back}"/><g fill="${hair}">${under}</g><path d="M6 42c0-8 6-12 14-12s14 4 14 12z" fill="${shirt}"/><path d="M16 25h8v6a4 4 0 0 1-8 0z" fill="${skin}"/><ellipse cx="20" cy="19" rx="7.5" ry="8.8" fill="${skin}"/><g fill="${hair}">${over}</g></svg>`)}`;
const PEOPLE: Mention[] = [
  {
    id: 'mia',
    name: 'Mia Chen',
    note: 'Design',
    photo: draw(
      '#ffd3c4',
      '#f3c9a8',
      '#2a2422',
      '#f0583b',
      '<path d="M11.5 20c-1-8 3-12.500 8.500-12.500S30 11.500 28.500 20c-1.500-3-3-5-4-6.500-3 1.500-9 2-10.500 1.500-1 1.500-1.800 3-2.500 5z"/>',
      '<path d="M10 14c1-6 5-9 10-9s9 3 10 9l1 16H9z"/>',
    ),
  },
  {
    id: 'leo',
    name: 'Leo Park',
    note: 'Engineering',
    photo: draw(
      '#cfe0ff',
      '#e8b78f',
      '#3a2a1f',
      '#2b50c8',
      '<path d="M12 17c-1-7 3-11 9-11s9 4 7.500 10.500c-1.500-1-2-3-2.500-4.500-4 1.500-8 1-11 .5-1 1-2 3-3 4.500z"/>',
    ),
  },
  {
    id: 'ada',
    name: 'Ada Novak',
    note: 'Words',
    photo: draw(
      '#dcefd8',
      '#f6d5bd',
      '#c4622d',
      '#2e6b46',
      '<path d="M12 18c0-8 4-11 8-11s8.500 3 8 11c-2-2-6-3-7-6-2 3-7 4-9 6z"/><circle cx="20" cy="6" r="4"/>',
    ),
  },
  {
    id: 'sam',
    name: 'Sam Okoro',
    note: 'Photos',
    photo: draw(
      '#f7e2ab',
      '#8a5a3c',
      '#1d1715',
      '#7a4bb0',
      '<path d="M12.300 16c-.8-6 3-9.500 7.700-9.500s8.500 3.500 7.700 9.500c-2-3.500-4.700-4.500-7.700-4.500s-5.700 1-7.700 4.500z"/>',
    ),
  },
  {
    id: 'nora',
    name: 'Nora Lind',
    note: 'Away until Monday',
    photo: draw(
      '#e6d8ff',
      '#f7dcc8',
      '#e8c468',
      '#24685f',
      '<path d="M11.500 21c-1.500-9 3-13.500 8.500-13.500S30 12 28.500 21c-1-4-2-6.500-3.500-8.500-3 2-6 2.500-10 2-1.500 1.500-2.500 4-3.500 6.500z"/>',
      '<path d="M11 15c0-6 4-9 9-9s9 3 9 9v11H11z"/>',
    ),
  },
];
const THINGS: Mention[] = [
  {
    id: 'scout',
    name: 'Scout',
    note: 'Agent, looks things up',
    group: 'Agents',
    kind: 'agent',
    icon: 'search',
    words: 'find search',
  },
  {
    id: 'proof',
    name: 'Proof',
    note: 'Agent, checks spelling',
    group: 'Agents',
    kind: 'agent',
    icon: 'pencil',
    words: 'errors text',
  },
  { id: 'brief', name: 'Logo brief', note: 'Page', group: 'Files', icon: 'page' },
  { id: 'tests', name: 'Colour tests', note: 'Folder', group: 'Files', icon: 'folder', words: 'color' },
];
const ITEMS = [...PEOPLE.map((p) => ({ ...p, group: 'People' })), ...THINGS];
const FAR: Mention[] = [
  { id: 'theo', name: 'Theo Marsh', note: 'Printing' },
  { id: 'ines', name: 'Ines Duarte', note: 'Client' },
  { id: 'moss', name: 'Moss and Sons', note: 'Client' },
];
const YOU: Mention = { id: 'you', name: 'You' };
type Line = { id: number; by: Mention; value: MentionValue; from?: { x: number; y: number } };
const FIRST: Line[] = [
  {
    id: 1,
    by: PEOPLE[1],
    value: {
      text: 'The second one still feels right. @Mia Chen, can we see it small?',
      mentions: [{ ...PEOPLE[0], at: 34 }],
    },
  },
  {
    id: 2,
    by: PEOPLE[0],
    value: { text: 'It’s in @Colour tests now.', mentions: [{ ...THINGS[3], at: 8 }] },
  },
];

function Said({ line }: { line: Line }) {
  const el = useRef<HTMLDivElement>(null);
  const once = useRef(false);
  // The words you wrote travel from the field to their place.
  useLayoutEffect(() => {
    if (once.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    once.current = true;
    const t = el.current!.querySelector('.pkm-at-shown')!;
    const who = el.current!.querySelectorAll('.pkm-at-face, b');
    if (line.from) {
      const r = t.getBoundingClientRect();
      animate(t, { x: [line.from.x - r.left, 0], y: [line.from.y - r.top, 0] }, glide);
      animate([who[0], el.current!.querySelector('b')!], { opacity: [0, 1] }, { duration: 0.2, delay: 0.18 });
    } else if (line.id > 2) animate(el.current!, { opacity: [0, 1], y: [14, 0] }, glide);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={el} className="said">
      <Face item={line.by} size={32} />
      <div>
        <b>{line.by.name}</b>
        <MentionText value={line.value} />
      </div>
    </div>
  );
}
export function MentionsDemo() {
  const [lines, setLines] = useState(FIRST);
  const [run, setRun] = useState(0);
  const [bad, setBad] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const n = useRef(10);
  const later = useRef<number[]>([]);
  useEffect(() => () => later.current.forEach(clearTimeout), []);
  const add = (by: Mention, value: MentionValue, from?: Line['from']) =>
    setLines((l) => [...l, { id: ++n.current, by, value, from }].slice(-5));
  const send = async (value: MentionValue) => {
    await new Promise((r) => setTimeout(r, 700));
    if (bad) {
      setBad(false);
      throw new Error('You seem to be offline. Try again');
    }
    const r = box.current!.querySelector('.pkm-at-words')!.getBoundingClientRect();
    add(YOU, value, { x: r.left, y: r.top });
    const agent = value.mentions.find((m) => m.kind === 'agent');
    if (agent)
      later.current.push(
        window.setTimeout(
          () =>
            add(agent, {
              text:
                agent.id === 'proof'
                  ? 'Read it. No mistakes in this one.'
                  : 'On it. I’ll put what I find in @Logo brief.',
              mentions: agent.id === 'proof' ? [] : [{ ...THINGS[2], at: 31 }],
            }),
          1300,
        ),
      );
  };
  return (
    <main className="steps meant">
      <div className="talk">
        {lines.map((l) => (
          <Said key={l.id} line={l} />
        ))}
      </div>
      <div ref={box} key={run}>
        <MentionField
          items={ITEMS}
          placeholder="Say something, @ to mention"
          onSend={send}
          search={(text) =>
            new Promise((r) =>
              setTimeout(
                () =>
                  r(
                    FAR.filter((f) =>
                      f.name
                        .toLowerCase()
                        .split(' ')
                        .some((w) => w.startsWith(text.toLowerCase())),
                    ),
                  ),
                450,
              ),
            )
          }
        />
      </div>
      <nav aria-label="Things to try">
        <button
          type="button"
          onClick={() => {
            later.current.forEach(clearTimeout);
            setLines(FIRST);
            setRun(run + 1);
            setBad(false);
          }}
        >
          Start again
        </button>
        <button type="button" aria-pressed={bad} onClick={() => setBad(!bad)}>
          {bad ? 'The next one fails' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">Try “@mi”, “@the”, or Backspace on a name. A sample: no one is told.</small>
    </main>
  );
}
