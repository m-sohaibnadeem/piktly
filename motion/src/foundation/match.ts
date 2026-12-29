/**
 * Finds what someone means by a few letters: whole words first, then the start of words, first letters
 * ("nf" for "New file"), letters in order, and one slip of the finger.
 */
export type Match = {
  score: number;
  /** Places in the label, for the letters that matched. */
  at: number[];
};

export const plain = (text: string) =>
  [...text].map((letter) => letter.normalize('NFD')[0].toLowerCase()).join(''); // one sign stays one sign

const span = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
export const LETTER = /[\p{L}\p{N}]/u;

const starts = (text: string) => {
  const out: number[] = [];

  for (let i = 0; i < text.length; i++)
    if (LETTER.test(text[i]) && (!i || !LETTER.test(text[i - 1]))) out.push(i);

  return out;
};

/** One letter wrong, missing, too many, or two changed places. */
export function slip(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const value = a.slice(i);
  const entry = b.slice(i);

  return (
    value.slice(1) === entry.slice(1) ||
    value.slice(1) === entry ||
    value === entry.slice(1) ||
    (value.length > 1 && value[0] === entry[1] && value[1] === entry[0] && value.slice(2) === entry.slice(2))
  );
}

function one(word: string, text: string): Match | null {
  const begin = starts(text);

  if (text.startsWith(word))
    return { score: text.length === word.length ? 120 : 100, at: span(0, word.length) };

  const w = begin.find((i) => text.startsWith(word, i));
  if (w !== undefined) return { score: 80, at: span(w, word.length) };
  if (word.length > 1) {
    for (let begins = 0; begins < begin.length; begins++) {
      const part = begin.slice(begins, begins + word.length);

      if (part.length === word.length && part.every((i, j) => text[i] === word[j]))
        return { score: 70, at: part };
    }
  }

  const index = text.indexOf(word);
  if (index >= 0 && word.length > 1) return { score: 50, at: span(index, word.length) };
  if (word.length > 3)
    for (const i of begin) {
      let end = i;
      while (end < text.length && LETTER.test(text[end])) end++;

      for (const size of [word.length, word.length - 1, word.length + 1]) {
        const cut = text.slice(i, Math.min(end, i + size));

        if (cut.length >= word.length - 1 && cut[0] === word[0] && slip(word, cut))
          return { score: 30, at: span(i, cut.length) };
      }
    }

  if (word.length > 2)
    for (const i of begin) {
      if (text[i] !== word[0]) continue;
      const at = [i];

      for (let j = i + 1; j < text.length && at.length < word.length; j++)
        if (text[j] === word[at.length]) at.push(j);

      if (at.length === word.length && at.at(-1)! - i < word.length * 3) return { score: 20, at };
    }

  return null;
}

/** `more`: other words for the same thing. They count, but less. */
export function match(query: string, label: string, more = ''): Match | null {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const text = plain(label);
  const other = plain(more);
  if (!words.length) return { score: 0, at: [] };
  let score = 0;
  const at = new Set<number>();
  const whole = plain(query).trim();
  if (words.length > 1 && text.startsWith(whole)) score += 60;

  for (const word of words) {
    const otherMatch = one(word, text);
    const nextMatch = other ? one(word, other) : null;
    if (!otherMatch && !(nextMatch && nextMatch.score >= 30)) return null;
    if (otherMatch && otherMatch.score >= (nextMatch ? nextMatch.score / 2 : 0)) {
      score += otherMatch.score;
      otherMatch.at.forEach((i) => at.add(i));
    } else score += nextMatch!.score / 2;
  }

  return { score: score / words.length - Math.min(9, label.length / 8), at: [...at].sort((x, y) => x - y) };
}
