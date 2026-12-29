import type { ReactNode } from 'react';
import { LETTER, plain, slip } from '../../foundation/match';

export type Found = {
  id: string;
  title: string;
  /** What it says inside. It is searched too, and the line with the word is shown. */
  text?: string;
  /** What kind of thing it is: "Guide", "Person". More than one kind can be told apart above the results. */
  kind?: string;
  href?: string;
  /** Other words people may type for it. They are not shown. */
  words?: string;
  icon?: ReactNode;
};

/**
 * Some letters. `on`: the ones you typed. `main`: where the glass lies, with the rest of the word around
 * them.
 */
export type Piece = { s: string; on?: boolean; main?: { before: string; after: string } };

export type Hit = { item: Found; title: Piece[]; text: Piece[]; score: number };
type Run = [from: number, to: number];
type At = { score: number; run: Run };

const kept = new WeakMap<Found, { title: string; text: string; rest: string; show: string }>(); // so that a long list isn't read again for every letter

const know = (found: Found) => {
  let item = kept.get(found);

  if (!item) {
    const show = (found.text ?? '').replace(/\s+/g, ' ').trim();

    kept.set(
      found,
      (item = {
        title: plain(found.title),
        text: plain(show),
        rest: plain((found.words ?? '') + ' ' + (found.kind ?? '')),
        show,
      }),
    );
  }

  return item;
};

const begins = (text: string, i: number) => !i || !LETTER.test(text[i - 1]);

/** Where a word is: at the start of a word, inside one, or with one slip of the finger. */
function place(word: string, text: string): At | null {
  let inside = -1;
  let start = -1;

  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (begins(text, i)) {
      const end = i + word.length;
      if (end === text.length || !LETTER.test(text[end])) return { score: i ? 108 : 120, run: [i, end] };
      if (start < 0) start = i;
    } else if (inside < 0) inside = i;
  }

  if (start >= 0) return { score: start ? 90 : 104, run: [start, start + word.length] };
  if (inside >= 0 && word.length > 2) return { score: 45, run: [inside, inside + word.length] };
  if (word.length > 3)
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== word[0] || !begins(text, i)) continue;
      let end = i;
      while (end < text.length && LETTER.test(text[end])) end++;

      for (const n of [word.length, word.length - 1, word.length + 1])
        if (end - i >= n && slip(word, text.slice(i, i + n)))
          return { score: 25, run: [i, end - i - n < 3 ? end : i + n] };
    }

  return null;
}

/** Runs with only a space between them are one. */
function join(runs: Run[], text: string): Run[] {
  const out: Run[] = [];

  for (const run of [...runs].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);

    if (last && (run[0] <= last[1] || (run[0] - last[1] === 1 && !LETTER.test(text[last[1]]))))
      last[1] = Math.max(last[1], run[1]);
    else out.push([...run]);
  }

  return out;
}

const longest = (runs: Run[]) =>
  runs.reduce<Run | null>(
    (result, run) => (result && result[1] - result[0] >= run[1] - run[0] ? result : run),
    null,
  );

function cut(label: string, runs: Run[], main: Run | null, from = 0): Piece[] {
  const texts = [...label];
  const out: Piece[] = from ? [{ s: '…' }] : [];
  let at = from;

  runs.forEach((run, i) => {
    if (run[1] <= at) return;
    const a = Math.max(at, run[0]);
    let b = a;
    let e = run[1];

    if (run === main) {
      const next = runs[i + 1]?.[0] ?? texts.length;
      while (b > at && a - b < 12 && LETTER.test(texts[b - 1])) b--;
      while (e < next && e - run[1] < 12 && LETTER.test(texts[e])) e++;
    }

    if (b > at) out.push({ s: texts.slice(at, b).join('') });

    out.push({
      s: texts.slice(a, run[1]).join(''),
      on: true,
      main:
        run === main
          ? { before: texts.slice(b, a).join(''), after: texts.slice(run[1], e).join('') }
          : undefined,
    });

    at = e;
  });

  if (at < texts.length) out.push({ s: texts.slice(at, at + 200).join('') });
  return out;
}

/** Finds the words in one thing. `all`: only if every word is there. */
export function mark(item: Found, query: string, all = true): Hit | null {
  const entry = know(item);
  const title: Run[] = [];
  const text: Run[] = [];
  let score = 0;

  for (const word of plain(query).split(/\s+/).filter(Boolean)) {
    const record = place(word, entry.title);
    const candidate = place(word, entry.text);
    const c = place(word, entry.rest);
    if (!record && !candidate && !c && all) return null;
    if (record) title.push(record.run);
    if (candidate) text.push(candidate.run);
    score += Math.max(record ? record.score * 3 : 0, c ? c.score * 1.5 : 0, candidate ? candidate.score : 0);
  }

  const runs = join(title, entry.title);
  const list = join(text, entry.text);
  const main = longest(runs) ?? longest(list);

  /* Start the line a few words before the one that was found, so it can be seen. */
  const first = longest(list);

  let from = 0;

  if (first && first[0] > 26) {
    from = first[0] - 16;
    while (from < first[0] && !(LETTER.test(entry.text[from]) && begins(entry.text, from))) from++;
  }

  return {
    item,
    title: cut(item.title, runs, main),
    text: cut(entry.show, list, main, from),
    score: score - Math.min(20, entry.title.length / 4),
  };
}

export function look(items: Found[], query: string): Hit[] {
  const out: Hit[] = [];

  for (const item of items) {
    const hit = mark(item, query);
    if (hit) out.push(hit);
  }

  return out.sort((a, b) => b.score - a.score);
}
