/** Numbers, times and the guess of when it runs out. Nothing here draws anything. */
export type Moment = Date | number | string;

export const timeOf = (moment: Moment | undefined) => {
  if (moment === undefined) return null;

  const t =
    moment instanceof Date ? moment.getTime() : typeof moment === 'number' ? moment : Date.parse(moment);

  return Number.isFinite(t) ? t : null;
};

/** 1240000 becomes 1.24 and "M". */
export function shorten(count: number, locale: string) {
  const digits =
    Math.abs(count) >= 1000
      ? { maximumSignificantDigits: 3 }
      : { maximumFractionDigits: Math.abs(count) < 100 ? 1 : 0 };

  const parts = new Intl.NumberFormat(locale, { notation: 'compact', ...digits }).formatToParts(count);
  const text = parts.map((part) => part.value).join('');
  const fraction = parts.find((part) => part.type === 'fraction')?.value ?? '';

  const whole = parts
    .filter((part) => part.type === 'integer')
    .map((part) => part.value)
    .join('');

  return {
    text,
    value: Number(`${whole}.${fraction || 0}`),
    decimals: fraction.length,
    tail: parts
      .filter((part) => part.type === 'compact')
      .map((part) => part.value)
      .join('')
      .trim(),
    point: parts.find((part) => part.type === 'decimal')?.value ?? '.',
  };
}

/** Whole percent. It is only 100 when it really is all used, and only 0 when nothing is. */
export function percentOf(used: number, limit: number) {
  if (limit <= 0) return used > 0 ? 100 : 0;
  const p = (used / limit) * 100;
  return p >= 100 ? Math.floor(p + 1e-9) : used > 0 ? Math.max(1, Math.floor(p + 1e-9)) : 0;
}

/** "2 hr 14 min", "3 days". Rounded up, so that it never promises too much. */
export function lasting(ms: number, locale: string) {
  const say = (count: number, unit: string, unitDisplay: 'long' | 'short') =>
    new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay }).format(count);

  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return say(s, 'second', 'short');
  const min = Math.ceil(s / 60);
  if (min < 60) return say(min, 'minute', 'short');
  if (min < 1440) {
    const m = min % 60;
    return say(Math.floor(min / 60), 'hour', 'short') + (m ? ` ${say(m, 'minute', 'short')}` : '');
  }

  const h = Math.ceil(min / 60);

  return h < 48
    ? say(1, 'day', 'long') + (h % 24 ? ` ${say(h % 24, 'hour', 'short')}` : '')
    : say(Math.round(h / 24), 'day', 'long');
}

export function dayOf(t: number, now: number, locale: string) {
  const same = new Date(t).toDateString() === new Date(now).toDateString();

  return new Intl.DateTimeFormat(
    locale,
    same
      ? { hour: 'numeric', minute: '2-digit' }
      : t - now < 6 * 864e5
        ? { weekday: 'long', hour: 'numeric', minute: '2-digit' }
        : { day: 'numeric', month: 'long' },
  ).format(t);
}

/** When it is used up if it goes on like this. Null as long as there is too little to go by. */
export function runsOut(
  used: number,
  limit: number,
  from: number | null,
  until: number | null,
  now: number,
): { at: number; before: boolean } | null {
  if (
    from === null ||
    until === null ||
    used <= 0 ||
    used >= limit ||
    now <= from ||
    now >= until ||
    (now - from) / (until - from) < 0.05
  )
    return null;

  const at = from + ((now - from) * limit) / used;
  return { at, before: at < until };
}
