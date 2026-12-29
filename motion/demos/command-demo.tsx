import { useEffect, useRef, useState } from 'react';
import { MoonIcon, PrinterIcon, SunIcon, TextSizeIcon } from '@piktly/react';
import { CommandMenu, type AnswerPart, type Command } from '../src/components/command-menu/command-menu';

type Note = { id: string; name: string; text: string; star?: boolean };
const NOTES: Note[] = [
  {
    id: 'lisbon',
    name: 'Summer in Lisbon',
    text: 'Trams, tiles and too much coffee. Ask Mia for the photos.',
  },
  { id: 'logo', name: 'Old logo ideas', text: 'The second one still feels right.', star: true },
  { id: 'bread', name: 'Bread that works', text: '500 g flour, 350 g water, one long night.' },
  { id: 'talk', name: 'Talk in November', text: 'Begin with the story about the door.' },
];
const wait = (ms: number, s?: AbortSignal) =>
  new Promise<void>((r) => {
    const t = setTimeout(r, ms);
    s?.addEventListener('abort', () => {
      clearTimeout(t);
      r();
    });
  });
export function CommandDemo() {
  const [notes, setNotes] = useState(NOTES);
  const [at, setAt] = useState('logo');
  const [size, setSize] = useState('m');
  const [fail, setFail] = useState(false);
  const bad = useRef(fail);
  bad.current = fail;
  const note = notes.find((n) => n.id === at) ?? notes[0];
  const theme = document.documentElement.style.colorScheme === 'dark' ? 'dark' : 'light';
  const [, look] = useState(0);
  const paint = (t: string) => {
    document.documentElement.dataset.theme = t;
    setTimeout(() => look((n) => n + 1), 60);
  };
  const change = (c: Partial<Note>) => setNotes((l) => l.map((n) => (n.id === note.id ? { ...n, ...c } : n)));
  const add = () => {
    const id = 'n' + Date.now();
    setNotes((l) => [...l, { id, name: 'Untitled', text: 'Nothing here yet.' }]);
    setAt(id);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (
        e.key === 'n' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target as Element).closest('input, textarea, [popover]')
      )
        add();
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
  const commands: Command[] = [
    {
      id: 'new',
      label: 'New note',
      icon: 'plus',
      group: 'Notes',
      words: 'add create write',
      keys: 'N',
      onSelect: add,
      done: 'New note',
    },
    {
      id: 'open',
      label: 'Open a note',
      icon: 'page',
      group: 'Notes',
      words: 'go to find',
      ask: 'Which note?',
      items: notes.map((n) => ({
        id: n.id,
        label: n.name,
        icon: n.star ? 'star' : 'page',
        checked: n.id === note?.id,
        onSelect: () => setAt(n.id),
      })),
    },
    ...(note
      ? [
          {
            id: 'star',
            label: note.star ? 'Remove the star' : 'Star this note',
            icon: 'star',
            group: 'This note',
            words: 'favourite pin',
            onSelect: () => change({ star: !note.star }),
            done: note.star ? 'Star removed' : 'Starred',
          } as Command,
          {
            id: 'send',
            label: 'Send it to someone',
            icon: 'mail',
            group: 'This note',
            words: 'share email',
            ask: 'To whom?',
            items: ['Mia', 'Jonas', 'Amara'].map((p) => ({
              id: p,
              label: p,
              icon: 'person',
              onSelect: async () => {
                await wait(1500);
                if (bad.current) {
                  setFail(false);
                  throw new Error();
                }
              },
              doing: `Sending to ${p}`,
              done: `Sent to ${p}`,
              failed: `Couldn’t reach ${p}`,
            })),
          } as Command,
          {
            id: 'delete',
            label: 'Delete this note',
            icon: 'bin',
            group: 'This note',
            words: 'remove trash',
            danger: true,
            sure: `Yes, delete “${note.name}”`,
            onSelect: () => setNotes((l) => l.filter((n) => n.id !== note.id)),
            done: 'Note deleted',
          } as Command,
        ]
      : []),
    {
      id: 'theme',
      label: 'Colours',
      icon: <SunIcon size={20} />,
      group: 'How it looks',
      words: 'theme mode appearance',
      ask: 'Light or dark?',
      items: [
        {
          id: 'light',
          label: 'Light',
          icon: <SunIcon size={20} />,
          words: 'day white',
          checked: theme === 'light',
          stay: true,
          onSelect: () => paint('light'),
        },
        {
          id: 'dark',
          label: 'Dark',
          icon: <MoonIcon size={20} />,
          words: 'night black',
          checked: theme === 'dark',
          stay: true,
          onSelect: () => paint('dark'),
        },
      ],
    },
    {
      id: 'size',
      label: 'Text size',
      icon: <TextSizeIcon size={20} />,
      group: 'How it looks',
      words: 'font bigger smaller',
      ask: 'How big?',
      items: [
        ['s', 'Small'],
        ['m', 'Normal'],
        ['l', 'Large'],
      ].map(([id, label]) => ({ id, label, checked: size === id, stay: true, onSelect: () => setSize(id) })),
    },
    {
      id: 'print',
      label: 'Print',
      icon: <PrinterIcon size={20} />,
      group: 'How it looks',
      note: 'Not in this sample',
      disabled: true,
    },
  ];
  async function* ask(q: string, { signal }: { signal: AbortSignal }): AsyncGenerator<AnswerPart> {
    await wait(1300, signal);
    if (bad.current) {
      setFail(false);
      throw new Error('The connection was lost.');
    }
    const [say, run]: [string, string[]] = /dark|night|eyes|bright/i.test(q)
      ? [
          'Dark colours are easier on the eyes in a dim room. I can switch this page over for you now, and you can change it back at any time.',
          ['theme/dark'],
        ]
      : /send|share|mia|jonas/i.test(q)
        ? [
            'Open the note first, then choose who should get it. The note that is open now is the one that will be sent.',
            ['send', 'open'],
          ]
        : /big|small|read|size/i.test(q)
          ? [
              'You can make the text of every note larger or smaller. Nothing else on the page moves.',
              ['size/l', 'size/s'],
            ]
          : [
              'This is a sample with a few fixed answers, not a real AI. Try asking “how do I make this easier on the eyes?”',
              [],
            ];
    for (const w of say.match(/\s*\S+/g)!) {
      if (signal.aborted) return;
      yield w;
      await wait(45, signal);
    }
    yield { run };
  }
  return (
    <main className="steps commanded">
      <div className="desk">
        <div className="tools">
          <b>Notes</b>
          <CommandMenu commands={commands} label="Search or ask" ask={ask} />
        </div>
        <div className="pages" data-size={size}>
          <ul>
            {notes.map((n) => (
              <li key={n.id}>
                <button type="button" aria-current={n === note || undefined} onClick={() => setAt(n.id)}>
                  {n.name}
                </button>
              </li>
            ))}
          </ul>
          {note ? (
            <article>
              <h2>{note.name}</h2>
              <p>{note.text}</p>
              {note.star && <small>Starred</small>}
            </article>
          ) : (
            <article>
              <p>No notes left.</p>
            </article>
          )}
        </div>
      </div>
      <nav aria-label="Things to try">
        <button
          type="button"
          onClick={() => {
            setNotes(NOTES);
            setAt('logo');
          }}
        >
          Start again
        </button>
        <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">
        Try “dark”, “nn”, “snd”, or a question. A sample: nothing is really sent.
      </small>
    </main>
  );
}
