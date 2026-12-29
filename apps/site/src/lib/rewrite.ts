// Puts what was changed into the example, where you would have written it yourself.
import type { Values } from './knobs';

/** The attributes of the first `<Tag`: where each begins and ends. */
function scan(code: string, tag: string) {
  const open = new RegExp(`<${tag}(?=[\\s/>])`).exec(code);
  if (!open) return null;
  let i = open.index + tag.length + 1;
  const start = i;
  const found: { name: string; a: number; b: number }[] = [];
  const over = () => {
    let deep = 0;
    let quote = '';
    for (; i < code.length; i++) {
      const c = code[i];
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) {
          quote = '';
          if (!deep) {
            i++;
            return;
          }
        }
      } else if (c === '"' || c === "'" || c === '`') quote = c;
      else if (c === '{') deep++;
      else if (c === '}' && --deep === 0) {
        i++;
        return;
      }
    }
  };
  for (;;) {
    const a = i;
    while (/\s/.test(code[i])) i++;
    const m = /^[A-Za-z][\w-]*/.exec(code.slice(i));
    if (!m) return { start, found };
    i += m[0].length;
    if (code[i] === '=') {
      i++;
      over();
    }
    found.push({ name: m[0], a, b: i });
  }
}
const write = (name: string, v: string | number | boolean) =>
  v === true ? name : typeof v === 'string' ? `${name}="${v}"` : `${name}={${v}}`;
export function rewrite(code: string, tag: string, values: Values) {
  for (const [name, v] of Object.entries(values)) {
    const s = scan(code, tag);
    if (!s) return code;
    const old = s.found.find((x) => x.name === name);
    if (old) {
      const gap = /^\s*/.exec(code.slice(old.a))![0];
      code = code.slice(0, old.a) + (v === false ? '' : gap + write(name, v)) + code.slice(old.b);
    } else {
      const at = s.found[0] ?? null;
      const gap = at ? /^\s*/.exec(code.slice(at.a))![0] : ' ';
      const end = s.found.find((x) => x.name === 'label') ?? s.found.at(0);
      const put = end ? end.b : s.start;
      code = code.slice(0, put) + gap + write(name, v) + code.slice(put);
    }
  }
  return code;
}
