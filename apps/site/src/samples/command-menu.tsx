import { useKnobs } from '@/lib/knobs';
import { CommandMenu, type Command } from '~/components/command-menu/command-menu';

const LIST: Command[] = [
  {
    id: 'new',
    label: 'New note',
    icon: 'plus',
    group: 'Notes',
    words: 'create write',
    onSelect: () => {},
    done: 'New note',
  },
  {
    id: 'move',
    label: 'Move to a folder',
    icon: 'folder',
    group: 'Notes',
    ask: 'Which folder?',
    items: [
      { id: 'home', label: 'Home', icon: 'folder', onSelect: () => {}, done: 'Moved to Home' },
      { id: 'work', label: 'Work', icon: 'folder', onSelect: () => {}, done: 'Moved to Work' },
    ],
  },
  {
    id: 'delete',
    label: 'Delete this note',
    icon: 'bin',
    danger: true,
    sure: 'Yes, delete it',
    onSelect: () => {},
    done: 'Deleted',
  },
];
export default () => {
  const k = useKnobs();
  return <CommandMenu commands={LIST} label="Search or do" hotkey={null} {...k} />;
};
