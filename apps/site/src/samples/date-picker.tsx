import { useKnobs } from '@/lib/knobs';
import { DatePicker, DateRangePicker } from '~/components/date-picker/date-picker';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim gap">
      <DatePicker label="Due date" {...k} />
      <DateRangePicker label="Away" {...k} />
    </div>
  );
};
