// What was changed on this page. The sample, the panel and the code are three islands: here they hear from each other.
import { useSyncExternalStore } from 'react';

export type Values = Record<string, string | number | boolean>;
const NONE: Values = {};
let now = NONE;
const all = new Set<() => void>();
const listen = (f: () => void) => {
  all.add(f);
  return () => {
    all.delete(f);
  };
};
export const setKnobs = (v: Values) => {
  now = v;
  all.forEach((f) => f());
};
/** Everything the reader has changed. Nothing, until they do. */
export const useKnobs = (): Values =>
  useSyncExternalStore(
    listen,
    () => now,
    () => NONE,
  );
