// Finds imports, tags and attributes without a parser, and says "not sure" instead of guessing.
import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIR =
  /^(node_modules|bower_components|dist|build|out|coverage|vendor|storybook-static|__snapshots__|__tests__|__mocks__|tests?|e2e|cypress|fixtures|Pods|DerivedData)$/;
const SKIP_FILE = /\.(test|spec|stories|story|min|generated)\.|\.d\.[cm]?ts$/;
export const MARKUP = /\.(jsx|tsx|js|mjs|vue|svelte|html?|astro|mdx)$/;
const CODE = /\.([cm]?[jt]sx?|vue|svelte|html?|astro|mdx|css|scss|dart|swift)$/;

/** Source files under `root` (a folder or one file), skipping dependencies, builds, tests and ignored folders. */
export function sourceFiles(root, { limit = 20000 } = {}) {
  const start = path.resolve(root);
  if (fs.statSync(start).isFile()) return CODE.test(start) ? [start] : [];
  const out = [];
  const walk = (dir, ignored) => {
    if (out.length >= limit) return;
    let mine = ignored;
    try {
      const own = fs
        .readFileSync(path.join(dir, '.gitignore'), 'utf8')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !/[#!*?[]/.test(l))
        .map((l) => l.replace(/\/+$/, ''));
      mine = [...ignored, ...own.map((l) => (l.includes('/') ? path.join(dir, l) : l))];
    } catch {
      /* no .gitignore here */
    }
    let list;
    try {
      list = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of list.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = path.join(dir, e.name);
      if (e.name.startsWith('.') || mine.includes(e.name) || mine.includes(p)) continue;
      if (e.isDirectory()) {
        if (!SKIP_DIR.test(e.name)) walk(p, mine);
      } else if (e.isFile() && CODE.test(e.name) && !SKIP_FILE.test(e.name) && out.length < limit)
        out.push(p);
    }
  };
  walk(start, []);
  return out;
}

export function readSource(file) {
  try {
    if (fs.statSync(file).size > 1_000_000) return null;
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

/** The same text with comments replaced by spaces, so every position still lines up. */
export function blankComments(src) {
  const out = src.split('');
  const blank = (a, b) => {
    for (let i = a; i < b; i++) if (out[i] !== '\n') out[i] = ' ';
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'") {
      // a string, if it closes on this line (an apostrophe in text does not)
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      if (src[j] === c) i = j;
    } else if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      const b = e < 0 ? src.length : e + 2;
      blank(i, b);
      i = b - 1;
    } else if (c === '/' && src[i + 1] === '/' && src[i - 1] !== ':') {
      let e = src.indexOf('\n', i);
      if (e < 0) e = src.length;
      blank(i, e);
      i = e;
    } else if (c === '<' && src.startsWith('<!--', i)) {
      const e = src.indexOf('-->', i);
      const b = e < 0 ? src.length : e + 3;
      blank(i, b);
      i = b - 1;
    }
  }
  return out.join('');
}

/** Index just past the bracket that closes the one at `i`, skipping strings; -1 if it never closes. */
function closeBrace(src, i) {
  let depth = 0;
  for (let j = i; j < src.length && j < i + 20000; j++) {
    const c = src[j];
    if (c === '"' || c === "'" || c === '`') {
      let k = j + 1;
      while (k < src.length && src[k] !== c) k += src[k] === '\\' ? 2 : 1;
      j = k;
    } else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return j + 1;
  }
  return -1;
}

/** Opening tags: { name, start, nameEnd, attrs: [...], end, selfClosing, spread }. */
export function tags(src) {
  const out = [];
  const re = /<([A-Za-z][\w.:-]*)/g;
  for (let m; (m = re.exec(src));) {
    const before = src[m.index - 1];
    if (before && /[\w$)\]]/.test(before)) continue; // a < b, or a type argument such as useState<string>
    const t = {
      name: m[1],
      start: m.index,
      nameEnd: re.lastIndex,
      attrs: [],
      spread: false,
      selfClosing: false,
    };
    let i = re.lastIndex,
      ok = false;
    while (i < src.length) {
      while (/\s/.test(src[i] ?? '')) i++;
      if (src[i] === '>') {
        t.end = i + 1;
        ok = true;
        break;
      }
      if (src[i] === '/' && src[i + 1] === '>') {
        t.end = i + 2;
        t.selfClosing = ok = true;
        break;
      }
      if (src[i] === '{') {
        const e = closeBrace(src, i);
        if (e < 0) break;
        if (/^\{\s*\.\.\./.test(src.slice(i, e))) t.spread = true;
        i = e;
        continue;
      }
      const n =
        /^[^\s=/>{}"'`<,;()]+/.exec(src.slice(i, i + 200)) || /^[(@#:][^\s=/>]+/.exec(src.slice(i, i + 200));
      if (!n) break;
      const a = { name: n[0], start: i, value: null, kind: 'flag' };
      i += n[0].length;
      const eq = /^\s*=\s*/.exec(src.slice(i, i + 50));
      if (eq) {
        i += eq[0].length;
        const q = src[i];
        if (q === '"' || q === "'") {
          const e = src.indexOf(q, i + 1);
          if (e < 0) break;
          a.value = src.slice(i + 1, e);
          a.kind = 'string';
          i = e + 1;
        } else if (q === '{') {
          const e = closeBrace(src, i);
          if (e < 0) break;
          a.value = src.slice(i + 1, e - 1).trim();
          a.kind = 'expr';
          i = e;
        } else {
          const u = /^[^\s>]+/.exec(src.slice(i, i + 500));
          if (!u) break;
          a.value = u[0];
          a.kind = 'string';
          i += u[0].length;
        }
      }
      a.end = i;
      t.attrs.push(a);
    }
    if (ok) {
      out.push(t);
      re.lastIndex = t.nameEnd;
    }
  }
  return out;
}
export const attr = (t, ...names) => t.attrs.find((a) => names.includes(a.name)) || null;
/** A literal attribute value: 'x', "x", {'x'}, {24}, :size="24"; null when it is computed. */
export function literal(a) {
  if (!a || a.value == null) return null;
  if (a.kind === 'string')
    return /^[:@]|^v-bind:/.test(a.name)
      ? /^'[^']*'$|^\d+(\.\d+)?$/.test(a.value)
        ? a.value.replace(/'/g, '')
        : null
      : a.value;
  const m = a.value.match(/^(?:"([^"]*)"|'([^']*)'|`([^`$]*)`|(\d+(?:\.\d+)?))$/);
  return m ? (m[1] ?? m[2] ?? m[3] ?? m[4]) : null;
}

/** ES imports: { start, end, source, quote, semi, typeOnly, def, star, names: [{ imported, local, type }] }. */
export function imports(src) {
  const out = [];
  const re =
    /(^|[\n;>]|\s)import\s+(type\s+)?(?:([\w$]+)\s*)?,?\s*(?:\{([^}]*)\}|\*\s*as\s+([\w$]+))?\s*from\s*(['"])([^'"\n]+)\6[ \t]*(;?)/g;
  for (let m; (m = re.exec(src));) {
    if (!m[3] && m[4] === undefined && !m[5]) continue;
    out.push({
      start: m.index + m[1].length,
      end: re.lastIndex,
      source: m[7],
      quote: m[6],
      semi: m[8],
      typeOnly: !!m[2],
      def: m[3] || null,
      star: m[5] || null,
      names: (m[4] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          const x = s.match(/^(type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?$/);
          return x && { type: !!x[1] || !!m[2], imported: x[2], local: x[3] || x[2] };
        })
        .filter(Boolean),
    });
  }
  return out;
}

export function lineOf(src, i) {
  let n = 1;
  for (let j = src.indexOf('\n'); j >= 0 && j < i; j = src.indexOf('\n', j + 1)) n++;
  return n;
}
