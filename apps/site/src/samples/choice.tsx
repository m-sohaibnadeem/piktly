import { useKnobs } from '@/lib/knobs';
import { Choice } from '~/components/choice/choice';
export default () => {
  const k = useKnobs();
  return (
    <Choice
      label="How should it reach you?"
      defaultValue="post"
      options={[
        { value: 'post', label: 'By post', note: 'In three to five days', end: 'Free' },
        { value: 'fast', label: 'Tomorrow', note: 'If you order before noon', end: '$9' },
        { value: 'shop', label: 'I’ll pick it up', note: 'At a shop near you', end: 'Free' },
      ]}
      {...k}
    />
  );
};
