import type { Token } from '../../foundation/highlight';
export type Piece = Token & { id: string };
let count = 0;

/**
 * Gives the words of the new code the names of the same words in the old one, in the same order, so that
 * they can walk to their place.
 */
export function keep(old: Piece[][] | undefined, now: Token[][]): Piece[][] {
  const fine = now.map((tokens) =>
    tokens.flatMap((token): Token[] =>
      token.k
        ? [token]
        : token.s
            .split(/(\s+|[()[\]{}<>;,.=:])/)
            .filter(Boolean)
            .map((text) => ({ s: text })),
    ),
  );

  const list = fine.flat().filter((token) => token.s.trim());
  const pieces = (old ?? []).flat().filter((piece) => piece.s.trim());
  const names = new Map<Token, string>();

  if (pieces.length && pieces.length * list.length < 360000) {
    const amount = pieces.length;
    const m = list.length;
    const values = Array.from({ length: amount + 1 }, () => new Uint16Array(m + 1));

    for (let i = amount - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        values[i][j] =
          pieces[i].s === list[j].s ? values[i + 1][j + 1] + 1 : Math.max(values[i + 1][j], values[i][j + 1]);

    for (let i = 0, j = 0; i < amount && j < m;)
      if (pieces[i].s === list[j].s) {
        names.set(list[j], pieces[i].id);
        i++;
        j++;
      } else if (values[i + 1][j] >= values[i][j + 1]) i++;
      else j++;
  }

  return fine.map((tokens) => tokens.map((token) => ({ ...token, id: names.get(token) ?? `t${count++}` })));
}
