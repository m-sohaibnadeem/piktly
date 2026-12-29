import { useRef, useState } from 'react';
import { DropdownMenu, type MenuEntry } from '../src/components/dropdown-menu/dropdown-menu';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SORT = [
  { value: 'new', label: 'Newest first' },
  { value: 'old', label: 'Oldest first' },
  { value: 'name', label: 'By name' },
];
export function MenuDemo() {
  const [fail, setFail] = useState(false);
  const failing = useRef(false);
  failing.current = fail;
  const [sort, setSort] = useState('new');
  const [show, setShow] = useState({ thumbs: true, dates: true, hidden: false });
  const [star, setStar] = useState(false);
  const [size, setSize] = useState('m');
  const real = (ms: number) => async () => {
    await wait(ms);
    if (failing.current) {
      setFail(false);
      throw new Error('sample');
    }
  };
  const share: MenuEntry[] = [
    {
      id: 'copy',
      label: 'Copy link',
      icon: 'copy',
      keys: '⌘L',
      onSelect: real(0),
      done: 'Link copied',
      failed: 'Couldn’t copy',
    },
    {
      id: 'mail',
      label: 'Send by email',
      icon: 'mail',
      onSelect: real(1300),
      done: 'Sent',
      failed: 'Couldn’t send',
    },
    {
      id: 'people',
      label: 'Who can open it',
      icon: 'person',
      value: '3 people',
      items: [
        {
          type: 'choice',
          id: 'who',
          label: 'Anyone with the link can',
          value: size,
          onChange: setSize,
          options: [
            { value: 's', label: 'Look', note: 'Nothing can be changed' },
            { value: 'm', label: 'Comment', note: 'Only comments can be added' },
            { value: 'l', label: 'Edit', note: 'Everything can be changed' },
          ],
        },
      ],
    },
  ];
  const view: MenuEntry[] = [
    { type: 'choice', id: 'sort', label: 'Sort', value: sort, onChange: setSort, options: SORT },
    { type: 'line', id: 'l1' },
    {
      type: 'check',
      id: 'thumbs',
      label: 'Small pictures',
      checked: show.thumbs,
      onChange: (thumbs) => setShow((s) => ({ ...s, thumbs })),
    },
    {
      type: 'check',
      id: 'dates',
      label: 'Dates',
      checked: show.dates,
      onChange: (dates) => setShow((s) => ({ ...s, dates })),
    },
    {
      type: 'check',
      id: 'hidden',
      label: 'Hidden files',
      checked: show.hidden,
      onChange: (hidden) => setShow((s) => ({ ...s, hidden })),
    },
  ];
  const more: MenuEntry[] = [
    {
      id: 'star',
      label: star ? 'Remove star' : 'Add star',
      icon: 'star',
      onSelect: () => setStar(!star),
      done: star ? 'Star removed' : 'Star added',
    },
    { id: 'rename', label: 'Rename', icon: 'pencil', keys: 'R', onSelect: () => {}, done: 'Renamed' },
    {
      id: 'move',
      label: 'Move to',
      icon: 'folder',
      items: [
        { id: 'a', label: 'Summer in Lisbon', icon: 'folder', onSelect: real(400), done: 'Moved' },
        {
          id: 'b',
          label: 'Client work',
          icon: 'folder',
          items: [
            { id: 'b1', label: 'Nordlicht Studio', icon: 'folder', onSelect: real(400), done: 'Moved' },
            { id: 'b2', label: 'Harbour café', icon: 'folder', onSelect: real(400), done: 'Moved' },
          ],
        },
        { id: 'c', label: 'Archive', icon: 'folder', note: 'It is already here', disabled: true },
      ],
    },
    { id: 'dup', label: 'Make a copy', icon: 'copy', keys: 'D', onSelect: real(500), done: 'Copied' },
    { type: 'line', id: 'l' },
    {
      id: 'del',
      label: 'Delete',
      icon: 'bin',
      danger: true,
      sure: 'Yes, delete it',
      onSelect: real(500),
      done: 'Deleted',
    },
  ];
  return (
    <main className="steps">
      <div className="desk">
        <div className="tools">
          <b>Old logo ideas</b>
          <DropdownMenu label="Share" items={share} />
          <DropdownMenu label="More" compact items={more} />
        </div>
        <div className="sheet" data-size={show.thumbs ? 'on' : 'off'}>
          {(sort === 'old'
            ? [5, 4, 3, 2, 1, 0]
            : sort === 'name'
              ? [2, 0, 4, 1, 5, 3]
              : [0, 1, 2, 3, 4, 5]
          ).map((i) => (
            <figure key={i}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={DRAW[i]} />
              </svg>
              {show.dates && <figcaption>{12 - i} March</figcaption>}
            </figure>
          ))}
        </div>
        <div className="tools">
          <DropdownMenu label={SORT.find((s) => s.value === sort)!.label} items={view} />
          <span />
        </div>
      </div>
      <nav aria-label="Things to try">
        <button type="button" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">A sample. Nothing is really shared or deleted.</small>
    </main>
  );
}
const DRAW = [
  'M4 12C4 5 20 5 20 12S4 19 4 12S12 12 12 12',
  'M4 18L12 5L20 18L4 11H20Z',
  'M12 4V20M4 12C8 12 12 8 12 4C12 8 16 12 20 12C16 12 12 16 12 20C12 16 8 12 4 12',
  'M5 19V5L19 19V5',
  'M12 4A8 8 0 1 0 20 12A5 5 0 1 0 12 17A3 3 0 1 0 12 11',
  'M4 8C8 4 8 12 12 8S16 12 20 8M4 16C8 12 8 20 12 16S16 20 20 16',
];
