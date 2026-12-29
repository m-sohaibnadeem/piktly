const COMMON = [
  'password',
  'passwort',
  'qwerty',
  'azerty',
  '123456',
  '111111',
  'abc123',
  'letmein',
  'welcome',
  'iloveyou',
  'admin',
  'login',
  'dragon',
  'monkey',
  'football',
  'baseball',
  'sunshine',
  'princess',
  'master',
  'shadow',
  'superman',
  'secret',
  'hallo',
  'trustno1',
];

const ROWS = 'abcdefghijklmnopqrstuvwxyz 01234567890 qwertyuiop asdfghjkl zxcvbnm';

/**
 * From 0 to 4, by how long it would take to guess. It is an estimate: a word from a list, a row of keys and
 * the same sign again count for almost nothing.
 */
export function strengthOf(text: string) {
  if (!text) return 0;

  const low = text
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/0/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[5$]/g, 's');

  let cut = 0;

  for (const word of COMMON)
    if (low.includes(word) || text.toLowerCase().includes(word)) cut = Math.max(cut, word.length - 1.5);

  let n = 0;
  const value = text.toLowerCase();

  for (let i = 0; i < value.length; i++) {
    const row =
      i > 0 &&
      (value[i] === value[i - 1] ||
        ROWS.includes(value[i - 1] + value[i]) ||
        ROWS.includes(value[i] + value[i - 1]));

    n += row ? 0.35 : 1;
  }

  n = Math.max(1, n - cut);
  n = Math.min(n, new Set(value).size * 1.7);

  const pool =
    (/[a-z]/.test(text) ? 26 : 0) +
    (/[A-Z]/.test(text) ? 26 : 0) +
    (/\d/.test(text) ? 10 : 0) +
    (/[^\p{L}\d]/u.test(text) ? 30 : 0) +
    (/[^\x00-\x7f]/.test(text) ? 60 : 0);

  const bits = n * Math.log2(Math.max(10, pool));
  return bits < 30 ? 1 : bits < 48 ? 2 : bits < 72 ? 3 : 4;
}
