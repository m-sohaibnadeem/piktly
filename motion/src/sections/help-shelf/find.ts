import { plain, slip } from '../../foundation/match';
import type { Marking } from '../../components/marked-text/marked-text';

export type HelpPage = {
  id: string;
  title: string;
  href: string;
  /** A sentence or two, or a list of steps. */
  text: (string | string[])[];
  /** Other words that people use for it. They are found, and never shown. */
  also?: string;
};
export type HelpBook = {
  id: string;
  title: string;
  color: string;
  /** From 0.7 to 1. */
  tall?: number;
  pages: HelpPage[];
};
export type FoundPage = {
  page: HelpPage;
  book: HelpBook;
  /** The sentence that says the most about it, and what is marked in it and in the title. */
  line: string;
  lineAt: Marking[];
  titleAt: Marking[];
};

/** Words that every question has. They are left out. */
export const SMALL =
  'a an and am any are at be by can cannot cant could do does for from get has have how i if in is it its me much my need of on or our please so than that the their them there this to us want we what when where which who why will with would you your';

const WORD = /[\p{L}\p{N}]+/gu;

export const wordsOf = (query: string, small = SMALL) => {
  const all = plain(query).match(WORD) ?? [];
  const less = new Set(small.split(' '));
  const some = all.filter((word) => !less.has(word));
  return [...new Set(some.length ? some : all)];
};

/** The start of a word, the same word with another ending, or one slip of the finger. Short words need all their letters. */
const same = (word: string, token: string) => {
  if (token.startsWith(word)) return true;
  if (word.length < 4 || word[0] !== token[0]) return false;
  const longer = word.length - token.length;
  if (token.length > 3 && longer > 0 && longer < 3 && word.startsWith(token)) return true;
  return (longer ? Math.abs(longer) === 1 : word.length > 4) && slip(word, token);
};

/** Where the words are in a text, and how many of them. */
export function marksOf(words: string[], text: string) {
  const at: Marking[] = [];
  const found = new Set<string>();

  for (const token of plain(text).matchAll(WORD)) {
    const hit = words.filter((word) => same(word, token[0]));
    if (!hit.length) continue;
    hit.forEach((word) => found.add(word));
    at.push([token.index, token.index + token[0].length]);
  }

  return { at, found };
}

/** The pages that say something about it, the best one first. Most of the words have to be there. */
export function findPages(books: HelpBook[], query: string, small?: string): FoundPage[] {
  const words = wordsOf(query, small);
  if (!words.length) return [];
  const need = Math.ceil(words.length * 0.6);

  return books
    .flatMap((book) =>
      book.pages.map((page) => {
        const title = marksOf(words, page.title);
        const lines = page.text.flat().map((line) => ({ line, ...marksOf(words, line) }));
        const best = lines.reduce((a, b) => (b.found.size > a.found.size ? b : a));
        const other = marksOf(words, `${page.also ?? ''} ${book.title}`).found;
        const hits = new Set([...title.found, ...other, ...lines.flatMap((one) => [...one.found])]);

        return {
          page,
          book,
          line: best.line,
          lineAt: best.at,
          titleAt: title.at,
          hits: hits.size,
          score: hits.size * 10 + title.found.size * 6 + other.size * 3 + best.found.size,
        };
      }),
    )
    .filter((one) => one.hits >= need)
    .sort((a, b) => b.score - a.score);
}
