import { useKnobs } from '@/lib/knobs';
import { MultiSelect, Select } from '~/components/select/select';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim gap">
      <Select
        label="Language"
        options={['Deutsch', 'English', 'Español', 'Français', 'Italiano', 'Português', '日本語']}
        defaultValue="English"
        full
        {...k}
      />
      <MultiSelect
        label="Open on"
        options={['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']}
        defaultValue={['Monday', 'Friday']}
        full
        {...k}
      />
    </div>
  );
};
