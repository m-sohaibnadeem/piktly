import type { Schedule } from '../../components/schedule-picker/schedule-picker';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const nth = (n: number) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd', 21: 'st', 22: 'nd', 23: 'rd' }[n] ?? 'th'}`;

/** The plan in words such as "Every Monday at 8". */
export function readSchedule(words: string): Schedule | null {
  const text = words.toLowerCase();
  if (!/^(every|each|daily|weekly|monthly)\b/.test(text)) return null;
  const time = /\bat (\d{1,2})(?::\d\d)?\s*(am|pm)?/.exec(text);
  const hour = time ? (Number(time[1]) % (time[2] ? 12 : 24)) + (time[2] === 'pm' ? 12 : 0) : 9;
  const day = DAYS.findIndex((name) => text.includes(name));
  const plan = {
    hour,
    day: Math.max(0, day),
    date: Number(/\b(\d{1,2})(?:st|nd|rd|th)\b/.exec(text)?.[1] ?? 1),
  };
  if (day >= 0) return { ...plan, every: 'week' };
  if (/month/.test(text)) return { ...plan, every: 'month' };
  if (/hour/.test(text)) return { ...plan, every: 'hour' };
  return { ...plan, every: /weekday/.test(text) ? 'weekday' : 'day' };
}

/** The other way round. */
export function writeSchedule({ every, hour, day, date }: Schedule) {
  if (every === 'hour') return 'Every hour';
  const when =
    every === 'week'
      ? DAYS[day].charAt(0).toUpperCase() + DAYS[day].slice(1)
      : every === 'month'
        ? `month on the ${nth(date)}`
        : every;
  return `Every ${when} at ${hour}`;
}
