// Icon data for the site. Strokes load with the page; the outlined styles load when needed.
import * as React from 'react';
import { Icon, type IconProps } from '@piktly/react';
import type { IconData } from '@piktly/core/runtime';
import gift from '@piktly/core/icons/gift';
import mail from '@piktly/core/icons/mail';
import base from 'virtual:icons/base';

export type Variant =
  'thin' | 'light' | 'line' | 'bold' | 'sharp' | 'twotone' | 'duotone' | 'solid' | 'sharp-solid' | 'bulk';
type Layer = 's' | 'q' | 'b' | 'h';

/** The part of an icon each style needs on top of its strokes. */
const LAYER: Partial<Record<Variant, Layer>> = { solid: 's', 'sharp-solid': 'q', bulk: 'b', sharp: 'h' };
const LOAD: Record<Layer, () => Promise<{ default: () => unknown[] }>> = {
  s: () => import('virtual:icons/s'),
  q: () => import('virtual:icons/q'),
  b: () => import('virtual:icons/b'),
  h: () => import('virtual:icons/h'),
};

const { n: NAMES, a, l } = base();
export const ICONS = Object.fromEntries(NAMES.map((n, i) => [n, { n, a: a[i], l: l[i] }])) as Record<
  string,
  IconData
>;
// The style pickers draw these two in all ten styles, so they arrive complete.
ICONS.gift = gift;
ICONS.mail = mail;

const done = new Set<Layer>();
const pending = new Map<Layer, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

export const isReady = (v: Variant) => !LAYER[v] || done.has(LAYER[v]);
const drawable = (name: string, v: Variant) =>
  !!ICONS[name] && (!LAYER[v] || ICONS[name][LAYER[v]] !== undefined);

/** Load what a style needs. Resolves at once when it is already here. */
export function ensure(v: Variant): Promise<void> {
  const k = LAYER[v];
  if (!k || done.has(k)) return Promise.resolve();
  let p = pending.get(k);
  if (!p) {
    p = LOAD[k]()
      .then((m) => {
        m.default().forEach((d, i) => {
          (ICONS[NAMES[i]] as unknown as Record<string, unknown>)[k] = d;
        });
        done.add(k);
        version++;
        listeners.forEach((f) => f());
      })
      .finally(() => pending.delete(k));
    pending.set(k, p);
  }
  return p;
}
/** Every style, one after the other. */
export async function ensureAll() {
  for (const v of Object.keys(LAYER) as Variant[]) await ensure(v);
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
/** Re-render when another style finishes loading. */
export const useLayers = () =>
  React.useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );

/** An icon by name. Holds its space while its style loads. */
export const Ico = React.memo(function Ico({ name, ...props }: IconProps & { name: string }) {
  useLayers();
  const v = (props.variant ?? 'line') as Variant;
  // Until the active style is here, the icon simply does not react.
  const on = props.activeVariant && drawable(name, props.activeVariant) ? props.activeVariant : undefined;
  if (!drawable(name, v))
    return (
      <svg
        width={props.size ?? '1em'}
        height={props.size ?? '1em'}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={props.className as string}
      />
    );
  return <Icon icon={ICONS[name]} {...props} activeVariant={on} />;
});
