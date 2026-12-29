import './theme.css';
import { useCallback, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useIsoLayoutEffect } from './clock';
import './base.css';

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');
export const clamp = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));

/** Puts words in a sentence: say('{item} is now {at}', { item: 'Milk', at: 2 }). */
export const say = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, value) => String(values[value] ?? all));

export const isPromise = (reason: unknown): reason is Promise<unknown> =>
  typeof (reason as PromiseLike<unknown> | null)?.then === 'function';

export const messageOf = (reason: unknown, other: string) =>
  reason instanceof Error && reason.message ? reason.message : other;

/** A value that you keep, or that keeps itself. */
export function useValue<T>(given: T | undefined, first: T, onChange?: (v: T) => void) {
  const [own, setOwn] = useState(first);
  const value = given === undefined ? own : given;
  const call = useRef(onChange);

  useIsoLayoutEffect(() => {
    call.current = onChange;
  });

  const set = useCallback((next: T) => {
    setOwn(next);
    call.current?.(next);
  }, []);

  return [value, set] as const;
}

/** How large something is, and in which direction it is read. Zero until it is on the page. */
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, set] = useState({ w: 0, h: 0, rtl: false });

  useIsoLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const read = () =>
      set((previous) => {
        const otherSize = {
          w: element.offsetWidth,
          h: element.offsetHeight,
          rtl: getComputedStyle(element).direction === 'rtl',
        };

        return otherSize.w === previous.w && otherSize.h === previous.h && otherSize.rtl === previous.rtl
          ? previous
          : otherSize;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [ref]);

  return size;
}

const never = () => () => {};

/**
 * Whether the page came with it from the server, so that people have seen it already. Tells you once, on the
 * first render.
 */
export function useServed() {
  const now = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );

  const [first] = useState(now);
  return first;
}

/** False on the server and in what came from it, and true from then on. */
export const useAlive = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Tells you when a value is another one than before, so that you can set your own state to match. */
export function useChange<T>(value: T, onChange: (before: T) => void) {
  const [before, set] = useState(value);

  if (!Object.is(before, value)) {
    set(value);
    onChange(before);
  }
}

/**
 * False until it is in view, for things that draw themselves then. What came from the server and is seen
 * already stays as it is, and with less movement it is always true.
 */
export function useSeen(ref: RefObject<HTMLElement | null>, part = 0.3) {
  const [on, set] = useState(useServed());

  useIsoLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(true);
      return;
    }

    const viewObserver = new IntersectionObserver(
      (list) => {
        const entry = list[list.length - 1];

        const yes =
          entry.isIntersecting &&
          (entry.intersectionRatio >= part || entry.intersectionRect.height > innerHeight * 0.4);

        set(yes);
        if (yes) viewObserver.disconnect();
      },
      { threshold: [0, part, 0.6] },
    );

    viewObserver.observe(element);
    return () => viewObserver.disconnect();
  }, [ref, part]);

  return on;
}

const LESS = '(prefers-reduced-motion: reduce)';

const listen = (told: () => void) => {
  const query = matchMedia(LESS);
  query.addEventListener('change', told);
  return () => query.removeEventListener('change', told);
};

/** Whether somebody asked for less movement. The server does not know, so there it is no. */
export const useCalm = () =>
  useSyncExternalStore(
    listen,
    () => matchMedia(LESS).matches,
    () => false,
  );

/** The same record without one of its entries. */
export const without = <T extends object>(record: T, ...keys: string[]) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key))) as T;
