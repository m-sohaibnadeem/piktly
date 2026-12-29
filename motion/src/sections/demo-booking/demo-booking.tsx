import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { firstOf, monthOf, say as sayDay, type Day } from '../../components/date-picker/days';
import { checkEmail } from '../../components/email-sign-up/check-email';
import { cx, messageOf, say as fill } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Written } from '../../foundation/written';
import { MonthDays } from '../../components/month-days/month-days';
import type { Mood } from '../../components/paper-eyes/paper-eyes';
import { PaperSky } from '../../components/paper-sky/paper-sky';
import { ReceiptButton } from '../../components/receipt-button/receipt-button';
import { Select } from '../../components/select/select';
import { TextField } from '../../components/text-field/text-field';
import { TimeSlips } from '../../components/time-slips/time-slips';
import { moodAt, ownZone, sayTime, there, zones } from './when';
import './demo-booking.css';

const WORDS = {
  times: 'Free times on {day}',
  zone: 'Your time zone',
  none: 'Nothing is free in {month}.',
  failed: 'The free days didn’t load.',
  again: 'Try again',
  next: 'Go to {month}',
  name: 'Your name',
  email: 'Your work email',
  noName: 'Who are we meeting?',
  book: 'Book {day}, {time}',
  busy: 'Booking',
  done: 'Booked',
  taken: '{time} was just taken. These are still free.',
  wrong: 'That didn’t work. Nothing was booked.',
  other: 'Choose another time',
  you: 'You',
};

export type Booking = {
  /** The moment, as "2026-12-29T14:30:00.000Z". */
  start: string;
  name: string;
  email: string;
  /** Where they are: "Europe/Lisbon". For the invitation. */
  zone: string;
};

export type DemoBookingProps = {
  /** Who they will talk to. */
  host: {
    name: string;
    /** Where that person is. Then their clock is shown too. */
    zone?: string;
    friend?: (mood: Mood, time: string | null) => ReactNode;
  };
  /** Who stands for the visitor. */
  you?: (mood: Mood) => ReactNode;
  /** One line above the days: "30 minutes, by video". */
  text?: string;
  /** All free moments between these two, as "2026-12-29T14:30:00Z". */
  free: (from: Date, to: Date) => Promise<string[]> | string[];
  /** How many months can be looked at. */
  months?: number;
  /** Books it. Give back "taken" if somebody was faster. Throw an Error to say what went wrong. */
  onBook: (booking: Booking) => Promise<'taken' | void> | 'taken' | void;
  /** Said when it is booked: where the invitation is. */
  after?: (booking: Booking) => ReactNode;
  /** 0 is Sunday. Without it, what is usual for the `locale`. */
  weekStart?: number;
  locale?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const DAY = 86400000;
type Month = { bad?: boolean; list: number[] };
const NO: Month = { list: [] };

/**
 * A day, a time, a name. What you choose stays, and the rest folds into it. The sky shows what time of the
 * day it will be for you.
 */
export function DemoBooking({
  host,
  you,
  text,
  free,
  months = 3,
  onBook,
  after,
  weekStart,
  locale = 'en-US',
  words,
  className,
}: DemoBookingProps) {
  const labels = { ...WORDS, ...words };
  /* Only the browser knows where you are and what time it is. */
  const [now, setNow] = useState<{ at: number; zone: string } | null>(null);
  const [zone, setZone] = useState('');
  const [turned, setTurned] = useState<Day | null>(null);
  const [got, setGot] = useState<Record<number, Month | undefined>>({});
  const [day, setDay] = useState<Day | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [gone, setGone] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [wrong, setWrong] = useState<{ name?: string; email?: string; all?: string }>({});
  const [phase, setPhase] = useState<'edit' | 'busy' | 'done'>('edit');
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const soon = setTimeout(() => {
      const own = ownZone();
      setNow({ at: Date.now(), zone: own });
      setZone(own);
    });
    return () => clearTimeout(soon);
  }, []);

  const today = now ? there(now.at, zone).day : 0;
  const month = turned ?? today;
  const page = monthOf(month);

  const ask = useRef(free);
  useEffect(() => {
    ask.current = free;
  });
  const missing = !!now && !got[page];

  /* One day more on both sides, because the month begins earlier or later where you are. */
  useEffect(() => {
    if (!missing) return;
    let left = false;
    const keep = (it: Month) => !left && setGot((old) => ({ ...old, [page]: it }));
    void (async () => {
      try {
        const list = await ask.current(
          new Date((firstOf(page) - 1) * DAY),
          new Date((firstOf(page + 1) + 1) * DAY),
        );
        keep({ list: list.map((one) => Date.parse(one)).filter((one) => one > Date.now()) });
      } catch {
        keep({ list: [], bad: true });
      }
    })();
    return () => {
      left = true;
    };
  }, [missing, page]);

  const { list, bad } = got[page] ?? NO;
  const byDay = useMemo(() => {
    const days = new Map<Day, number[]>();
    if (!zone) return days;
    for (const one of [...new Set(list)].sort((a, b) => a - b)) {
      if (gone.includes(one)) continue;
      const { day: on } = there(one, zone);
      if (monthOf(on) !== page) continue;
      days.set(on, [...(days.get(on) ?? []), one]);
    }
    return days;
  }, [list, gone, zone, page]);
  const days = useMemo(() => new Set(byDay.keys()), [byDay]);

  const times = (day !== null && byDay.get(day)) || [];
  const chosen = start !== null;
  const over = phase === 'done';
  const seen = pointed ?? start;
  const hour = seen !== null ? there(seen, zone).hour : now ? there(now.at, zone).hour : 10;
  const moment = seen ?? now?.at ?? null;
  const theirs = moment !== null && host.zone ? there(moment, host.zone).hour : hour;
  const clock = (where: string) => (moment !== null ? sayTime(moment, where, locale) : '');
  const long = (it: Day) => sayDay(it, locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const monthName = (it: Day) => sayDay(it, locale, { month: 'long' });

  const pickDay = (it: Day | null) => {
    setDay(it);
    setStart(null);
    setWrong({});
  };

  const pickTime = (id: string) => {
    setStart(+id);
    setPointed(null);
    setWrong({});
    /* On a phone the keyboard would jump up. There, it waits until you touch the field. */
    if (matchMedia('(pointer: fine)').matches && !name)
      setTimeout(() => form.current?.querySelector('input')?.focus({ preventScroll: true }), 60);
  };

  /* The button that was pressed is gone. Go on with the times, or with the days if there are none. */
  const goOn = () =>
    setTimeout(() => {
      const find = (where: string) => form.current?.querySelector<HTMLElement>(where);
      (find('.pkm-slips li:not([inert]) button') ?? find('.pkm-month button[data-day]'))?.focus({
        preventScroll: true,
      });
    }, 60);

  const book = async (event: FormEvent) => {
    event.preventDefault();
    if (phase !== 'edit' || start === null || day === null) return;
    const who = name.trim();
    const mail = checkEmail(email.trim());
    if (!who || mail) {
      setWrong({ name: who ? undefined : labels.noName, email: mail?.text });
      form.current!.querySelectorAll('input')[who ? 1 : 0].focus();
      return;
    }
    setWrong({});
    setPhase('busy');
    try {
      const answer = await onBook({
        start: new Date(start).toISOString(),
        name: who,
        email: email.trim(),
        zone,
      });
      if (answer === 'taken') {
        setGone((old) => [...old, start]);
        setWrong({ all: fill(labels.taken, { time: sayTime(start, zone, locale) }) });
        setStart(null);
        if (times.length < 2) setDay(null);
        setPhase('edit');
        goOn();
      } else setPhase('done');
    } catch (reason) {
      setWrong({ all: messageOf(reason, labels.wrong) });
      setPhase('edit');
    }
  };

  const again = () => {
    setPhase('edit');
    setStart(null);
    goOn();
  };

  const short = day !== null ? sayDay(day, locale, { weekday: 'long' }) : '';
  const time = start !== null ? sayTime(start, zone, locale) : '';
  const options = useMemo(() => (now ? zones(now.zone) : []), [now]);
  const nothing = !!now && !missing && !days.size;
  const lastMonth = firstOf(monthOf(today) + months - 1);
  const mood = (at: number): Mood => (over ? 'happy' : moodAt(at));

  return (
    <div className={cx('pkm-base pkm-booking', className)}>
      <div className="pkm-booking-card" data-over={over || undefined}>
        <PaperSky hour={hour} mood={over ? 'happy' : 'waits'}>
          <div className="pkm-booking-who">
            {[
              { id: 'you', label: labels.you, at: zone, friend: you?.(mood(hour)) },
              {
                id: 'host',
                label: host.name,
                at: host.zone,
                friend: host.friend?.(mood(theirs), over ? time : null),
              },
            ].map((one) => (
              <div key={one.id}>
                <div aria-hidden="true">{one.friend}</div>
                <p>
                  <b>{one.label}</b>
                  {one.at && (
                    <span>
                      <span className="pkm-sr">{chosen ? clock(one.at) : ''}</span>
                      <Written text={clock(one.at)} />
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </PaperSky>

        <form ref={form} noValidate onSubmit={book}>
          {text && <p className="pkm-booking-text">{text}</p>}
          <div inert={phase !== 'edit'}>
            <MonthDays
              month={month}
              onMonth={(to) => {
                setTurned(to);
                pickDay(null);
              }}
              free={over && day !== null ? new Set([day]) : days}
              value={day}
              onChange={pickDay}
              folded={day !== null}
              onUnfold={over ? undefined : () => pickDay(null)}
              wait={missing || !now}
              first={today}
              last={lastMonth}
              weekStart={weekStart}
              locale={locale}
            />
          </div>

          <Fold open={nothing}>
            <div className="pkm-booking-none" role="status">
              <p>{bad ? labels.failed : fill(labels.none, { month: monthName(month) })}</p>
              {bad ? (
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  onClick={() => setGot((old) => ({ ...old, [page]: undefined }))}
                >
                  {labels.again}
                </button>
              ) : (
                page < monthOf(lastMonth) && (
                  <button
                    type="button"
                    className="pkm-pill"
                    data-small
                    onClick={() => setTurned(firstOf(page + 1))}
                  >
                    {fill(labels.next, { month: monthName(firstOf(page + 1)) })}
                  </button>
                )
              )}
            </div>
          </Fold>

          <Fold open={!!wrong.all}>
            <p className="pkm-booking-wrong" role={wrong.all ? 'alert' : undefined}>
              {wrong.all}
            </p>
          </Fold>

          <Fold open={day !== null}>
            <div className="pkm-booking-times" inert={phase !== 'edit'}>
              {times.length > 0 && (
                <TimeSlips
                  label={fill(labels.times, { day: day !== null ? long(day) : '' })}
                  items={times.map((one) => ({ id: String(one), label: sayTime(one, zone, locale) }))}
                  value={start !== null ? String(start) : null}
                  onChange={pickTime}
                  folded={chosen}
                  onUnfold={() => setStart(null)}
                  onPoint={(id) => setPointed(id ? +id : null)}
                  another={labels.other.toLocaleLowerCase(locale)}
                />
              )}
            </div>
          </Fold>

          <Fold open={!chosen}>
            <div className="pkm-booking-zone">
              <span aria-hidden="true">{labels.zone}</span>
              {options.length > 0 && (
                <Select
                  filter
                  label={labels.zone}
                  options={options}
                  value={zone}
                  onChange={(to) => {
                    setZone(to);
                    pickDay(null);
                  }}
                />
              )}
            </div>
          </Fold>

          <Fold open={chosen && !over}>
            <div className="pkm-booking-fields" inert={phase === 'busy'}>
              <TextField
                label={labels.name}
                name="name"
                autoComplete="name"
                maxLength={120}
                value={name}
                onChange={(value) => {
                  setName(value);
                  setWrong((old) => ({ ...old, name: undefined }));
                }}
                wrong={wrong.name}
              />
              <TextField
                label={labels.email}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(value) => {
                  setEmail(value);
                  setWrong((old) => ({ ...old, email: undefined }));
                }}
                wrong={wrong.email}
              />
            </div>
          </Fold>

          <Fold open={chosen}>
            <div className="pkm-booking-end">
              <ReceiptButton
                strong
                type="submit"
                shape={over ? 'check' : phase === 'busy' ? 'loop' : null}
                label={
                  over
                    ? labels.done
                    : phase === 'busy'
                      ? labels.busy
                      : fill(labels.book, { day: short, time })
                }
                over={over ? 'good' : undefined}
                off={phase !== 'edit'}
              />
              <Fold open={over}>
                <div className="pkm-booking-after" role={over ? 'status' : undefined}>
                  {over && start !== null && (
                    <p>
                      {after?.({
                        start: new Date(start).toISOString(),
                        name: name.trim(),
                        email: email.trim(),
                        zone,
                      })}
                    </p>
                  )}
                  <button type="button" className="pkm-pill" onClick={again}>
                    {labels.other}
                  </button>
                </div>
              </Fold>
            </div>
          </Fold>
        </form>
      </div>
    </div>
  );
}
