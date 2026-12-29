// Draws an island into the page. client.ts wakes it up there.
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { ISLANDS } from '../islands';

const ready = new Map<string, ComponentType<object>>();
export const loadIslands = () =>
  Promise.all(
    Object.entries(ISLANDS).map(async ([k, f]) => {
      ready.set(k.slice(2, -4), (await f()).default);
    }),
  );
/** What the page that is being drawn needs, and the style the icons bring. Reset for every page. */
export const used = { all: new Set<string>(), now: new Set<string>(), n: 0, style: '' };
export const fresh = () => {
  used.all.clear();
  used.now.clear();
  used.n = 0;
};
/** Icons bring their style with them. It goes to the head of the page, once. */
export const lift = (html: string) =>
  html.replace(/<style[^>]*data-href="piktly"[^>]*>[\s\S]*?<\/style>/g, (s) => {
    used.style ||= s.replace(/<\/?style[^>]*>/g, '');
    return '';
  });

/** `now` for what is seen first. Everything else wakes up when it comes near. */
export function Island({
  name,
  props = {},
  now,
  className,
  as = 'div',
}: {
  name: string;
  props?: object;
  now?: boolean;
  className?: string;
  as?: 'div' | 'header';
}) {
  const C = ready.get(name);
  if (!C) throw new Error(`There is no island called ${name}`);
  used.all.add(name);
  if (now) used.now.add(name);
  const id = `i${++used.n}-`;
  return createElement(as, {
    className,
    'data-island': name,
    'data-id': id,
    'data-when': now ? 'now' : undefined,
    'data-props': Object.keys(props).length ? JSON.stringify(props) : undefined,
    dangerouslySetInnerHTML: { __html: lift(renderToString(<C {...props} />, { identifierPrefix: id })) },
  });
}
