import { useState } from 'react';
import { DatePicker, DateRangePicker, type DateRange } from '../src/components/date-picker/date-picker';

const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const TAKEN = [12, 13, 14, 27].map(day);
export function DateDemo() {
  const [due, setDue] = useState('');
  const [trip, setTrip] = useState<DateRange | null>({ from: day(2), to: day(9) });
  return (
    <main className="steps days">
      <div>
        <span>Due</span>
        <DatePicker
          label="Choose a date"
          value={due}
          onChange={setDue}
          presets={[
            { label: 'Today', value: day(0) },
            { label: 'Tomorrow', value: day(1) },
            { label: 'In a week', value: day(7) },
          ]}
        />
      </div>
      <div>
        <span>Stay</span>
        <DateRangePicker
          label="Choose dates"
          value={trip}
          onChange={setTrip}
          min={day(0)}
          closed={(d) => TAKEN.includes(d)}
        />
      </div>
      <div>
        <span>Birthday</span>
        <DatePicker label="Day, month, year" max={day(0)} locale="en-GB" presets={[]} />
      </div>
      <small className="fine">
        Nothing is booked. Type “friday” or “24 dec”, scroll over the days, press the month to get to the
        years, and pull an end of the stay to another week.
      </small>
    </main>
  );
}
