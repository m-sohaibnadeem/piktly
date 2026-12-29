import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect, useNow } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { Figures } from '../../foundation/numeral';
import { travel } from '../../foundation/point';
import { glide } from '../../foundation/springs';
import { Fit, Written } from '../../foundation/written';
import { Tabs } from '../tabs/tabs';
import { dayOf, lasting, percentOf, runsOut, shorten, timeOf, type Moment } from './amounts';
import { createRope, type Rope } from './rope';
import './usage-meter.css';

export type UsageLimit = {
  id: string;
  /** The time it counts for: "This week". */
  label: string;
  /** `null` while you don't know it yet. */
  used: number | null;
  /** `null` if there is none. */
  limit: number | null;
  /** Written after the amounts: "tokens". */
  unit?: string;
  /** When it started counting. With it, there is a guess of when it runs out. */
  startsAt?: Moment;
  resetsAt?: Moment;
  /** What it was used for. The rest is shown as `other`. */
  parts?: { label: string; used: number }[];
};

const low = (text: string, locale: string) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);

const WORDS = {
  usage: 'Usage',
  close: 'Close',
  other: 'Other',
  used: (label: string) => `used ${label}`,
  left: (label: string) => `left ${label}`,
  of: (used: string, limit: string, unit: string) => `${used} of ${limit}${unit}`,
  free: (used: string, unit: string) => `${used}${unit}, no limit`,
  resets: (time: string) => `Resets in ${time}`,
  resetsNow: 'Resets any moment',
  back: (time: string) => `Back in ${time}`,
  checking: 'Checking',
  near: 'Almost used up',
  full: 'All used up',
  over: (name: string) => `${name} over your limit`,
  none: 'Nothing used yet',
  fresh: 'You have a full amount again',
  out: (when: string) => `At this pace it runs out around ${when}`,
  lasts: 'At this pace it lasts until the reset',
};

export type UsageWords = typeof WORDS;

export type UsageMeterProps = {
  limits: UsageLimit[];
  /** `button`: a small rope that opens. `panel`: always open, as wide as the place it is in. */
  view?: 'button' | 'panel';
  /** Say what is used or what is left. */
  count?: 'used' | 'left';
  /** From this share on it is called almost used up. */
  warnAt?: number;
  /** Your plan, like "Pro plan". */
  plan?: string;
  /** A button for more. */
  more?: { label: string; onClick?: () => void; href?: string };
  /** The time of a reset has come. Ask your server for the new amounts here. */
  onReset?: (id: string) => void;
  /** A press beside it closes it. Turn it off to keep it open next to your work. */
  closeOutside?: boolean;
  locale?: string;
  words?: Partial<UsageWords>;
  className?: string;
};

type Tone = 'ok' | 'near' | 'full' | 'none';
const BIG = 54;
const SMALL = 17;
const TOP = 120;
const DEEP = 50;
const BODY = TOP + DEEP + 20;
const MANY = 5;

const shareOf = (usageLimit: UsageLimit) =>
  usageLimit.used === null || usageLimit.limit === null
    ? -1
    : usageLimit.limit > 0
      ? usageLimit.used / usageLimit.limit
      : usageLimit.used > 0
        ? 1
        : 0;

/**
 * What is left of a limit is the slack in a rope: deep while there is plenty, tight when it is used up, and
 * it falls back down when it starts again.
 */
export function UsageMeter({
  limits,
  view = 'button',
  count = 'used',
  warnAt = 0.8,
  plan,
  more,
  onReset,
  closeOutside = true,
  locale = 'en-US',
  words,
  className,
}: UsageMeterProps) {
  const labels = { ...WORDS, ...words };
  const calm = !!useReducedMotion();
  const panel = view === 'panel';
  const [asked, setAsked] = useState(false);
  const open = panel || asked;
  const [picked, setPicked] = useState<string | null>(null);
  const [lit, setLit] = useState(-1);
  const [said, setSaid] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const words1 = useRef<HTMLSpanElement>(null);
  const rope = useRef<Rope>(null);
  const stroke = useRef({ x: 0, y: 0, t: 0 });

  /* The button shows the limit that is closest to its end, because that is the one that stops you. */
  const tight = limits.reduce<UsageLimit | undefined>(
    (result, usageLimit) => (!result || shareOf(usageLimit) > shareOf(result) ? usageLimit : result),
    undefined,
  );

  const now = limits.find((usageLimit) => usageLimit.id === picked) ?? tight;
  const used = now?.used ?? null;
  const limit = now?.limit ?? null;
  const share = now ? shareOf(now) : -1;
  const tone: Tone = share < 0 ? 'none' : share >= 1 ? 'full' : share >= warnAt ? 'near' : 'ok';

  const clock = useNow(
    limits.some((usageLimit) => usageLimit.resetsAt !== undefined),
    1000,
  );

  const until = timeOf(now?.resetsAt);
  const wait = clock !== null && until !== null ? until - clock : null;
  const unit = now?.unit ? ` ${now.unit}` : '';
  const percent = used !== null && limit !== null ? percentOf(used, limit) : null;

  const amount =
    used === null
      ? null
      : percent !== null
        ? {
            value: count === 'left' ? Math.max(0, 100 - percent) : percent,
            decimals: 0,
            tail: '%',
            point: '.',
          }
        : shorten(used, locale);

  const digits = amount ? String(Math.floor(amount.value)).length + amount.decimals : 0;

  const parts = (() => {
    if (!now?.parts?.length || used === null) return [];
    let all = now.parts.map((part) => ({ label: part.label, used: Math.max(0, part.used) }));
    const rest = used - all.reduce((sum, item) => sum + item.used, 0);
    if (all.length > MANY) all = all.sort((a, b) => b.used - a.used);
    const small = all.slice(MANY - 1);
    const list = all.length > MANY ? all.slice(0, MANY - 1) : all;

    const other =
      (all.length > MANY ? small.reduce((sum, item) => sum + item.used, 0) : 0) + Math.max(0, rest);

    if (other > used * 0.0005) list.push({ label: labels.other, used: other });
    return list.slice(0, MANY + 1);
  })();

  const whole = parts.reduce((sum, item) => sum + item.used, 0) || 1;

  const text =
    used === null
      ? labels.checking
      : tone === 'full' && wait !== null
        ? wait > 0
          ? labels.back(lasting(wait, locale))
          : labels.resetsNow
        : '';

  const [size, setSize] = useState({ wide: 0, vw: 0, body: 0, words: 0 });

  const [spot, setSpot] = useState<{ end: boolean; up: boolean; x: number; y: number }>({
    end: false,
    up: false,
    x: 0,
    y: 0,
  });

  useIsoLayoutEffect(() => {
    const read = () =>
      setSize((previous) => {
        const item = {
          wide: root.current!.parentElement?.clientWidth && panel ? root.current!.offsetWidth : 0,
          vw: document.documentElement.clientWidth,
          body: body.current!.offsetHeight,
          words: words1.current?.offsetWidth ?? 0,
        };

        return item.wide === previous.wide &&
          item.vw === previous.vw &&
          item.body === previous.body &&
          item.words === previous.words
          ? previous
          : item;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(root.current!);
    resizeObserver.observe(body.current!);
    if (words1.current) resizeObserver.observe(words1.current);
    addEventListener('resize', read);

    return () => {
      resizeObserver.disconnect();
      removeEventListener('resize', read);
    };
  }, [panel, !!text]);

  const first = !size.vw;
  const wide = panel ? size.wide : Math.min(352, (size.vw || 376) - 24);
  const tall = BODY + size.body;

  const pill =
    (amount
      ? 62 +
        digits * 15.6 * (SMALL / 24) +
        (amount.decimals ? 5 : 0) +
        (amount.tail ? 4 + amount.tail.length * 12.5 : 0) +
        18
      : 62 + 14) + (text ? size.words + (amount ? 8 : 4) : 0);

  useIsoLayoutEffect(() => {
    const item = createRope(svg.current!, () => matchMedia('(prefers-reduced-motion: reduce)').matches);
    rope.current = item;
    return () => item.stop();
  }, []);

  useIsoLayoutEffect(() => {
    rope.current!.use({
      used: used === null ? null : Math.max(0, share),
      parts: parts.map((part) => part.used / whole),
      endless: used !== null && limit === null,
    });
  });

  const shaped = useRef(0);

  useIsoLayoutEffect(() => {
    if (first) return;
    const jump = panel && shaped.current !== wide;
    shaped.current = wide;

    rope.current!.shape(
      open
        ? { ax: 24, bx: wide - 24, y: TOP, deep: DEEP, open: 1 }
        : { ax: 17, bx: 53, y: 16 + 6 * Math.max(0, Math.min(1, share)), deep: 13, open: 0 },
      jump,
    );
  }, [open, wide, first, panel, share]);

  useIsoLayoutEffect(() => {
    rope.current!.light(open ? lit : -1);
  }, [lit, open]);

  const been = useRef(false);
  const shut = useRef(0);

  useIsoLayoutEffect(() => {
    if (first) return;
    const element = card.current!;

    travel(element.querySelectorAll<HTMLElement>('[data-item]'), element, { x: 36, y: 22 }, open, {
      still: !been.current,
    });

    been.current = true;
  }, [open, first, parts.length, limits.length, !!more, !!plan]);

  /* While it is open it lies above the page, on the place of its button. */
  const pin = useCallback(() => {
    const element = card.current;
    const target = root.current;
    if (!element || !target || panel) return;
    const rect = target.getBoundingClientRect();

    setSpot((previous) =>
      previous.x === rect.left && previous.y === rect.top
        ? previous
        : { ...previous, x: rect.left, y: rect.top },
    );
  }, [panel]);

  const show = () => {
    const rect = root.current!.getBoundingClientRect();
    const element = card.current!;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    clearTimeout(shut.current);

    setSpot({
      end: rect.left + wide > vw - 12,
      up: rect.top + tall > vh - 12 && rect.bottom > tall + 12,
      x: rect.left,
      y: rect.top,
    });

    if (element.showPopover && !element.matches(':popover-open')) {
      element.setAttribute('popover', 'manual');
      element.showPopover();
    }

    setAsked(true);
    setAbove(true);
    setSaid('');
    requestAnimationFrame(() => closer.current?.focus({ preventScroll: true }));
  };

  /* It is above the page a little longer than it is open, until it is folded. */
  const [above, setAbove] = useState(false);

  const hide = useCallback((back = true) => {
    setAsked(false);
    setPicked(null);
    setLit(-1);
    if (back) requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
    clearTimeout(shut.current);

    shut.current = window.setTimeout(() => {
      const element = card.current;

      if (element?.hasAttribute('popover')) {
        const on = document.activeElement === opener.current;
        if (element.matches(':popover-open')) element.hidePopover();
        element.removeAttribute('popover');
        setAbove(false);
        if (on) opener.current?.focus({ preventScroll: true });
      }
    }, 520);
  }, []);

  useEffect(() => () => clearTimeout(shut.current), []);

  useEffect(() => {
    if (!asked) return;

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        hide();
      }
    };

    const away = (event: Event) => {
      if (closeOutside && !card.current?.contains(event.target as Node)) hide(false);
    };

    addEventListener('keydown', key, true);
    addEventListener('pointerdown', away, true);
    addEventListener('focusin', away);
    addEventListener('scroll', pin, true);
    addEventListener('resize', pin);

    return () => {
      removeEventListener('keydown', key, true);
      removeEventListener('pointerdown', away, true);
      removeEventListener('focusin', away);
      removeEventListener('scroll', pin, true);
      removeEventListener('resize', pin);
    };
  }, [asked, hide, pin, closeOutside]);

  /* Told once when it gets tight, when it is over, and when it starts again. */
  const [before, setBefore] = useState({ id: now?.id, tone, share });

  if (before.id !== now?.id || before.tone !== tone || before.share !== share) {
    setBefore({ id: now?.id, tone, share });
    const known = before.id === now?.id && before.tone !== 'none' && tone !== 'none';

    if (known && tone === 'near' && before.tone === 'ok') setSaid(labels.near);
    else if (known && tone === 'full' && before.tone !== 'full') setSaid(labels.full);
    else if (known && before.share > 0.02 && share < before.share * 0.5) setSaid(labels.fresh);
  }

  const rung = useRef(new Map<string, number>());

  useEffect(() => {
    if (clock === null) return;

    for (const usageLimit of limits) {
      const time = timeOf(usageLimit.resetsAt);

      if (time !== null && time <= clock && rung.current.get(usageLimit.id) !== time) {
        rung.current.set(usageLimit.id, time);
        onReset?.(usageLimit.id);
      }
    }
  }, [clock, limits, onReset]);

  const brush = (event: PointerEvent) => {
    const rect = card.current!.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const currentStroke = stroke.current;
    const dt = Math.max(8, event.timeStamp - currentStroke.t);

    const hit = rope.current!.brush(
      x,
      y,
      ((x - currentStroke.x) / dt) * 1000,
      ((y - currentStroke.y) / dt) * 1000,
    );

    stroke.current = { x, y, t: event.timeStamp };
    let i = -1;

    if (hit !== null && parts.length > 1 && hit <= share) {
      let sum = 0;
      i = parts.findIndex((part) => (sum += part.used / whole) >= hit / Math.min(1, share));
    }

    setLit(i);
  };

  const flow = calm || first ? { duration: 0 } : glide;

  const guess =
    used !== null && limit !== null && clock !== null
      ? runsOut(used, limit, timeOf(now?.startsAt), until, clock)
      : null;

  const over = used !== null && limit !== null && used > limit;

  const state =
    tone === 'full'
      ? over
        ? labels.over(shorten(used! - limit!, locale).text + unit)
        : labels.full
      : tone === 'near'
        ? labels.near
        : guess && !guess.before
          ? labels.lasts
          : used === 0
            ? labels.none
            : '';

  const line = guess?.before && tone !== 'full' ? labels.out(dayOf(guess.at, clock!, locale)) : state;

  const caption = now
    ? (percent === null ? labels.used : count === 'left' ? labels.left : labels.used)(low(now.label, locale))
    : '';

  const resets = wait === null ? '' : wait > 0 ? labels.resets(lasting(wait, locale)) : labels.resetsNow;

  const facts =
    used === null
      ? labels.checking
      : limit === null
        ? labels.free(shorten(used, locale).text, unit)
        : labels.of(shorten(used, locale).text, shorten(limit, locale).text, unit);

  const spoken = `${labels.usage}: ${amount ? `${amount.value}${amount.tail} ${caption}` : labels.checking}${text && amount ? `. ${text}` : ''}`;
  const w = open ? wide : pill;
  const h = open ? tall : 44;

  const place = panel
    ? undefined
    : asked || above
      ? {
          position: 'fixed' as const,
          top: spot.y,
          ...(spot.end ? { left: 'auto', right: size.vw - spot.x - pill } : { left: spot.x }),
        }
      : { position: 'absolute' as const, top: 0, ...(spot.end ? { left: 'auto', right: 0 } : { left: 0 }) };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-use' + (className ? ' ' + className : '')}
        data-view={view}
        data-tone={tone}
        style={
          panel ? { height: size.body ? tall : undefined } : { width: first ? undefined : pill, height: 44 }
        }
      >
        <motion.div
          ref={card}
          className="pkm-use-card"
          data-open={open || undefined}
          initial={false}
          animate={{
            width: panel ? '100%' : w,
            height: h,
            '--_c': open ? 26 : 22,
            x:
              !panel && open && spot.end
                ? Math.max(12 + wide, Math.min(spot.x + pill, size.vw - 12)) - spot.x - pill
                : 0,
            y: !panel && open && spot.up ? 44 - tall : 0,
          }}
          transition={flow}
          style={place}
          {...(asked
            ? { role: 'dialog', 'aria-label': labels.usage }
            : panel
              ? { role: 'group', 'aria-label': labels.usage }
              : {})}
        >
          <div
            className="pkm-use-zone"
            onPointerMove={open ? brush : undefined}
            onPointerLeave={() => setLit(-1)}
          />
          <svg ref={svg} aria-hidden="true">
            <path data-rest />
            {Array.from({ length: MANY + 1 }, (_, i) => (
              <path
                key={i}
                data-part={i}
                data-pale={(lit >= 0 && lit !== i) || undefined}
                style={{ '--_n': parts.length > 1 ? i : 0 } as object}
              />
            )).reverse()}
            <circle />
          </svg>
          {now && (
            <span
              className="pkm-use-meter"
              role="meter"
              aria-label={caption}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent === null ? undefined : Math.min(100, percent)}
              aria-valuetext={`${facts}${resets ? `. ${resets}` : ''}`}
              hidden={!open}
            />
          )}
          <motion.span
            className="pkm-use-number"
            aria-hidden="true"
            initial={false}
            animate={open ? { x: 22, y: 56, scale: 1 } : { x: 62, y: 13.5, scale: SMALL / BIG }}
            transition={flow}
          >
            {amount && (
              <>
                <Figures
                  value={amount.value}
                  decimals={amount.decimals}
                  point={amount.point === ',' ? ',' : '.'}
                  size={BIG}
                  weight={open ? 3.7 : 4.6}
                  group=""
                />
                {amount.tail && <b>{amount.tail}</b>}
              </>
            )}
          </motion.span>
          {!panel && text && (
            <span
              ref={words1}
              className="pkm-use-words"
              data-away={open || undefined}
              style={{ left: pill - size.words - 18 }}
              aria-hidden="true"
            >
              {text}
            </span>
          )}
          {!panel && (
            <button
              ref={opener}
              type="button"
              className="pkm-use-open"
              aria-label={spoken}
              aria-expanded={asked}
              aria-haspopup="dialog"
              inert={open}
              onClick={show}
            />
          )}
          <div ref={head} className="pkm-use-head" style={{ width: wide || undefined }} inert={!open}>
            <div data-item className="pkm-use-tabs">
              {limits.length > 1 ? (
                <Tabs
                  label={labels.usage}
                  items={limits.map((usageLimit) => ({ id: usageLimit.id, label: usageLimit.label }))}
                  value={now?.id}
                  onChange={(value) => {
                    setPicked(value);
                    setLit(-1);
                  }}
                />
              ) : (
                <b>{now?.label}</b>
              )}
            </div>
            {!panel && (
              <button
                ref={closer}
                data-item
                type="button"
                className="pkm-use-close"
                aria-label={labels.close}
                onClick={() => hide()}
              >
                <Ink shape="cross" size={18} weight={1.5} />
              </button>
            )}
          </div>
          <p
            data-item
            className="pkm-use-caption"
            style={{ width: Math.max(0, wide - 190) }}
            aria-hidden="true"
          >
            <Written text={caption} />
          </p>
          <div ref={body} className="pkm-use-body" style={{ width: wide || undefined }} inert={!open}>
            <div data-item className="pkm-use-facts">
              <Fit text={facts} />
              {resets && <Fit text={resets} />}
            </div>
            {line && (
              <p data-item className="pkm-use-line" key={tone === 'ok' ? 'soft' : 'loud'}>
                <Written text={line} />
              </p>
            )}
            {parts.length > 0 && (
              <ul data-item className="pkm-use-parts" aria-label={facts}>
                {parts.map((part, i) => (
                  <li
                    key={part.label}
                    data-lit={lit === i || undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== 'touch') setLit(i);
                    }}
                    onPointerLeave={() => setLit(-1)}
                    onClick={() => setLit(lit === i ? -1 : i)}
                  >
                    <i style={{ '--_n': parts.length > 1 ? i : 0 } as object} />
                    <span>{part.label}</span>
                    <span>
                      <Written text={shorten(part.used, locale).text} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {(plan || more) && (
              <div data-item className="pkm-use-foot">
                <span>{plan}</span>
                {more &&
                  (more.href ? (
                    <a href={safeLink(more.href)} onClick={more.onClick}>
                      {more.label}
                    </a>
                  ) : (
                    <button type="button" onClick={more.onClick}>
                      {more.label}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </motion.div>
        <span className="pkm-sr" role="status">
          {said}
        </span>
      </div>
    </MotionConfig>
  );
}
