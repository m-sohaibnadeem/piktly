import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { DropdownMenu } from '~/components/dropdown-menu/dropdown-menu';
export default () => {
  const k = useKnobs();
  return (
    <div className="row" style={{ minHeight: 40 }}>
      <DropdownMenu
        label="Share"
        items={[
          { id: 'copy', label: 'Copy link', icon: 'copy', onSelect: () => wait(500), done: 'Link copied' },
          { id: 'mail', label: 'Send by email', icon: 'mail', onSelect: () => wait(900), done: 'Sent' },
          { type: 'line', id: 'line' },
          {
            id: 'delete',
            label: 'Delete',
            icon: 'bin',
            danger: true,
            sure: 'Yes, delete it',
            onSelect: () => wait(700),
            done: 'Deleted',
          },
        ]}
        {...k}
      />
    </div>
  );
};
