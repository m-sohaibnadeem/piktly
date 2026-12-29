import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FlowingNumber } from '../../components/flowing-number/flowing-number';
import { clamp, cx, isPromise, messageOf, useSize, useValue, without } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { feel, glide } from '../../foundation/springs';
import { StringSlider } from '../../foundation/string-slider';
import { Fit } from '../../foundation/written';
import { createWords, placeIn } from './words';
import './settings-page.css';

const WORDS = {
  list: 'As a list',
  letter: 'As a letter',
  saved: 'Saved',
  saving: 'Saving',
  undo: 'Undo',
  yes: 'Yes',
  no: 'No',
  and: 'and',
  none: 'nothing',
  failed: 'That didn’t work. Nothing was changed.',
};

type Of<T> = {
  id: string;
  /** What it is called: in the list, and for people who hear the page. */
  label: string;
  /** Return a promise and it waits for it. If it fails, the old words come back, and yours say why. */
  onChange?: (value: T) => unknown;
};

export type Setting =
  | ({
      kind: 'text';
      value: string;
      /** Said while there is nothing. */
      empty?: string;
      type?: 'text' | 'email' | 'tel' | 'url';
      /** Say what is wrong with it, if anything. */
      check?: (value: string) => string | undefined;
    } & Of<string>)
  /** One of some. What you write here is what stands in the sentence. */
  | ({ kind: 'pick'; value: string; options: string[] } & Of<string>)
  /** As many as you like: "news, tips and offers". */
  | ({ kind: 'some'; value: string[]; options: string[]; none?: string } & Of<string[]>)
  | ({
      kind: 'amount';
      value: number;
      min: number;
      max: number;
      step?: number;
      unit?: string | ((n: number) => string);
      /** While it is pulled. */
      onPull?: (value: number) => void;
      /** From 0 to 1: how lively the string is there. */
      hum?: (value: number) => number;
    } & Of<number>)
  /** Two ways to say it. One press goes from one to the other. */
  | ({ kind: 'flip'; value: boolean; on: string; off: string } & Of<boolean>)
  /** Anything else. It opens under the line. */
  | {
      kind: 'open';
      id: string;
      label: string;
      says: string;
      danger?: boolean;
      panel: ReactNode | ((close: () => void) => ReactNode);
    };

export type SettingsSection = {
  id: string;
  label: string;
  /** The letter: words, with the settings among them. */
  says: (string | Setting)[];
};

export type SettingsPageProps = {
  title?: string;
  text?: string;
  sections: SettingsSection[];
  view?: 'letter' | 'list';
  defaultView?: 'letter' | 'list';
  onView?: (view: 'letter' | 'list') => void;
  heading?: 'h1' | 'h2' | 'h3';
  /** Decides between 1,000 and 1.000. */
  locale?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

type Value = string | string[] | number | boolean;
type Live = Exclude<Setting, { kind: 'open' }>;
type Bit = { k: string; t: ReactNode; tail?: string; line?: boolean };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const cut = (text: string) => text.split(/\s+/).filter(Boolean);

const useWide = (element: HTMLElement | null) => {
  const [h, set] = useState(0);

  useIsoLayoutEffect(() => {
    if (!element) return;
    const read = () => set(element.offsetHeight);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [element]);

  return h;
};

/**
 * Settings that you read like a letter. The words that you can change are underlined: press one, and the
 * line opens. What you choose goes up into the sentence, and what was there comes down.
 */
export function SettingsPage({
  title = 'Settings',
  text,
  sections,
  view,
  defaultView = 'letter',
  onView,
  heading: Heading = 'h1',
  locale = 'en-US',
  words,
  className,
}: SettingsPageProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [current, setAs] = useValue(view, defaultView, onView);
  const letter = current === 'letter';

  /* What was chosen here counts until what you give changes. */
  const [mine, setMine] = useState<Record<string, { v: Value; base: Value }>>({});

  const [busy, setBusy] = useState<Record<string, true>>({});
  const [undo, setUndo] = useState<{ id: string; v: Value } | null>(null);
  const [told, setTold] = useState('');
  const [wrong, setWrong] = useState<{ id: string; text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [typed, setTyped] = useState<{ id: string; v: string } | null>(null);
  const [stop, setStop] = useState(-1);
  const [, fresh] = useState(0);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const tall = useWide(body);
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const tab = useRef<SVGPathElement>(null);
  const engine = useRef<ReturnType<typeof createWords>>(null);
  const { w } = useSize(root);
  const { h: high } = useSize(inner);
  const size = Math.round(clamp(w * 0.034, 21, 30));
  const byKey = useRef(false);
  const later = useRef(0);
  const runs = useRef(new Map<string, number>());

  const all = sections.flatMap((section) =>
    section.says.filter((say): say is Setting => typeof say !== 'string'),
  );

  const find = (query: string | null) => all.find((setting) => setting.id === query);

  const valueOf = (live: Live): Value => {
    const item = mine[live.id];
    return item && same(item.base, live.value) ? item.v : live.value;
  };

  const last = open ?? wrong?.id ?? null;

  const close = useCallback((back = false) => {
    clearTimeout(later.current);

    setOpen((previous) => {
      if (previous && back)
        requestAnimationFrame(() =>
          root.current?.querySelector<HTMLElement>(`[data-set="${CSS.escape(previous)}"]`)?.focus(),
        );

      return null;
    });

    setWrong(null);
  }, []);

  const save = (live: Live, value: Value, note = true, was = valueOf(live)) => {
    if (same(value, was) && note) return;
    const run = (runs.current.get(live.id) ?? 0) + 1;
    runs.current.set(live.id, run);

    const mark = () => {
      if (note) setUndo({ id: live.id, v: was });
      else setUndo(null);

      setTold(labels.saved);
    };

    const fail = (reason?: unknown) => {
      if (runs.current.get(live.id) !== run) return;
      setBusy((previous) => without(previous, live.id));
      setMine((previous) => ({ ...previous, [live.id]: { v: was, base: live.value } }));
      setTold('');
      setOpen(null);
      setWrong({ id: live.id, text: messageOf(reason, labels.failed) });
    };

    setMine((previous) => ({ ...previous, [live.id]: { v: value, base: live.value } }));
    setWrong(null);
    let result: unknown;

    try {
      result = (live.onChange as ((v: Value) => unknown) | undefined)?.(value);
    } catch (reason) {
      fail(reason);
      return;
    }

    if (result === false) {
      fail();
      return;
    }

    if (isPromise(result)) {
      setBusy((previous) => ({ ...previous, [live.id]: true }));
      setTold(labels.saving);

      result.then((ok) => {
        if (runs.current.get(live.id) !== run) return;
        if (ok === false) {
          fail();
          return;
        }

        setBusy((previous) => without(previous, live.id));
        mark();
      }, fail);
    } else mark();
  };

  const press = (setting: Setting, keyed: boolean) => {
    byKey.current = keyed;
    clearTimeout(later.current);
    setWrong(null);

    if (setting.kind === 'flip') {
      setOpen(null);
      save(setting, !valueOf(setting));
      return;
    }

    if (setting.kind === 'text') {
      setOpen(null);
      setTyped({ id: setting.id, v: valueOf(setting) as string });
      return;
    }

    if (open === setting.id) close(keyed);
    else setOpen(setting.id);
  };

  const write = (s: Live & { kind: 'text' }, go: boolean) => {
    if (!typed) return;
    const value = typed.v.trim();
    setTyped(null);
    if (!go) return;
    const bad = s.check?.(value);

    if (bad) {
      setWrong({ id: s.id, text: bad });
      return;
    }

    save(s, value);
  };

  /* What a setting says at the moment, word by word. */
  const bits = (setting: Setting, tail = ''): Bit[] => {
    const value = setting.kind === 'open' ? setting.says : valueOf(setting);
    const key = (t: string | number) => `v:${setting.id}:${t}`;
    let out: Bit[];

    if (setting.kind === 'pick') {
      const index = setting.options.indexOf(value as string);
      out = cut(value as string).map((letters, i) => ({ k: key(`${index}:${i}`), t: letters }));
    } else if (setting.kind === 'some') {
      const list = setting.options
        .map((option, lineIndex) => [option, lineIndex] as const)
        .filter(([option]) => (value as string[]).includes(option));

      out = list.length
        ? list.flatMap(([option, lineIndex], j) => {
            const texts = cut(option);

            return [
              ...(j && j === list.length - 1 ? [{ k: key('and'), t: labels.and, line: true }] : []),
              ...texts.map((letters, i) => ({
                k: key(`${lineIndex}:${i}`),
                t: letters,
                ...(i === texts.length - 1 && j < list.length - 2 && { tail: ',' }),
              })),
            ];
          })
        : cut(setting.none ?? labels.none).map((letters, i) => ({
            k: key(`none${i}`),
            t: letters,
            line: true,
          }));
    } else if (setting.kind === 'amount') {
      const number = value as number;
      const url = typeof setting.unit === 'function' ? setting.unit(number) : (setting.unit ?? '');

      out = [
        {
          k: key('n'),
          t: (
            <FlowingNumber
              value={number}
              size={(letter ? size : 16) * 0.99}
              weight={(letter ? size : 16) * 0.098}
              decimals={String(setting.step ?? 1).split('.')[1]?.length ?? 0}
              locale={locale}
              live
            />
          ),
        },
        ...cut(url).map((letters, i) => ({ k: key(`u${i}`), t: letters })),
      ];
    } else {
      const letters =
        setting.kind === 'flip'
          ? letter
            ? value
              ? setting.on
              : setting.off
            : value
              ? labels.yes
              : labels.no
          : (value as string) || (setting.kind === 'text' && setting.empty) || '—';

      const seen: Record<string, number> = {};

      out = cut(letters).map((entry) => ({
        k: key(`${entry}${(seen[entry] = (seen[entry] ?? 0) + 1)}`),
        t: entry,
        line: true,
      }));
    }

    if (tail) out[out.length - 1] = { ...out[out.length - 1], tail: (out[out.length - 1].tail ?? '') + tail };
    return out;
  };

  const hear = (setting: Setting) =>
    setting.kind === 'open'
      ? setting.says
      : setting.kind === 'some'
        ? (valueOf(setting) as string[]).join(', ') || (setting.none ?? labels.none)
        : setting.kind === 'amount'
          ? `${new Intl.NumberFormat(locale).format(valueOf(setting) as number)} ${typeof setting.unit === 'function' ? setting.unit(valueOf(setting) as number) : (setting.unit ?? '')}`.trim()
          : String(valueOf(setting) || (setting.kind === 'text' ? (setting.empty ?? '') : ''));

  let count = 0;

  /* Words are counted, so the line can open after the right one. */
  const gap = (
    <span className="pkm-pref-gap" data-gap aria-hidden="true" style={{ height: last ? tall : 0 }} />
  );

  const one = (setting: Setting, tail?: string) => {
    if (typed?.id === setting.id && setting.kind === 'text') {
      const at = count++;

      return (
        <Fragment key={setting.id}>
          <span
            className="pkm-pref-word pkm-pref-type"
            data-n={at}
            data-k={`v:${setting.id}:type`}
            data-of={setting.id}
            data-line=""
          >
            <span>{typed.v || ' '}</span>
            <input
              autoFocus
              aria-label={setting.label}
              type={setting.type ?? 'text'}
              value={typed.v}
              size={1}
              onFocus={(event) => {
                if (setting.type !== 'email') event.target.select();
              }}
              onChange={(event) => setTyped({ id: setting.id, v: event.target.value })}
              onBlur={() => write(setting, true)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                const go = event.key === 'Enter';
                write(setting, go);

                requestAnimationFrame(() =>
                  root.current?.querySelector<HTMLElement>(`[data-set="${CSS.escape(setting.id)}"]`)?.focus(),
                );
              }}
            />
            {tail}
          </span>{' '}
          {letter && at === stop && gap}
        </Fragment>
      );
    }

    const flip = setting.kind === 'flip';
    const on = last === setting.id;

    return (
      <span
        key={setting.id}
        role={flip ? 'switch' : 'button'}
        tabIndex={0}
        className="pkm-pref-value"
        data-set={setting.id}
        data-kind={setting.kind}
        data-open={on || undefined}
        data-busy={busy[setting.id] || undefined}
        data-bad={wrong?.id === setting.id || undefined}
        data-danger={(setting.kind === 'open' && setting.danger) || undefined}
        aria-label={flip ? setting.label : `${setting.label}: ${hear(setting)}`}
        aria-checked={flip ? (valueOf(setting) as boolean) : undefined}
        aria-busy={busy[setting.id] || undefined}
        aria-expanded={flip || setting.kind === 'text' ? undefined : on}
        aria-controls={on ? `${id}p` : undefined}
        onClick={(event) => press(setting, event.detail === 0)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            press(setting, true);
          }
        }}
      >
        {bits(setting, tail).map((bit, i, list) => {
          const at = count++;

          return (
            <Fragment key={bit.k}>
              <span
                className="pkm-pref-word"
                data-n={at}
                data-k={bit.k}
                data-of={setting.id}
                data-line={bit.line ? '' : undefined}
              >
                <span data-under data-more={i < list.length - 1 || undefined}>
                  {bit.t}
                </span>
                {bit.tail}
              </span>{' '}
              {letter && at === stop && gap}
            </Fragment>
          );
        })}
      </span>
    );
  };

  const line = (settingsSection: SettingsSection) => {
    const out: ReactNode[] = [];

    settingsSection.says.forEach((say, i) => {
      if (typeof say !== 'string') {
        const next = settingsSection.says[i + 1];
        const tail = typeof next === 'string' ? (/^\S+/.exec(next)?.[0] ?? '') : '';
        out.push(one(say, tail));
        return;
      }

      const rest = i && typeof settingsSection.says[i - 1] !== 'string' ? say.replace(/^\S+/, '') : say;

      cut(rest).forEach((value, j) => {
        const at = count++;

        out.push(
          <Fragment key={`${i}-${j}`}>
            <span className="pkm-pref-word" data-n={at} data-k={`t:${settingsSection.id}:${i}:${j}`}>
              {value}
            </span>{' '}
            {at === stop && gap}
          </Fragment>,
        );
      });
    });

    return out;
  };

  /* What opens under the line. */
  const set = find(last);

  const panel = (setting: Setting) => {
    if (wrong?.id === setting.id)
      return (
        <p data-k={`p:${setting.id}`} data-of={setting.id} className="pkm-pref-wrong">
          {wrong.text}
        </p>
      );

    if (setting.kind === 'open')
      return (
        <div data-k={`p:${setting.id}`} data-of={setting.id} className="pkm-pref-own">
          {typeof setting.panel === 'function' ? setting.panel(() => close(true)) : setting.panel}
        </div>
      );

    if (setting.kind === 'amount') {
      const value = valueOf(setting) as number;

      return (
        <div data-k={`p:${setting.id}`} data-of={setting.id} className="pkm-pref-pull">
          <StringSlider
            min={setting.min}
            max={setting.max}
            step={setting.step}
            value={value}
            label={setting.label}
            text={hear(setting)}
            hum={setting.hum?.(value)}
            onChange={(pulled, held) => {
              setting.onPull?.(pulled);

              if (!held) {
                save(setting, pulled);
                return;
              }

              start.current ??= value;
              setMine((previous) => ({ ...previous, [setting.id]: { v: pulled, base: setting.value } }));
            }}
            onDrop={(pulled) => {
              const from = start.current;
              start.current = null;
              if (from !== null && pulled !== from) save(setting, pulled, true, from);
            }}
          />
          <div aria-hidden="true">
            <span>{setting.min}</span>
            <span>{setting.max}</span>
          </div>
        </div>
      );
    }

    if (setting.kind !== 'pick' && setting.kind !== 'some') return null;
    const entry = valueOf(setting);
    const many = setting.kind === 'some';
    const has = (option: string) => (many ? (entry as string[]).includes(option) : entry === option);

    const pick = (option: string, keyed: boolean) => {
      if (many) {
        const list = entry as string[];

        save(
          setting,
          setting.options.filter((query) =>
            query === option ? !list.includes(query) : list.includes(query),
          ),
        );

        return;
      }

      save(setting, option);
      clearTimeout(later.current);
      if (!keyed) later.current = window.setTimeout(() => close(true), calm ? 0 : 620);
    };

    return (
      <div
        role={many ? 'group' : 'radiogroup'}
        aria-label={setting.label}
        className="pkm-pref-choices"
        onKeyDown={(event) => {
          if (many) return;
          const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!by) return;
          event.preventDefault();

          const next =
            setting.options[
              (setting.options.indexOf(entry as string) + by + setting.options.length) %
                setting.options.length
            ];

          pick(next, true);
          requestAnimationFrame(() => body?.querySelector<HTMLElement>('[aria-checked=true]')?.focus());
        }}
      >
        {setting.options.map((option, i) => {
          const on = has(option);

          return (
            <button
              key={option}
              type="button"
              role={many ? 'checkbox' : 'radio'}
              aria-checked={on}
              aria-label={option}
              tabIndex={many || on || (i === 0 && !setting.options.some(has)) ? 0 : -1}
              onClick={(event) => pick(option, event.detail === 0)}
            >
              <span aria-hidden="true">
                {on ? (
                  <span data-hole>{option}</span>
                ) : (
                  cut(option).map((value, j) => (
                    <Fragment key={j}>
                      <span
                        className="pkm-pref-word"
                        data-k={`v:${setting.id}:${i}:${j}`}
                        data-of={setting.id}
                      >
                        {value}
                      </span>{' '}
                    </Fragment>
                  ))
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  const start = useRef<number | null>(null);

  useEffect(() => {
    start.current = null;
  }, [open]);

  useIsoLayoutEffect(() => {
    const item = createWords(root.current!, layer.current!);
    engine.current = item;

    return () => {
      item.end();
      engine.current = null;
    };
  }, []);

  const recordRef = useRef({ x: 0, v: 0, raf: 0, d: [0, 0, 0, 0, 0] as number[], as: current });

  useIsoLayoutEffect(() => {
    const record = recordRef.current;
    const element = root.current!;

    const value =
      last === null ? null : element.querySelector<HTMLElement>(`[data-set="${CSS.escape(last)}"]`);

    /* After which word does the line end that the value stands in? */
    let at = -1;

    if (value && letter) {
      const target = element.querySelector<HTMLElement>('[data-gap]');
      if (target) target.style.display = 'none';
      const list = [...value.closest('p')!.querySelectorAll<HTMLElement>('[data-n]')];
      const mine_ = value.querySelectorAll<HTMLElement>('[data-n]');
      const foot = (node: HTMLElement) => node.offsetTop + node.offsetHeight;
      const y = foot(mine_[mine_.length - 1]);
      for (const node of list) if (Math.abs(foot(node) - y) < 8) at = +node.dataset.n!;
      if (target) target.style.display = '';
    }

    if (at !== stop) {
      setStop(at);
      if (at >= 0) return;
    }

    for (const target of element.querySelectorAll<HTMLElement>('[data-more]')) {
      const node = target.parentElement!;
      const next = node.nextElementSibling as HTMLElement | null;

      target.toggleAttribute(
        'data-join',
        !!next && Math.abs(next.offsetTop + next.offsetHeight - node.offsetTop - node.offsetHeight) < 8,
      );
    }

    if (record.as !== current) {
      record.as = current;
      record.x = record.v = 0;
    }

    /* The line opens: it runs out from under the word to both sides. */
    const otherElement = element.querySelector<HTMLElement>('[data-gap]');

    const box = body;

    if (value && otherElement && box) {
      const col = placeIn(otherElement.parentElement!.closest<HTMLElement>('[data-col]')!, element);
      const top = placeIn(otherElement, element).y;
      box.style.top = `${top}px`;
      box.style.left = `${col.x}px`;
      box.style.width = `${col.w}px`;

      const words_ = [...value.querySelectorAll<HTMLElement>('[data-under]')].map((target) =>
        placeIn(target, element),
      );

      const low = Math.max(...words_.map((place) => place.y + place.h));
      const row = words_.filter((place) => Math.abs(place.y + place.h - low) < 8);

      record.d = [
        Math.max(col.x, Math.min(...row.map((place) => place.x)) - 9),
        Math.min(col.x + col.w, Math.max(...row.map((place) => place.x + place.w)) + 9),
        low - 1,
        top + 15,
        col.x,
        col.x + col.w,
      ];
    }

    engine.current?.read(calm);
    const on = !!value && !!otherElement;

    const ink = () => {
      const [a, b, y0, y1, left, right] = record.d;
      const lift = record.x;
      const corner = Math.min(9, (y1 - y0) / 2);

      if (lift < 0.01) {
        tab.current!.setAttribute('d', '');
        return;
      }

      const f = (x: number, end: number) => x + (end - x) * Math.min(1, lift);
      const L = Math.min(f(a, left), a - 0.1);
      const R = Math.max(f(b, right), b + 0.1);

      tab.current!.setAttribute(
        'd',
        `${a - left < corner ? `M${a} ${y0}H${b - corner}` : `M${L.toFixed(1)} ${y1}H${Math.max(L, a - corner).toFixed(1)}Q${a} ${y1} ${a} ${y1 - corner}V${y0 + corner}Q${a} ${y0} ${a + corner} ${y0}`}${right - b < corner ? `H${b}` : `H${b - corner}Q${b} ${y0} ${b} ${y0 + corner}V${y1 - corner}Q${b} ${y1} ${Math.min(R, b + corner).toFixed(1)} ${y1}H${R.toFixed(1)}`}`,
      );
    };

    cancelAnimationFrame(record.raf);

    if (calm) {
      record.x = on ? 1 : 0;
      ink();
      return;
    }

    let t0 = 0;

    const frame = (ms: number) => {
      let dt = Math.min(0.04, t0 ? ((ms - t0) / 1000) * feel().pace : 0.012);
      t0 = ms;
      const to = on ? 1 : 0;

      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);

        record.v += ((to - record.x) * (on ? 260 : 1500) - record.v * (on ? 30 : 78)) * h;

        record.x += record.v * h;
      }

      if (Math.abs(to - record.x) < 0.002 && Math.abs(record.v) < 0.02) {
        record.x = to;
        record.v = 0;
        ink();
        return;
      }

      ink();
      record.raf = requestAnimationFrame(frame);
    };

    ink();
    record.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(record.raf);
  });

  useEffect(() => {
    let on = true;

    document.fonts?.ready.then(() => {
      if (on) {
        engine.current?.read(true);
        fresh((n) => n + 1);
      }
    });

    return () => {
      on = false;
      clearTimeout(later.current);
    };
  }, []);

  useEffect(() => {
    if (last === null) return;

    const off = (event: Event) => {
      const element = event.target as Element;
      if (!body?.contains(element) && !element.closest?.('[data-set]')) close();
    };

    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [last, body, close]);

  useEffect(() => {
    if (open === null || !body || !byKey.current) return;
    byKey.current = false;

    (
      body.querySelector<HTMLElement>('[aria-checked=true]') ??
      body.querySelector<HTMLElement>('[tabindex="0"], input, button, textarea, select, a[href]')
    )?.focus();
  }, [open, body]);

  useEffect(() => {
    if (!told || told === labels.saving) return;

    const timer = setTimeout(() => {
      setTold('');
      setUndo(null);
    }, 9000);

    return () => clearTimeout(timer);
  }, [told, undo]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = undo ? find(undo.id) : undefined;

  return (
    <motion.div
      className={cx('pkm-base pkm-pref', className)}
      initial={false}
      animate={{ height: high || 'auto' }}
      transition={calm || !high ? { duration: 0 } : glide}
      style={{ '--_f': `${size}px` } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && last !== null) {
          event.stopPropagation();
          close(true);
        }
      }}
    >
      <div ref={inner}>
        <header className="pkm-pref-head">
          <div className="pkm-pref-say" data-told={!!told || undefined}>
            <Heading>{title}</Heading>
            {text ? <p>{text}</p> : <p aria-hidden="true"> </p>}
            <span className="pkm-pref-told" inert={!told}>
              <Fit text={told || labels.saved} />
              {again && told !== labels.saving && (
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  data-quiet
                  onClick={() => {
                    const item = undo!;
                    setOpen(null);
                    if (again.kind === 'amount') again.onPull?.(item.v as number);
                    save(again as Live, item.v, false);
                  }}
                >
                  {labels.undo}
                </button>
              )}
            </span>
          </div>
          <button
            type="button"
            className="pkm-pill pkm-pref-as"
            data-small
            aria-label={letter ? labels.list : labels.letter}
            onClick={() => {
              close();
              setTyped(null);
              setAs(letter ? 'list' : 'letter');
            }}
          >
            <Ink shape={letter ? 'page' : 'pencil'} size={16} weight={1.5} still />
            <Fit text={letter ? labels.list : labels.letter} />
          </button>
        </header>
        <div ref={root} className="pkm-pref-page" data-as={current} data-side={w >= 720 || undefined}>
          {sections.map((settingsSection) => (
            <section key={settingsSection.id} aria-labelledby={`${id}${settingsSection.id}`}>
              <H2 as={Heading} id={`${id}${settingsSection.id}`}>
                <span data-k={`h:${settingsSection.id}`}>{settingsSection.label}</span>
              </H2>
              {letter ? (
                <p data-col>{line(settingsSection)}</p>
              ) : (
                <div data-col>
                  {settingsSection.says
                    .filter((say): say is Setting => typeof say !== 'string')
                    .map((say) => (
                      <Fragment key={say.id}>
                        <div className="pkm-pref-row">
                          <span data-k={`l:${say.id}`}>{say.label}</span>
                          {one(say)}
                        </div>
                        {last === say.id && gap}
                      </Fragment>
                    ))}
                </div>
              )}
            </section>
          ))}
          <svg className="pkm-pref-tab" aria-hidden="true">
            <path ref={tab} data-bad={!!wrong || undefined} />
          </svg>
          {set && (
            <div
              key={set.id}
              id={`${id}p`}
              ref={setBody}
              className="pkm-pref-panel"
              role={wrong ? 'alert' : undefined}
            >
              {panel(set)}
            </div>
          )}
          <div ref={layer} className="pkm-pref-gone" aria-hidden="true" />
        </div>
      </div>
      <span className="pkm-sr" role="status">
        {told}
      </span>
    </motion.div>
  );
}

const H2 = ({ as: value, ...rest }: { as: 'h1' | 'h2' | 'h3'; id: string; children: ReactNode }) => {
  const Tag = ({ h1: 'h2', h2: 'h3', h3: 'h4' } as const)[value];
  return <Tag {...rest} />;
};
