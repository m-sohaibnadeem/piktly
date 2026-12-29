/**
 * What is wrong with it, in words, and where: from which letter to which. Null when it could work. Only the
 * server knows if it really does.
 */
export function checkEmail(text: string): { text: string; from: number; to: number } | null {
  const count = text.length;

  const say = (value: string, from: number, to = from + 1) => ({
    text: value,
    from: Math.max(0, Math.min(from, count)),
    to: Math.max(0, Math.min(to, count)),
  });

  if (!count) return say('Write your email here first', 0, 0);
  const gap = text.search(/\s/);
  if (gap >= 0) return say('There is a space in it', gap);
  const odd = text.search(/[,;:<>()[\]"\\]/);
  if (odd >= 0) return say(`“${text[odd]}” can’t be in an email address`, odd);
  const at = text.indexOf('@');
  if (at < 0) return say('The @ is missing', count, count);
  const two = text.indexOf('@', at + 1);
  if (two > 0) return say('There are two @ in it', two);
  if (at === 0) return say('Something is missing before the @', 0, 1);
  const home = text.slice(at + 1);
  if (!home) return say('What comes after the @?', count, count);
  const dots = text.indexOf('..');
  if (dots >= 0) return say('There are two dots in a row', dots, dots + 2);
  if (home[0] === '.' || home[0] === '-') return say(`It can’t start with “${home[0]}” after the @`, at + 1);
  if (text[at - 1] === '.') return say('There is a dot too many before the @', at - 1);
  if (!home.includes('.')) return say('The end is missing, like .com', at + 1, count);
  if (/[.-]$/.test(home))
    return say(
      home.endsWith('.') ? 'What comes after the last dot?' : 'It can’t end with “-”',
      count - 1,
      count,
    );

  if (/\.[^.]$/.test(home)) return say('The end is too short', count - 1, count);
  return null;
}

const KNOWN =
  'gmail.com googlemail.com outlook.com hotmail.com live.com msn.com yahoo.com ymail.com icloud.com me.com mac.com aol.com proton.me protonmail.com pm.me gmx.com gmx.net gmx.de web.de t-online.de mail.com email.com mail.ru yandex.com yandex.ru qq.com 163.com zoho.com fastmail.com hey.com hotmail.co.uk yahoo.co.uk yahoo.co.in yahoo.co.jp hotmail.fr yahoo.fr orange.fr free.fr laposte.net libero.it virgilio.it rediffmail.com comcast.net'.split(
    ' ',
  );

const COMMON = [
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
  'protonmail.com',
  'googlemail.com',
  'hotmail.co.uk',
  'yahoo.co.uk',
];

/** How many slips lie between two words: a letter more, less, wrong, or two swapped. */
function slips(a: string, b: string) {
  const list = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) list[0][j] = j;

  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      list[i][j] = Math.min(
        list[i - 1][j] + 1,
        list[i][j - 1] + 1,
        list[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        list[i][j] = Math.min(list[i][j], list[i - 2][j - 2] + 1);
    }

  return list[a.length][b.length];
}

/** "gmial.com" was probably meant to be "gmail.com". Only a question, never a correction. */
export function meantDomain(email: string): string | null {
  const at = email.lastIndexOf('@');
  const home = email.slice(at + 1).toLowerCase();
  if (at < 1 || home.length < 5 || !home.includes('.') || KNOWN.includes(home)) return null;
  const near = COMMON.map((key) => ({ k: key, n: slips(home, key) })).sort((a, b) => a.n - b.n)[0];
  if (near.n === 1 || (near.n === 2 && home[0] === near.k[0] && home.length >= 8)) return near.k;
  const end = home.replace(/\.(con|cmo|ocm|vom|xom|comm|cpm)$/, '.com');
  return end === home ? null : end;
}

/** Where people with this address read their mail. */
export function inboxOf(email: string): { name: string; url: string } | null {
  const home = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  const is = (pattern: RegExp) => pattern.test(home);
  if (is(/^(gmail|googlemail)\.com$/)) return { name: 'Gmail', url: 'https://mail.google.com/' };
  if (is(/^(outlook|hotmail|live|msn)\./)) return { name: 'Outlook', url: 'https://outlook.live.com/mail/' };
  if (is(/^(yahoo|ymail)\./)) return { name: 'Yahoo', url: 'https://mail.yahoo.com/' };
  if (is(/^(icloud|me|mac)\.com$/)) return { name: 'iCloud', url: 'https://www.icloud.com/mail' };
  if (is(/^(proton\.me|protonmail\.com|pm\.me)$/)) return { name: 'Proton', url: 'https://mail.proton.me/' };
  return null;
}
