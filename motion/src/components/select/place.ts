import type { ReactNode } from 'react';
import { match } from '../../foundation/match';

export type Option = {
  value: string;
  label: string;
  /** A second, quieter line. */
  hint?: string;
  icon?: ReactNode;
  /** The heading it stands under. */
  group?: string;
  disabled?: boolean;
  /** Other words people may type for it. They are not shown. */
  words?: string;
};

export type Row = {
  key: string;
  y: number;
  h: number;
  option?: Option;
  head?: string;
  /** Letters that were typed. */
  at?: number[];
};

export const ROW = 44;
export const PAD = 6;
const HEAD = 34;

/** Every row, and where it is on the strip. With a `query`, only what fits it, best first. */
export function strip(options: Option[], query: string, lead?: string): { rows: Row[]; tall: number } {
  const rows: Row[] = [];
  let y = PAD;

  const add = (item: Omit<Row, 'y'>) => {
    rows.push({ ...item, y });
    y += item.h;
  };

  if (lead !== undefined) add({ key: ' lead', h: ROW, head: lead });
  if (query.trim())
    options
      .map((option) => ({ o: option, m: match(query, option.label, option.words) }))
      .filter((option) => option.m)
      .sort((a, b) => b.m!.score - a.m!.score)
      .forEach(({ o: option, m: otherMatch }) =>
        add({ key: option.value, h: option.hint ? 62 : ROW, option: option, at: otherMatch!.at }),
      );
  else {
    let group: string | undefined;

    for (const option of options) {
      if (option.group !== group) {
        group = option.group;
        if (group) add({ key: ' ' + group, h: HEAD, head: group });
      }

      add({ key: option.value, h: option.hint ? 62 : ROW, option: option });
    }
  }

  return { rows, tall: rows.length ? y + PAD : 0 };
}

const clamp = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));

/**
 * The window over the strip: how tall, how far down the strip, and where on the screen, so that the row at
 * `at` stays exactly at `y`. Only if there is no room does it move.
 */
export function frame(tall: number, at: number, y: number, screen: number, most: number) {
  let h = Math.min(tall, most, screen - 16);
  let s = clamp(at - (h - ROW) / 2, 0, tall - h);
  const t = y - (at - s);
  const least = Math.min(h, 200);

  if (t < 8) {
    s = at - (y - 8);
    h = clamp(tall - s, least, h);
  } else if (t + h > screen - 8) {
    s = at - (y - (screen - 8 - h));
    if (s < 0) h = clamp(h + s, least, h);
  }

  s = clamp(s, 0, tall - h);
  return { h, s, t: clamp(y - (at - s), 8, Math.max(8, screen - 8 - h)) };
}

/**
 * Typed letters go to the next name that starts with them. The same letter again goes on to the one after.
 */
export function jump(options: Option[], typed: string, from: number): number {
  const text = typed.toLocaleLowerCase();
  const one = [...text].every((letter) => letter === text[0]);
  const word = one ? text[0] : text;
  const count = options.length;

  for (let i = 0; i < count; i++) {
    const index = (from + (one ? 1 : 0) + i + count) % count;
    const option = options[index];
    if (!option.disabled && option.label.toLocaleLowerCase().startsWith(word)) return index;
  }

  return -1;
}
