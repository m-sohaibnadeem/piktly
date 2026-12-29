/**
 * A day is a number: how many days it is after 1 January 1970. There are no hours in it, so no time zone can
 * move it.
 */
export type Day = number;

const MS = 86400000;
const at = (d: Day) => new Date(d * MS);

export const dayOf = (y: number, m: number, d: number): Day => {
  const date = new Date(0);
  date.setUTCFullYear(y, m, d);
  return Math.round(date.getTime() / MS);
};

/** "2026-12-24" */
export const toText = (d: Day) => at(d).toISOString().slice(0, 10);

export const fromText = (text: string | null | undefined): Day | null => {
  const match = /^(\d{4})-(\d\d)-(\d\d)/.exec(text ?? '');
  if (!match) return null;
  const d = dayOf(+match[1], +match[2] - 1, +match[3]);
  return toText(d) === match[0] ? d : null;
};

export const todayIs = (): Day => {
  const date = new Date();
  return dayOf(date.getFullYear(), date.getMonth(), date.getDate());
};

/** Months are counted from the year 0. */
export const monthOf = (d: Day) => {
  const date = at(d);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};

export const firstOf = (month: number): Day => dayOf(Math.floor(month / 12), ((month % 12) + 12) % 12, 1);

export const addMonths = (d: Day, count: number): Day => {
  const m = monthOf(d) + count;
  return Math.min(firstOf(m) + at(d).getUTCDate() - 1, firstOf(m + 1) - 1);
};

export const dateOf = (d: Day) => at(d).getUTCDate();

/**
 * Weeks are counted on and on, so that every day has one row and one column. `start` is the first day of a
 * week, 0 is Sunday.
 */
export const rowOf = (d: Day, start: number) => Math.floor((d + 4 - start) / 7);

export const colOf = (d: Day, start: number) => (((d + 4 - start) % 7) + 7) % 7;
export const dayAt = (row: number, col: number, start: number): Day => row * 7 - 4 + start + col;

export function weekStart(locale: string): number {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
      region?: string;
    };

    const item = l.getWeekInfo?.() ?? l.weekInfo;
    if (item) return item.firstDay % 7;
    const text = l.maximize().region ?? '';

    return /^(US|CA|MX|BR|JP|KR|TW|HK|IN|IL|AU|ZA|PH|TH|CO|PE|VE|SA)$/.test(text)
      ? 0
      : /^(EG|AE|DZ|IQ|JO|KW|SY|IR)$/.test(text)
        ? 6
        : 1;
  } catch {
    return 1;
  }
}

const kept = new Map<string, Intl.DateTimeFormat>();

const format = (locale: string, dateTimeFormatOptions: Intl.DateTimeFormatOptions) => {
  const key = locale + JSON.stringify(dateTimeFormatOptions);
  let dateTimeFormat = kept.get(key);

  if (!dateTimeFormat)
    kept.set(
      key,
      (dateTimeFormat = new Intl.DateTimeFormat(locale, {
        ...dateTimeFormatOptions,
        timeZone: 'UTC',
        calendar: 'gregory',
      })),
    );

  return dateTimeFormat;
};

const SHORT = { day: 'numeric', month: 'short', year: 'numeric' } as const;
const plain = (text: string) => text.replace(/[\u2009\u202f\u00a0]/g, ' ');

export const say = (d: Day, locale: string, dateTimeFormatOptions: Intl.DateTimeFormatOptions = SHORT) =>
  plain(format(locale, dateTimeFormatOptions).format(at(d)));

export const sayRange = (a: Day, b: Day, locale: string) =>
  a === b ? say(a, locale) : plain(format(locale, SHORT).formatRange(at(a), at(b)));

const counts = new Map<string, Intl.NumberFormat>();

export const sayNumber = (count: number, locale: string) => {
  let numberFormat = counts.get(locale);
  if (!numberFormat) counts.set(locale, (numberFormat = new Intl.NumberFormat(locale)));
  return numberFormat.format(count);
};

export const sayCount = (count: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(count);

export const sayNear = (d: Day, today: Day, locale: string) => {
  const n = d - today;
  const relativeTimeFormat = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const far = Math.abs(n);

  const text =
    far < 14
      ? relativeTimeFormat.format(n, 'day')
      : far < 61
        ? relativeTimeFormat.format(Math.trunc(n / 7), 'week')
        : far < 730
          ? relativeTimeFormat.format(monthOf(d) - monthOf(today), 'month')
          : relativeTimeFormat.format(Math.trunc(n / 365.25), 'year');

  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
};

/**
 * Reads what somebody types: "24 dec", "12/24", "fri", "tomorrow", "in 3 weeks", in the language of the
 * page.
 */
export function read(
  text: string,
  locale: string,
  today: Day,
  { min = -Infinity, max = Infinity, near = today }: { min?: Day; max?: Day; near?: Day } = {},
): Day | null {
  const low = (value: string) =>
    plain(value).toLocaleLowerCase(locale).replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();

  const letters = low(text);
  if (!letters) return null;
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(text.trim());
  if (iso) return fromText(`${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`);
  const far = +(/\d+/.exec(letters)?.[0] ?? 1);

  if (far < 5000)
    for (const numeric of ['auto', 'always'] as const) {
      const relativeTimeFormat = new Intl.RelativeTimeFormat(locale, { numeric });

      for (const unit of ['day', 'week', 'month', 'year'] as const)
        for (const n of [0, far, -far])
          if (low(relativeTimeFormat.format(n, unit)) === letters)
            return unit === 'day'
              ? today + n
              : unit === 'week'
                ? today + n * 7
                : addMonths(today, n * (unit === 'year' ? 12 : 1));
    }

  const next = /^next /.test(letters);
  const word = letters.replace(/^(next|this|on) /, '');

  if (word.length > 1 && !/\d/.test(word)) {
    const hits = [0, 1, 2, 3, 4, 5, 6].filter((i) =>
      (['long', 'short'] as const).some((weekday) =>
        low(say(today + i, locale, { weekday })).startsWith(word),
      ),
    );

    if (hits.length === 1) {
      const d = today + hits[0];
      return next && rowOf(d, weekStart(locale)) === rowOf(today, weekStart(locale)) ? d + 7 : d;
    }
  }

  const bits = letters.split(/[\s/-]+/).filter(Boolean);
  const numbers = bits.filter((bit) => /^\d+(st|nd|rd|th)?$/.test(bit)).map((bit) => parseInt(bit, 10));
  const names = bits.filter((bit) => /^\p{L}/u.test(bit) && !['de', 'of', 'del', 'den', 'a'].includes(bit));
  const longYear = numbers.find((count) => count > 99);

  const made = (y: number, m: number, d: number) => {
    const x = dayOf(y, m, d);
    return m >= 0 && m < 12 && d > 0 && monthOf(x) === y * 12 + m ? x : null;
  };

  const full = (y: number) => {
    const c = Math.floor(monthOf(today) / 12);
    return y > 99 ? y : 2000 + y > c + 10 ? 1900 + y : 2000 + y;
  };

  const guess = (m: number, d: number) => {
    const y = Math.floor(monthOf(today) / 12);
    const x = made(y, m, d);
    return x !== null && x < min ? made(y + 1, m, d) : x !== null && x > max ? made(y - 1, m, d) : x;
  };

  if (names.length === 1 && numbers.length) {
    const name = names[0];

    const all = [...Array(12).keys()].filter((m) =>
      (['long', 'short'] as const).some((month) =>
        [{ month }, { month, day: 'numeric' } as const].some((o) =>
          low(
            format(locale, o)
              .formatToParts(at(dayOf(2024, m, 1)))
              .find((dateTimeFormatPart) => dateTimeFormatPart.type === 'month')!.value,
          ).startsWith(name),
        ),
      ),
    );

    if (name.length < 3 || all.length !== 1) return null;
    const rest = numbers.filter((x) => x !== longYear);
    if (rest.length === 0 || rest.length > 2) return null;
    const y = longYear ?? rest[1];
    return y === undefined ? guess(all[0], rest[0]) : made(full(y), all[0], rest[0]);
  }

  if (names.length || !numbers.length || numbers.length > 3) return null;
  if (numbers.length === 1)
    return numbers[0] < 32 ? made(Math.floor(monthOf(near) / 12), monthOf(near) % 12, numbers[0]) : null;

  const order = format(locale, { day: 'numeric', month: 'numeric', year: 'numeric' })
    .formatToParts(at(today))
    .map((dateTimeFormatPart) => dateTimeFormatPart.type)
    .filter((value) => value === 'day' || value === 'month' || (value === 'year' && numbers.length === 3));

  const got = (value: string) => numbers[order.indexOf(value as 'day')];
  let m = got('month') - 1;
  let d = got('day');
  if (m > 11 && d <= 12) [m, d] = [d - 1, m + 1];
  return numbers.length === 2 ? guess(m, d) : made(full(got('year')), m, d);
}

/** The same for two: "24 dec - 3 jan", "3 to 9 jan". */
export function readRange(
  text: string,
  locale: string,
  today: Day,
  item: { min?: Day; max?: Day; near?: Day } = {},
): [Day, Day] | null {
  const [one, two, more] = text.split(/\s+(?:to|until|-)\s+|\s*[–—]\s*/);
  if (more !== undefined) return null;
  if (two === undefined) {
    const d = read(one, locale, today, item);
    return d === null ? null : [d, d];
  }

  const b = read(two, locale, today, item);
  if (b === null) return null;
  let a = read(one, locale, today, { ...item, near: b });
  if (a === null) return null;
  if (a > b && !/\d{4}/.test(one)) a = addMonths(a, -12);
  return a <= b ? [a, b] : null;
}
