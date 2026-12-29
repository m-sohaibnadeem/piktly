import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { FlowingNumber } from '../../components/flowing-number/flowing-number';
import { cx, messageOf, say, useServed } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Ink as Icon } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { Fit, Written } from '../../foundation/written';
import { brandOf, digits, forget, goodNumber, goodUntil, number, onPaper, until } from './card';
import { createInk, type Ink } from './ink';
import './checkout.css';

export type CheckoutItem = { id: string; name: string; note?: string; price: number; count?: number };

export type CheckoutWay = {
  id: string;
  name: string;
  note?: string;
  price?: number;
  /** Ask where to bring it. */
  address?: boolean;
  /** What the receipt says if nobody has to be asked: your own address. */
  place?: string;
};

export type CheckoutOrder = {
  items: { id: string; count: number }[];
  total: number;
  way?: string;
  when?: string;
  name: string;
  mail: string;
  address?: { street: string; postcode: string; town: string };
  code?: string;
  pay: string;
  /**
   * Only without `card`. Send it straight to your payment provider, never to your own server, and don't keep
   * it: cards have strict rules.
   */
  card?: { number: string; until: string; code: string };
};

/** `field` takes people back to what is wrong: 'number', 'until', 'cvc', 'mail', … */
export class CheckoutError extends Error {
  field?: Field;
  constructor(message: string, field?: Field) {
    super(message);
    this.name = 'CheckoutError';
    this.field = field;
  }
}

type Field =
  'name' | 'mail' | 'way' | 'street' | 'postcode' | 'town' | 'when' | 'pay' | 'number' | 'until' | 'cvc';

const WORDS = {
  title: 'Checkout',
  name: 'Your name',
  mail: 'Email',
  way: 'How do you get it?',
  street: 'Street and number',
  postcode: 'Postcode',
  town: 'Town',
  when: 'When?',
  pay: 'How do you pay?',
  number: 'Card number',
  until: 'Valid until',
  cvc: 'Code on the back',
  cvcFront: 'Code on the front',
  month: 'MM/YY',
  free: 'Free',
  receipt: 'Your receipt',
  forWhom: 'For',
  to: 'Copy to',
  collect: 'Collect at',
  bring: 'Bring to',
  time: 'On',
  with: 'Pay with',
  paidWith: 'Paid with',
  total: 'Total',
  signed: 'Signed',
  sum: 'Things',
  less: 'One {name} less',
  more: 'One more {name}',
  count: '{n} things',
  one: '1 thing',
  open: 'Show the whole receipt',
  shut: 'Roll it up',
  code: 'I have a code',
  codeName: 'Code',
  use: 'Use it',
  drop: 'Take the code away',
  codeNo: 'That code doesn’t work.',
  go: 'Pay {total}',
  goLater: 'Order',
  busy: 'One moment',
  note: 'To pay is to sign.',
  done: 'Thank you',
  number_: 'Receipt {n}',
  again: 'Order something else',
  nothing: 'There is nothing on the receipt yet.',
  fail: 'That didn’t work, and nothing was paid.',
  needName: 'Who is it for?',
  needMail: 'Where does the receipt go?',
  badMail: 'That address isn’t complete',
  needStreet: 'Where do we ring?',
  needPostcode: 'Which postcode?',
  needTown: 'Which town?',
  needWhen: 'When does it suit you?',
  needNumber: 'Which card?',
  badNumber: 'One of the digits is wrong',
  needUntil: 'Until when?',
  badUntil: 'That is over',
  needCvc: 'The three digits?',
};

export type CheckoutWords = typeof WORDS;

export type CheckoutProps = {
  /** Your name, at the top of the receipt. */
  shop: string;
  items: CheckoutItem[];
  ways?: CheckoutWay[];
  /** Times to choose from. */
  times?: string[];
  /** Ways to pay. With `card: true` the card is asked for. */
  pays?: { id: string; name: string; card?: boolean; note?: string }[];
  /**
   * Your payment provider's own card field, in place of ours. Use it whenever real money is taken: then no
   * card number touches your code, and `order.card` is empty.
   */
  card?: ReactNode;
  /**
   * Take the money. Return what stands on the receipt, or throw: a `CheckoutError` can say which field is
   * wrong.
   */
  onPay: (order: CheckoutOrder) => Promise<{ number?: string; title?: string; text?: string } | void>;
  /** Say what a code is worth, or throw. */
  onCode?: (code: string, sum: number) => Promise<{ off: number; name?: string }>;
  onCount?: (id: string, count: number) => void;
  /** Somebody starts again after paying. */
  onAgain?: () => void;
  defaultValue?: Partial<
    Record<'name' | 'mail' | 'street' | 'postcode' | 'town' | 'way' | 'when' | 'pay', string>
  >;
  sign?: '$' | '€' | '£';
  decimals?: number;
  locale?: string;
  heading?: 1 | 2 | 3;
  words?: Partial<CheckoutWords>;
  className?: string;
};

const LINE: Record<Field, string> = {
  name: 'name',
  mail: 'mail',
  way: 'place',
  street: 'place',
  postcode: 'town',
  town: 'town',
  when: 'when',
  pay: 'card',
  number: 'card',
  until: 'card',
  cvc: 'card',
};

const CARD = [{ id: 'card', name: 'Card', card: true }];

/**
 * The form and the receipt are one sheet of paper. Every letter that you type runs along one line of ink
 * and is written on the receipt.
 */
export function Checkout({
  shop,
  items,
  ways = [],
  times = [],
  pays = CARD,
  card,
  onPay,
  onCode,
  onCount,
  onAgain,
  defaultValue = {},
  sign = '$',
  decimals = 2,
  locale = 'en-US',
  heading = 2,
  words,
  className,
}: CheckoutProps) {
  const labels = useMemo(() => ({ ...WORDS, ...words }), [words]);
  const id = useId();
  const Heading = `h${heading}` as 'h2';
  const calm = !!useReducedMotion();
  const served = useServed();
  const root = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const slip = useRef<HTMLElement>(null);
  const ink = useRef<Ink | null>(null);
  const at = useRef<Field>('name');

  const [item, setV] = useState<Record<Field, string>>({
    name: '',
    mail: '',
    street: '',
    postcode: '',
    town: '',
    number: '',
    until: '',
    cvc: '',
    way: ways[0]?.id ?? '',
    when: times[0] ?? '',
    pay: pays[0]?.id ?? '',
    ...defaultValue,
  });

  const [bad, setBad] = useState<Partial<Record<Field, string>>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [state, setState] = useState<'fill' | 'busy' | 'paid'>('fill');
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState('name');
  const [note, setNote] = useState('');
  const [got, setGot] = useState<{ number?: string; title?: string; text?: string }>({});
  const [asks, setAsks] = useState(false);
  const [code, setCode] = useState('');
  const [off, setOff] = useState<{ code: string; name: string; off: number } | null>(null);
  const [trying, setTrying] = useState(false);
  const [codeBad, setCodeBad] = useState('');
  const n = (record: CheckoutItem) => counts[record.id] ?? record.count ?? 1;
  const way = ways.find((candidate) => candidate.id === item.way);
  const pay = pays.find((entry) => entry.id === item.pay);
  const sum = items.reduce((s, record) => s + record.price * n(record), 0);
  const less = off ? Math.min(off.off, sum) : 0;
  const extra = sum ? (way?.price ?? 0) : 0;
  const total = sum - less + extra;
  const things = items.reduce((s, record) => s + n(record), 0);

  const money = (x: number) =>
    sign + x.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const amex = brandOf(digits(item.number)) === 'Amex';
  const isCard = !!pay?.card && !card;

  const fields: Field[] = [
    'name',
    'mail',
    ...(way?.address ? (['street', 'postcode', 'town'] as const) : []),
    ...(isCard ? (['number', 'until', 'cvc'] as const) : []),
  ];

  const wrong = (field: Field, value = item[field].trim()): string => {
    switch (field) {
      case 'name':
        return value ? '' : labels.needName;
      case 'mail':
        return !value ? labels.needMail : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? '' : labels.badMail;
      case 'street':
        return value ? '' : labels.needStreet;
      case 'postcode':
        return value ? '' : labels.needPostcode;
      case 'town':
        return value ? '' : labels.needTown;
      case 'number':
        return !value ? labels.needNumber : goodNumber(value) ? '' : labels.badNumber;
      case 'until':
        return digits(value).length < 4
          ? labels.needUntil
          : goodUntil(value, new Date())
            ? ''
            : labels.badUntil;
      case 'cvc':
        return digits(value).length === (amex ? 4 : 3) ? '' : labels.needCvc;
      default:
        return '';
    }
  };

  const lines: Record<string, string> = {
    name: item.name,
    mail: item.mail,
    place: way?.address ? item.street : (way?.place ?? ''),
    town: way?.address ? [item.postcode, item.town].filter(Boolean).join(' ') : '',
    when: item.when,
    card: pay?.card
      ? card
        ? pay.name
        : onPaper(item.number) + (item.until.length > 4 ? `  ${item.until}` : '')
      : (pay?.name ?? ''),
  };

  const go = (field: Field) => {
    at.current = field;
    setLive(LINE[field]);
    ink.current?.go(field, LINE[field]);
  };

  const calmNow = useRef(calm);

  useEffect(() => {
    const element = root.current!;
    const entry = createInk(element);
    ink.current = entry;
    for (const key of Object.keys(lines)) entry.say(key, lines[key], false);
    const resizeObserver = new ResizeObserver(() => entry.fit(calmNow.current));
    resizeObserver.observe(element);
    resizeObserver.observe(form.current!);
    const wake = () => entry.fit(calmNow.current);
    addEventListener('scroll', wake, { passive: true });

    const viewObserver = new IntersectionObserver(
      ([otherEntry]) => {
        if (otherEntry.isIntersecting) {
          viewObserver.disconnect();
          requestAnimationFrame(() => entry.go(at.current, LINE[at.current]));
        }
      },
      { threshold: 0.25 },
    );

    viewObserver.observe(element);

    return () => {
      entry.end();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      removeEventListener('scroll', wake);
      ink.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayoutEffect(() => {
    calmNow.current = calm;
    ink.current?.fit(calm);
  }, [calm]);

  const old = useRef(lines);

  useIsoLayoutEffect(() => {
    for (const key of Object.keys(lines))
      if (lines[key] !== old.current[key])
        ink.current?.say(
          key,
          lines[key],
          key === LINE[at.current] && !!form.current?.contains(document.activeElement),
        );

    old.current = lines;
  });

  useIsoLayoutEffect(() => {
    ink.current?.go(at.current, LINE[at.current]);
  }, [live, item.way, item.pay]);

  /* The number is put into groups while you type, and the caret stays behind the digit that you wrote. */
  const caret = useRef<{ el: HTMLInputElement; k: number } | null>(null);

  useIsoLayoutEffect(() => {
    const entry = caret.current;
    caret.current = null;
    if (!entry || document.activeElement !== entry.el) return;
    let j = entry.el.value.length;

    if (entry.k >= 0) {
      j = 0;

      for (let seen = 0; j < entry.el.value.length && seen < entry.k; j++)
        if (/\d/.test(entry.el.value[j])) seen++;
    }

    entry.el.setSelectionRange(j, j);
  });

  const set = (field: Field, value: string) => {
    setV((previous) => ({ ...previous, [field]: value }));

    if (bad[field] && !wrong(field, value.trim()))
      setBad((previous) => ({ ...previous, [field]: undefined }));
    if (note) setNote('');
  };

  const spot = (field: Field) => root.current?.querySelector<HTMLInputElement>(`[data-field="${field}"]`);

  /** The sheet comes apart, or together again. */
  const shift = (to: 'paid' | 'fill') => {
    const element = slip.current!;
    const formElement = form.current!;
    const x0 = element.offsetLeft;

    const box = {
      w: formElement.offsetWidth,
      h: formElement.offsetHeight,
      x: formElement.offsetLeft,
      y: formElement.offsetTop,
    };

    const thin = getComputedStyle(element).getPropertyValue('--_thin').trim() === '1';
    const mark = () => root.current!.querySelector('[data-sign]')!.getBoundingClientRect().top;
    const y0 = mark();
    setState(to);

    requestAnimationFrame(() => {
      const paper = element.parentElement!;

      if (calm || thin) {
        element.style.transform = formElement.style.transform = '';

        if (thin && to === 'paid') {
          /* The name stays where it is, the receipt unrolls above it, and then you see it from the top. */
          scrollBy({ top: mark() - y0, behavior: 'instant' });

          setTimeout(
            () => root.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }),
            calm ? 0 : 500,
          );
        }

        return;
      }

      const x1 = element.offsetLeft;
      const turn = to === 'paid' ? -2.2 * (getComputedStyle(element).direction === 'rtl' ? -1 : 1) : 0;

      animate(element, { x: [x0 - x1, 0], rotate: [turn, 0] }, glide).then(() => {
        element.style.transform = '';
        if (to === 'paid') element.lastElementChild!.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      if (to === 'paid') {
        const target = formElement.cloneNode(true) as HTMLElement;
        target.removeAttribute('data-form');
        target.setAttribute('aria-hidden', 'true');
        target.inert = true;

        target.querySelectorAll('[id],[name]').forEach((node) => {
          node.removeAttribute('id');
          node.removeAttribute('name');
        });

        target.hidden = false;

        Object.assign(target.style, {
          position: 'absolute',
          display: '',
          left: `${box.x}px`,
          top: `${box.y}px`,
          width: `${box.w}px`,
          height: `${box.h}px`,
          zIndex: '-1',
          pointerEvents: 'none',
        });

        paper.prepend(target);

        /* What you filled in goes away under the receipt. */
        animate(
          target,
          {
            x: [0, x1 + element.offsetWidth / 2 - box.x - box.w / 2],
            scaleX: [1, element.offsetWidth / box.w],
            opacity: [1, 1, 0],
          },
          { ...glide, opacity: { duration: 0.42, times: [0, 0.7, 1] } },
        ).then(() => target.remove());
      } else
        animate(
          formElement,
          { x: [x0 - formElement.offsetLeft - formElement.offsetWidth * 0.4, 0], opacity: [0, 1] },
          glide,
        ).then(() => {
          formElement.style.transform = '';
        });
    });
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (state !== 'fill') return;
    if (!things) {
      setNote(labels.nothing);
      setOpen(true);
      ink.current?.no();
      return;
    }

    const miss: typeof bad = {};

    for (const field of fields) {
      const message = wrong(field);
      if (message) miss[field] = message;
    }

    setBad(miss);
    const name = fields.find((field) => miss[field]);

    if (name) {
      spot(name)?.focus();
      go(name);
      ink.current?.no();
      return;
    }

    setNote('');
    setState('busy');
    setOpen(false);

    const order: CheckoutOrder = {
      items: items.filter((candidate) => n(candidate)).map((record) => ({ id: record.id, count: n(record) })),
      total: Math.round(total * 10 ** decimals) / 10 ** decimals,
      name: item.name.trim(),
      mail: item.mail.trim(),
      pay: item.pay,
      ...(way && { way: way.id }),
      ...(item.when && { when: item.when }),
      ...(way?.address && {
        address: { street: item.street.trim(), postcode: item.postcode.trim(), town: item.town.trim() },
      }),
      ...(off && { code: off.code }),
      ...(isCard && { card: { number: digits(item.number), until: item.until, code: digits(item.cvc) } }),
    };

    requestAnimationFrame(() => ink.current?.sign(order.name));

    try {
      const result = await onPay(order);
      if (!root.current) return;
      setGot(result || {});
      setV((previous) => ({ ...previous, number: forget(previous.number), cvc: '' }));
      ink.current?.tear(() => shift('paid'));
    } catch (reason) {
      if (!root.current) return;
      const to = reason instanceof CheckoutError ? reason.field : undefined;
      const message = messageOf(reason, labels.fail);
      setState('fill');

      if (to) setBad({ [to]: message });
      else setNote(message);

      const value = to ?? fields[fields.length - 1];
      at.current = value;
      setLive(LINE[value]);
      ink.current?.back(value, LINE[value]);

      requestAnimationFrame(() =>
        (to ? spot(to) : form.current?.querySelector<HTMLElement>('[type=submit]'))?.focus({
          preventScroll: !to,
        }),
      );
    }
  };

  const after = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (state === 'paid') after.current?.focus({ preventScroll: true });
  }, [state]);

  const again = () => {
    setOff(null);
    setAsks(false);
    setCode('');
    setCounts({});
    setV((previous) => ({ ...previous, number: '', until: '', cvc: '' }));
    setOpen(false);
    shift('fill');
    const field = isCard ? 'number' : 'name';
    at.current = field;
    setLive(LINE[field]);
    onAgain?.();

    requestAnimationFrame(() => {
      ink.current?.back(field, LINE[field]);
      spot(field)?.focus({ preventScroll: true });
    });
  };

  const tryCode = async () => {
    if (!onCode || !code.trim() || trying) return;
    setTrying(true);
    setCodeBad('');

    try {
      const result = await onCode(code.trim(), sum);
      setOff({ code: code.trim(), name: result.name ?? code.trim().toUpperCase(), off: result.off });
      setAsks(false);
      setCode('');
    } catch (reason) {
      setCodeBad(messageOf(reason, labels.codeNo));
    }

    setTrying(false);
  };

  const count = (record: CheckoutItem, step: number) => {
    const to = Math.max(0, n(record) + step);
    if (to === n(record) || state !== 'fill') return;
    setCounts((previous) => ({ ...previous, [record.id]: to }));
    setNote('');
    onCount?.(record.id, to);
  };

  const text = (field: Field, more: Record<string, unknown>, change = (value: string) => value) => {
    const label = field === 'cvc' && amex ? labels.cvcFront : (labels[field as 'name'] as string);
    const message = bad[field];

    return (
      <div className="pkm-till-field" data-bad={message ? '' : undefined} data-size={field}>
        <label htmlFor={id + field}>
          <span className="pkm-sr">{label}</span>
          <Written text={message ?? label} />
        </label>
        <input
          id={id + field}
          data-field={field}
          value={item[field]}
          aria-invalid={!!message}
          aria-describedby={message ? id + field + 'b' : undefined}
          disabled={state !== 'fill'}
          onChange={(event) => {
            const target = event.target;
            const raw = target.value;
            const next = change(raw);
            set(field, next);

            if (next !== raw)
              caret.current = {
                el: target,
                k:
                  (target.selectionStart ?? 0) >= raw.length
                    ? -1
                    : digits(raw.slice(0, target.selectionStart ?? 0)).length,
              };
          }}
          onBlur={() => {
            if (item[field].trim()) {
              const query = wrong(field);

              if (query !== (message ?? ''))
                setBad((previous) => ({ ...previous, [field]: query || undefined }));
            }
          }}
          {...more}
        />
        {message && (
          <span id={id + field + 'b'} className="pkm-sr" role="alert">
            {message}
          </span>
        )}
      </div>
    );
  };

  const choose = (
    field: 'way' | 'when' | 'pay',
    list: { id: string; name: string; note?: string; end?: string }[],
  ) => (
    <fieldset
      className="pkm-till-pick"
      data-field={field}
      data-many={field === 'when' || undefined}
      disabled={state !== 'fill'}
    >
      <legend>{labels[field]}</legend>
      <div>
        {list.map((entry) => (
          <label key={entry.id} data-on={item[field] === entry.id ? '' : undefined}>
            <input
              type="radio"
              name={id + field}
              value={entry.id}
              checked={item[field] === entry.id}
              onChange={() => set(field, entry.id)}
            />
            <span>{entry.name}</span>
            {(entry.note || entry.end) && (
              <small>{[entry.note, entry.end].filter(Boolean).join(' · ')}</small>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );

  const line = (key: string, label: string) => (
    <div data-line={key} data-live={live === key || undefined}>
      <dt>{label}</dt>
      <dd data-val="">
        <span />
      </dd>
    </div>
  );

  const busy = state !== 'fill';
  const goes = isCard || card || pay?.card ? say(labels.go, { total: money(total) }) : labels.goLater;

  return (
    <section
      ref={root}
      className={cx('pkm-base pkm-till', className)}
      data-state={state}
      aria-label={labels.title}
    >
      <div className="pkm-till-paper">
        <form
          ref={form}
          data-form=""
          noValidate
          hidden={state === 'paid'}
          onSubmit={send}
          onFocus={(event) => {
            const field = event.target.closest<HTMLElement>('[data-field]')?.dataset.field as
              Field | undefined;

            if (field && !busy) {
              setOpen(false);
              go(field);
            }
          }}
        >
          <Heading>{labels.title}</Heading>
          <div className="pkm-till-row">
            {text('name', { autoComplete: 'name', autoCapitalize: 'words' })}
            {text('mail', { type: 'email', autoComplete: 'email', inputMode: 'email', spellCheck: false })}
          </div>
          {ways.length > 1 &&
            choose(
              'way',
              ways.map((otherWay) => ({
                ...otherWay,
                end: otherWay.price ? money(otherWay.price) : labels.free,
              })),
            )}
          <Fold open={!!way?.address}>
            <div className="pkm-till-row" data-three="">
              {text('street', { autoComplete: 'street-address' })}
              {text('postcode', { autoComplete: 'postal-code' })}
              {text('town', { autoComplete: 'address-level2' })}
            </div>
          </Fold>
          {times.length > 1 &&
            choose(
              'when',
              times.map((time) => ({ id: time, name: time })),
            )}
          {pays.length > 1 && choose('pay', pays)}
          <Fold open={!!pay?.card}>
            {card ? (
              <div className="pkm-till-own">{card}</div>
            ) : (
              <div className="pkm-till-row" data-card="">
                {text(
                  'number',
                  { inputMode: 'numeric', autoComplete: 'cc-number', placeholder: '0000 0000 0000 0000' },
                  number,
                )}
                {text(
                  'until',
                  { inputMode: 'numeric', autoComplete: 'cc-exp', placeholder: labels.month },
                  (value) => until(value, item.until),
                )}
                {text(
                  'cvc',
                  { inputMode: 'numeric', autoComplete: 'cc-csc', placeholder: amex ? '0000' : '000' },
                  (value) => digits(value).slice(0, amex ? 4 : 3),
                )}
              </div>
            )}
          </Fold>
          <div className="pkm-till-go">
            <button
              type="submit"
              className="pkm-pill"
              data-strong=""
              aria-label={busy ? labels.busy : goes}
              aria-disabled={busy || undefined}
            >
              <Fit text={busy ? labels.busy : goes} />
            </button>
            <p data-bad={note ? '' : undefined}>
              <Written text={note || labels.note} />
              <span className="pkm-sr" role="alert">
                {note}
              </span>
            </p>
          </div>
        </form>
        <article
          ref={slip}
          data-slip=""
          data-open={open || state === 'paid' || undefined}
          aria-label={labels.receipt}
        >
          <header>
            <strong>{shop}</strong>
            <span>{things === 1 ? labels.one : say(labels.count, { n: things })}</span>
            <b aria-hidden="true">{money(total)}</b>
            <button
              type="button"
              className="pkm-tap"
              aria-expanded={open}
              aria-label={open ? labels.shut : labels.open}
              onClick={() => setOpen(!open)}
            >
              <Icon shape={open ? 'less' : 'more'} size={18} />
            </button>
          </header>
          <div className="pkm-till-roll">
            <div>
              <ul>
                {items.map((record) => (
                  <li key={record.id} data-none={n(record) ? undefined : ''}>
                    <span>
                      <b>{record.name}</b>
                      {record.note && <small>{record.note}</small>}
                    </span>
                    <span className="pkm-till-count">
                      <button
                        type="button"
                        className="pkm-tap"
                        aria-label={say(labels.less, { name: record.name })}
                        aria-disabled={!n(record) || busy || undefined}
                        onClick={() => count(record, -1)}
                      >
                        <Icon shape="rest" size={14} />
                      </button>
                      <output aria-live="polite">
                        <Written text={String(n(record))} />
                        <span className="pkm-sr">{n(record)}</span>
                      </output>
                      <button
                        type="button"
                        className="pkm-tap"
                        aria-label={say(labels.more, { name: record.name })}
                        aria-disabled={busy || undefined}
                        onClick={() => count(record, 1)}
                      >
                        <Icon shape="plus" size={14} />
                      </button>
                    </span>
                    <span className="pkm-till-sum">
                      <Written text={money(record.price * n(record))} />
                      <span className="pkm-sr">{money(record.price * n(record))}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Fold open={!!extra}>
                <p className="pkm-till-plus">
                  <span>{way?.name}</span>
                  <span>{money(extra)}</span>
                </p>
              </Fold>
              <Fold open={!!off}>
                <p className="pkm-till-plus" data-off="">
                  <span>
                    {off?.name}
                    <button
                      type="button"
                      className="pkm-tap"
                      aria-label={labels.drop}
                      disabled={busy}
                      onClick={() => setOff(null)}
                    >
                      <Icon shape="cross" size={14} />
                    </button>
                  </span>
                  <span>−{money(less)}</span>
                </p>
              </Fold>
              {onCode && (
                <Fold open={!off && state !== 'paid'}>
                  <div className="pkm-till-code">
                    {asks ? (
                      <>
                        <input
                          autoFocus={!served}
                          aria-label={labels.codeName}
                          placeholder={labels.codeName}
                          value={code}
                          aria-invalid={!!codeBad}
                          autoCapitalize="characters"
                          autoComplete="off"
                          spellCheck={false}
                          onChange={(event) => {
                            setCode(event.target.value);
                            setCodeBad('');
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              void tryCode();
                            }

                            if (event.key === 'Escape') {
                              setAsks(false);
                              setCodeBad('');
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="pkm-pill"
                          data-small=""
                          aria-disabled={trying || busy || undefined}
                          onClick={() => void tryCode()}
                        >
                          {labels.use}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="pkm-till-ask"
                        disabled={busy}
                        onClick={() => setAsks(true)}
                      >
                        {labels.code}
                      </button>
                    )}
                  </div>
                  <p className="pkm-till-codebad" role="alert">
                    {codeBad}
                  </p>
                </Fold>
              )}
            </div>
          </div>
          <dl>
            {line('name', labels.forWhom)}
            {line('mail', labels.to)}
            {ways.length > 0 && line('place', way?.address ? labels.bring : labels.collect)}
            <div
              className="pkm-till-second"
              data-in={way?.address ? '' : undefined}
              data-live={live === 'town' || undefined}
            >
              <div data-line="town">
                <dt />
                <dd data-val="">
                  <span />
                </dd>
              </div>
            </div>
            {times.length > 0 && line('when', labels.time)}
            {line('card', state === 'paid' ? labels.paidWith : labels.with)}
          </dl>
          <div className="pkm-till-end">
            <span>{labels.total}</span>
            <FlowingNumber value={total} size={32} sign={sign} decimals={decimals} locale={locale} live />
          </div>
          <div className="pkm-till-sign">
            <small>{labels.signed}</small>
            <div>
              <svg data-sign="" aria-hidden="true">
                <path />
              </svg>
            </div>
          </div>
          <Fold open={state === 'paid'}>
            <div className="pkm-till-done">
              <Heading ref={after} tabIndex={-1}>
                {(got.title ?? labels.done).replace(/\.\s*$/, '')}
                <span className="pkm-sr">.</span>
                <i data-stop="" aria-hidden="true" />
              </Heading>
              <p>
                {[got.text, got.number && say(labels.number_, { n: got.number })].filter(Boolean).join(' ')}
              </p>
              <button type="button" className="pkm-pill" onClick={again}>
                {labels.again}
              </button>
            </div>
          </Fold>
        </article>
      </div>
      <svg className="pkm-till-ink" aria-hidden="true">
        <path data-ink="" />
        <circle data-pen="" r="3.5" />
      </svg>
    </section>
  );
}
