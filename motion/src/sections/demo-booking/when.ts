import { fromText, type Day } from '../../components/date-picker/days';

/* A free time is one moment for everybody: "2026-12-29T14:30:00Z". What the clock says then depends on where you are. */
const kept = new Map<string, Intl.DateTimeFormat>();

const clock = (locale: string, zone: string, how: Intl.DateTimeFormatOptions) => {
  const key = locale + zone + JSON.stringify(how);
  let made = kept.get(key);
  if (!made) kept.set(key, (made = new Intl.DateTimeFormat(locale, { ...how, timeZone: zone })));
  return made;
};

/** On which day it is there, and at which hour: 14.5 is half past two. */
export function there(moment: number, zone: string): { day: Day; hour: number } {
  const part: Record<string, string> = {};
  const parts = clock('en-US', zone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    calendar: 'gregory',
    numberingSystem: 'latn',
  }).formatToParts(moment);
  for (const { type, value } of parts) part[type] = value;
  return {
    day: fromText(`${part.year}-${part.month}-${part.day}`) ?? 0,
    hour: +part.hour + +part.minute / 60,
  };
}

export const sayTime = (moment: number, zone: string, locale: string) =>
  clock(locale, zone, { hour: 'numeric', minute: '2-digit' })
    .format(moment)
    .replace(/[\u202f\u00a0]/g, ' ');

export const ownZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** "America/New_York" is "New York", and how far it is from UTC. */
export const zones = (own: string) =>
  [...new Set([own, ...Intl.supportedValuesOf('timeZone')])].map((value) => ({
    value,
    label: value.split('/').slice(1).reverse().join(', ').replaceAll('_', ' ') || value,
    words: value.replace(/[/_]/g, ' '),
  }));

const asleep = (hour: number) => hour < 6.5 || hour >= 22.5;
export const moodAt = (hour: number) => (asleep(hour) ? 'rests' : 'waits') as 'rests' | 'waits';
