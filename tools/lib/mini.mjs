// Shorter path data, same picture: absolute or relative, whichever is shorter.
const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
const cent = (n) => Math.round(n * 100) / 100;
const milli = (n) => Math.round(n * 1000) / 1000;
const num = (n, fine) => {
  const s = String(fine ? milli(n) : cent(n));
  return s === '-0' ? '0' : s.replace(/^(-?)0\./, '$1.');
};
function join(nums, arc) {
  let out = '',
    dot = false;
  for (const [i, n] of nums.entries()) {
    const s = num(n, arc && i < 2);
    if (out && !(s[0] === '-' || (s[0] === '.' && dot))) out += ' ';
    out += s;
    dot = s.includes('.');
  }
  return out;
}
function tokens(d) {
  const out = [];
  const re = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)/g;
  let cmd = null,
    args = [],
    i = 0;
  re.lastIndex = 0;
  let m;
  while (i < d.length) {
    const c = d[i];
    if (/[a-zA-Z]/.test(c)) {
      cmd = c;
      args = [];
      i++;
      if (c === 'z' || c === 'Z') out.push(['z', []]);
      continue;
    }
    if (/[\s,]/.test(c)) {
      i++;
      continue;
    }
    if (cmd.toLowerCase() === 'a' && (args.length === 3 || args.length === 4)) {
      args.push(+c);
      i++;
    } else {
      re.lastIndex = i;
      m = re.exec(d);
      if (!m || m.index !== i) throw new Error('path: ' + d.slice(i));
      args.push(+m[0]);
      i = re.lastIndex;
    }
    if (args.length === ARGS[cmd.toLowerCase()]) {
      out.push([cmd, args]);
      args = [];
      if (cmd === 'm') cmd = 'l';
      if (cmd === 'M') cmd = 'L';
    }
  }
  return out;
}
export function mini(d) {
  if (!d) return d;
  let x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    out = '',
    last = '';
  for (const [c, a] of tokens(d)) {
    const k = c.toLowerCase();
    const rel = c === k;
    if (k === 'z') {
      out += 'z';
      last = 'z';
      x = sx;
      y = sy;
      continue;
    }
    // absolute form, rounded, so nothing drifts
    let abs;
    if (k === 'h') abs = [rel ? x + a[0] : a[0], y];
    else if (k === 'v') abs = [x, rel ? y + a[0] : a[0]];
    else if (k === 'a') abs = [a[0], a[1], a[2], a[3], a[4], rel ? x + a[5] : a[5], rel ? y + a[6] : a[6]];
    else abs = a.map((v, i) => (rel ? v + (i % 2 ? y : x) : v));
    abs = abs.map((v, i) => (k === 'a' && i < 2 ? milli(v) : cent(v)));
    const n = abs.length;
    const ex = abs[n - 2],
      ey = abs[n - 1];
    let kind = k === 'h' || k === 'v' ? 'l' : k;
    let up, lo;
    if (kind === 'l') {
      if (ex === x && ey === y && last !== 'm' && last !== 'M') {
        continue;
      }
      if (ey === y) {
        kind = 'h';
        up = [ex];
        lo = [ex - x];
      } else if (ex === x) {
        kind = 'v';
        up = [ey];
        lo = [ey - y];
      }
    }
    up ??= abs;
    lo ??= kind === 'a' ? [...abs.slice(0, 5), ex - x, ey - y] : abs.map((v, i) => v - (i % 2 ? y : x));
    const w = (cmd, v) => {
      const s = join(v, kind === 'a');
      return cmd === last && cmd !== 'm' && cmd !== 'M' ? (s[0] === '-' ? s : ' ' + s) : cmd + s;
    };
    const U = w(kind.toUpperCase(), up),
      L = w(kind, lo);
    const pick = kind === 'm' && !out ? ['M', U] : L.length <= U.length ? [kind, L] : [kind.toUpperCase(), U];
    out += pick[1];
    last = pick[0];
    x = ex;
    y = ey;
    if (kind === 'm') {
      sx = x;
      sy = y;
    }
  }
  return out;
}
