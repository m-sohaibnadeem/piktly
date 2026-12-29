/** What a card says about itself. Nothing here leaves the page. */
export const digits = (text: string) => text.replace(/\D/g, '');

export const brandOf = (name: string) =>
  /^4/.test(name)
    ? 'Visa'
    : /^(5[1-5]|2(2[2-9]|[3-6]|7[01]|720))/.test(name)
      ? 'Mastercard'
      : /^3[47]/.test(name)
        ? 'Amex'
        : '';

const long = (name: string) => (/^3[47]/.test(name) ? 15 : /^(4|5[1-5]|2[2-7])/.test(name) ? 16 : 19);

export const number = (text: string) => {
  const name = digits(text).slice(0, long(digits(text)));

  return /^3[47]/.test(name)
    ? [name.slice(0, 4), name.slice(4, 10), name.slice(10)].filter(Boolean).join(' ')
    : name.replace(/(\d{4})(?=\d)/g, '$1 ');
};

export const until = (text: string, was = '') => {
  let name = digits(text);
  if (/^[2-9]/.test(name)) name = '0' + name;
  /* 2029 as a browser fills it in */
  if (name.length === 6 && name.slice(2, 4) === '20') name = name.slice(0, 2) + name.slice(4);

  name = name.slice(0, 4);

  return name.length > 2
    ? `${name.slice(0, 2)}/${name.slice(2)}`
    : name.length === 2 && !(was.length === 3 && text.length === 2)
      ? `${name}/`
      : name;
};

export const goodNumber = (text: string) => {
  const name = digits(text);
  if (name.length < 13 || name.length < Math.min(16, long(name))) return false;
  let sum = 0;

  for (let i = 0; i < name.length; i++) {
    let d = +name[name.length - 1 - i];

    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }

    sum += d;
  }

  return sum % 10 === 0;
};

export const goodUntil = (text: string, now: Date) => {
  const name = digits(text);
  const m = +name.slice(0, 2);
  if (name.length !== 4 || m < 1 || m > 12) return false;
  return (2000 + +name.slice(2)) * 12 + m - 1 >= now.getFullYear() * 12 + now.getMonth();
};

/** As it stands on a receipt: only the last four are ever written out. */
export const onPaper = (text: string) => {
  const name = digits(text);
  if (!name) return '';
  const all = name.length === long(name) && name.length < 19;
  const brand = brandOf(name);

  return (
    (brand ? brand + ' ' : '') + (all ? `•••• ${name.slice(-4)}` : '•'.repeat(Math.min(name.length, 12)))
  );
};

/**
 * What is left of a number once it has been paid with: enough for the receipt, and no use to anybody else.
 */
export const forget = (text: string) => {
  const name = digits(text);
  return number(name.slice(0, 4) + '0'.repeat(Math.max(0, name.length - 8)) + name.slice(-4));
};
