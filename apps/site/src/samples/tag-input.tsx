import { useKnobs } from '@/lib/knobs';
import { TagInput } from '~/components/tag-input/tag-input';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim">
      <TagInput
        label="Topics"
        defaultValue={['Design', 'Type']}
        placeholder="Add a topic"
        suggestions={['Motion', 'Colour', 'Icons', 'Print', 'Photography']}
        max={8}
        {...k}
      />
    </div>
  );
};
