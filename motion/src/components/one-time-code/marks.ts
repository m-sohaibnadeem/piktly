import { DIGITS } from '../../foundation/numeral';

/** Capital letters, each in one stroke on the same 14 × 24 grid as the digits. */
const LETTERS: Record<string, string> = {
  A: 'M1.6 21L7 3L12.4 21L10.45 14.5H3.55',
  B: 'M2.6 3V21H7.4C10.2 21 12.1 19.2 12.1 16.4S10.2 11.6 7.4 11.6H2.6H6.8C9.3 11.6 11 10 11 7.3S9.3 3 6.8 3H2.6',
  C: 'M12.4 6.6C11.4 4.3 9.6 3 7.4 3C4 3 1.8 6.7 1.8 12S4 21 7.4 21C9.6 21 11.4 19.7 12.4 17.4',
  D: 'M2.4 3V21H6C10 21 12.4 17.6 12.4 12S10 3 6 3H2.4',
  E: 'M11.6 3H2.8V12H10.4H2.8V21H11.8',
  F: 'M11.6 3H2.8V12H10.2H2.8V21',
  G: 'M12.2 6.6C11.2 4.3 9.5 3 7.3 3C3.9 3 1.7 6.7 1.7 12S3.9 21 7.3 21C10.4 21 12.4 18.8 12.4 14.6V12.6H7.6',
  H: 'M2.2 3V21V12H11.8V3V21',
  I: 'M4 3H10H7V21H4H10',
  J: 'M9.8 3V16.2C9.8 19.4 8.4 21 6 21C3.8 21 2.4 19.7 2 17.4',
  K: 'M2.4 3V21V13.6L11.4 3L5.6 9.83L12 21',
  L: 'M3 3V21H11.8',
  M: 'M1.4 21V3L7 14.4L12.6 3V21',
  N: 'M2 21V3L12 21V3',
  O: 'M7 3C10.4 3 12.5 6.7 12.5 12S10.4 21 7 21S1.5 17.3 1.5 12S3.6 3 7 3Z',
  P: 'M2.6 21V3H7.2C10.1 3 12 4.9 12 7.9S10.1 12.8 7.2 12.8H2.6',
  Q: 'M13 22.4L10.9 19C9.9 20.3 8.6 21 7 21C3.6 21 1.5 17.3 1.5 12S3.6 3 7 3S12.5 6.7 12.5 12C12.5 15 11.9 17.5 10.9 19L8.8 15.6',
  R: 'M2.6 21V3H7.2C10.1 3 11.9 4.8 11.9 7.6S10.1 12.2 7.2 12.2H2.6H7.4L12.2 21',
  S: 'M11.8 6.3C11 4.2 9.3 3 7 3C4.2 3 2.3 4.7 2.3 7.2C2.3 13 12.1 10.6 12.1 16.4C12.1 19.2 10 21 7 21C4.4 21 2.6 19.8 1.8 17.6',
  T: 'M1.6 3H12.4H7V21',
  U: 'M2.2 3V15C2.2 18.8 4 21 7 21S11.8 18.8 11.8 15V3',
  V: 'M1.6 3L7 21L12.4 3',
  W: 'M0.8 3L3.8 21L7 8L10.2 21L13.2 3',
  X: 'M2 3L12 21L7 12L12 3L2 21',
  Y: 'M1.8 3L7 12.4V21V12.4L12.2 3',
  Z: 'M2 3H12L2 21H12',
};

/** An empty place: the same line, lying down. */
export const FLAT = 'M0.5 26H13.5';

export const TICK = 'M1.2 12.7L5.2 16.8L12.8 8.2';

export const drawn = (letter: string | undefined) =>
  letter === undefined ? FLAT : (DIGITS[+letter] ?? LETTERS[letter] ?? FLAT);

/**
 * Digits of other scripts are digits too. Everything that can't be in a code is left out: spaces, dashes,
 * words.
 */
export const clean = (text: string, letters?: boolean) =>
  [...text.normalize('NFKC')]
    .map((letter) => {
      const codePoint = letter.codePointAt(0)!;

      return codePoint >= 0x660 && codePoint <= 0x669
        ? String(codePoint - 0x660)
        : codePoint >= 0x6f0 && codePoint <= 0x6f9
          ? String(codePoint - 0x6f0)
          : letter.toUpperCase();
    })
    .filter((letter) => (letters ? /^[0-9A-Z]$/ : /^[0-9]$/).test(letter))
    .join('');

/** The code in a whole message: "Your code is 123 456. It works for 10 minutes." */
export function codeIn(text: string, count: number, letters?: boolean) {
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  for (let i = 0; i < words.length; i++) {
    let value = '';

    for (let index = i; index < Math.min(words.length, i + 3); index++) {
      const word = clean(words[index], letters);

      if (
        word.length !== [...words[index]].length ||
        (letters && !/[0-9]/.test(word) && words.length > 1 && word !== words[index])
      )
        break;

      value += word;

      if (value.length === count && (!letters || /[0-9]/.test(value) || words.length === index - i + 1))
        return value;
      if (value.length > count) break;
    }
  }

  return clean(text, letters).slice(0, count);
}
