/** Finds what an edit changes, word by word, also while the edit is still coming in. */
export type Token = {
  /** The word, or a line break. */
  w: string;
  /** The spaces after it. */
  s: string;
};

export type Hunk = {
  id: string;
  same: boolean;
  /** Where it starts in the old text. */
  at: number;
  old: Token[];
  now: Token[];
};

export type Compared = {
  hunks: Hunk[];
  /** How many words of the old text have been dealt with. */
  read: number;
};

export function tokens(text: string): Token[] {
  const list: Token[] = [];

  for (const [bit] of text.matchAll(/\n|\S+|[^\S\n]+/g)) {
    if (bit === '\n' || /\S/.test(bit)) list.push({ w: bit, s: '' });
    else if (list.length) list[list.length - 1].s += bit;
    else list.push({ w: '', s: bit });
  }

  return list;
}

const letters = (list: Token[]) => list.reduce((sum, token) => sum + token.w.length, 0);

export function compare(old: Token[], now: Token[], done: boolean): Compared {
  let head = 0;
  while (head < old.length && head < now.length && old[head].w === now[head].w) head++;
  let tail = 0;

  if (done)
    while (
      tail < old.length - head &&
      tail < now.length - head &&
      old[old.length - 1 - tail].w === now[now.length - 1 - tail].w
    )
      tail++;

  const n = old.length - head - tail;
  const m = now.length - head - tail;

  if (!done && n * m > 1.5e6)
    return { hunks: old.length ? [{ id: '0', same: true, at: 0, old, now: old }] : [], read: 0 }; // too long to look at on every word: wait for the end
  /* The longest list of words they share, where a long word counts for more. */
  /* Two long texts with nothing in common would need more memory than a phone has. Then it is one change. */
  if (n * m > 4e6)
    return {
      hunks: [
        ...(head ? [{ id: 's0', same: true, at: 0, old: old.slice(0, head), now: now.slice(0, head) }] : []),
        {
          id: 'c' + head,
          same: false,
          at: head,
          old: old.slice(head, old.length - tail),
          now: now.slice(head, now.length - tail),
        },
        ...(tail
          ? [
              {
                id: 's' + (old.length - tail),
                same: true,
                at: old.length - tail,
                old: old.slice(old.length - tail),
                now: now.slice(now.length - tail),
              },
            ]
          : []),
      ],
      read: old.length,
    };

  const row = m + 1;
  const best = new Float32Array((n + 1) * row);

  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const text = old[head + i - 1].w;
      const up = best[(i - 1) * row + j];
      const left = best[i * row + j - 1];
      let v = up > left ? up : left;

      if (text === now[head + j - 1].w)
        v = Math.max(v, best[(i - 1) * row + j - 1] + 1 + Math.min(text.length, 7) * 0.2);

      best[i * row + j] = v;
    }

  let i = n;
  let j = m;
  if (!done) for (let k = n - 1; k >= 0; k--) if (best[k * row + m] >= best[i * row + m]) i = k;
  const shared: [number, number][] = [];
  const end = i;

  while (i > 0 && j > 0) {
    if (
      old[head + i - 1].w === now[head + j - 1].w &&
      Math.abs(
        best[i * row + j] - best[(i - 1) * row + j - 1] - 1 - Math.min(old[head + i - 1].w.length, 7) * 0.2,
      ) < 1e-3
    ) {
      shared.push([--i, --j]);
    } else if (best[(i - 1) * row + j] >= best[i * row + j - 1]) i--;
    else j--;
  }

  shared.reverse();

  const runs: { same: boolean; a: number; b: number; c: number; d: number }[] = [];

  const add = (same: boolean, a: number, b: number, c: number, d: number) => {
    if (a === b && c === d) return;
    const last = runs.at(-1);

    if (last && last.same === same) {
      last.b = b;
      last.d = d;
    } else runs.push({ same, a, b, c, d });
  };

  add(true, 0, head, 0, head);
  let x = head;
  let y = head;

  for (const [p, q] of shared) {
    add(false, x, head + p, y, head + q);
    add(true, head + p, head + p + 1, head + q, head + q + 1);
    x = head + p + 1;
    y = head + q + 1;
  }

  add(false, x, done ? old.length - tail : head + end, y, now.length - tail);
  if (tail) add(true, old.length - tail, old.length, now.length - tail, now.length);

  /* While it is still coming in, only what is followed by two words that did not change is certain. */
  if (!done) {
    let keep = runs.length;
    while (keep && !(runs[keep - 1].same && (runs[keep - 1].b - runs[keep - 1].a > 1 || keep === 1))) keep--;
    runs.length = keep;
  }

  const read = runs.at(-1)?.b ?? 0;

  /* One tiny word left standing between two changes reads worse than one change. */
  for (let index = 1; index < runs.length - 1; index++) {
    const run = runs[index];
    const previousRun = runs[index - 1];
    const nextRun = runs[index + 1];

    if (
      !run.same ||
      previousRun.same ||
      nextRun.same ||
      old.slice(run.a, run.b).some((token) => token.w === '\n')
    )
      continue;

    const big = (item: typeof run) => Math.max(item.b - item.a, item.d - item.c);

    if (
      letters(old.slice(run.a, run.b)) <= 3 ||
      (run.b - run.a <= 2 && big(previousRun) > 2 && big(nextRun) > 2)
    ) {
      previousRun.b = nextRun.b;
      previousRun.d = nextRun.d;
      runs.splice(index, 2);
      index--;
    }
  }

  const hunks = runs.map((run) => ({
    id: (run.same ? 's' : 'c') + run.a,
    same: run.same,
    at: run.a,
    old: old.slice(run.a, run.b),
    now: now.slice(run.c, run.d),
  }));

  if (read < old.length)
    hunks.push({ id: 's' + read, same: true, at: read, old: old.slice(read), now: old.slice(read) });

  return { hunks, read };
}

/** The text with only some of the changes in it. With none of them it is the old text, to the letter. */
export function compose(hunks: Hunk[], takes: (h: Hunk) => boolean): string {
  const all: Token[] = [];

  hunks.forEach((hunk, index) => {
    if (!hunk.same) {
      all.push(...(takes(hunk) ? hunk.now : hunk.old));
      return;
    }

    const next = hunks[index + 1];
    all.push(...hunk.old.slice(0, -1));
    const last = hunk.old.at(-1)!;
    all.push(next && takes(next) ? { w: last.w, s: hunk.now.at(-1)!.s } : last);
  });

  const end = hunks.at(-1)?.old.at(-1);

  return all
    .map((token, index) =>
      index < all.length - 1
        ? token.w + (token.s || token.w === '\n' || all[index + 1].w === '\n' || !token.w ? token.s : ' ')
        : token.w + (end?.s ?? token.s),
    )
    .join('');
}
