import { useKnobs } from '@/lib/knobs';
import { BellIcon, CopyIcon, EditIcon, HeartIcon, ShareIcon } from '@piktly/react';
import { Tooltip } from '~/components/tooltip/tooltip';
const ALL = [
  [EditIcon, 'Rename', '⌘ R'],
  [CopyIcon, 'Make a copy', '⌘ D'],
  [HeartIcon, 'Keep it close'],
  [ShareIcon, 'Share'],
  [BellIcon, 'Tell me when it changes'],
] as const;
export default () => {
  const k = useKnobs();
  return (
    <div className="row tight">
      {ALL.map(([I, text, keys]) => (
        <Tooltip key={text} text={text} keys={keys} {...k}>
          <button type="button" className="round" aria-label={text}>
            <I size={20} />
          </button>
        </Tooltip>
      ))}
    </div>
  );
};
