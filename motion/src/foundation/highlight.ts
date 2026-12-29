/** Just enough colour to read code by, in any language with ordinary comments and strings. */
import './code.css';

export type Token = { k?: 'note' | 'text' | 'word' | 'num' | 'call'; s: string };

const WORDS =
  'abstract|and|as|async|await|break|case|catch|class|const|continue|def|default|defer|del|do|elif|else|enum|except|export|extends|extension|false|False|final|finally|fn|for|from|func|function|go|guard|if|impl|implements|import|in|interface|is|lambda|let|match|mut|new|nil|None|not|null|or|package|pass|private|protected|pub|public|raise|return|select|self|static|struct|super|switch|this|throw|throws|trait|true|True|try|type|typeof|undefined|use|var|void|while|with|yield|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|JOIN|ON|GROUP|ORDER|BY|AND|OR|NOT|NULL|CREATE|TABLE';

const HASH = /^(py|python|rb|ruby|sh|bash|zsh|shell|yaml|yml|toml|r|dockerfile|makefile|console|env)$/i;

const build = (hash: boolean) =>
  new RegExp(
    `(?<note>/\\*[\\s\\S]*?(?:\\*/|$)|<!--[\\s\\S]*?(?:-->|$)|${hash ? '(?<![\\w$])#[^\\n]*' : '(?<!:)//[^\\n]*'})|(?<text>"(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?|\`(?:\\\\.|[^\`\\\\])*\`?)|(?<word>\\b(?:${WORDS})\\b)|(?<num>\\b\\d[\\d_.]*\\w*\\b)|(?<call>(?<![\\w$])[A-Za-z_$][\\w$]*(?=\\())`,
    'g',
  );

const slash = build(false);
const hashed = build(true);

/** The code as lines of tokens. */
export function highlight(code: string, lang: string): Token[][] {
  const lines: Token[][] = [[]];

  const put = (text: string, key?: Token['k']) =>
    text.split('\n').forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines.at(-1)!.push({ k: key, s: part });
    });

  if (/^(text|txt|plain|plaintext|diff|md|markdown)$/i.test(lang)) {
    put(code);
    return lines;
  }

  let at = 0;

  for (const match of code.matchAll(HASH.test(lang) ? hashed : slash)) {
    put(code.slice(at, match.index));
    const [key] = Object.entries(match.groups!).find(([, value]) => value !== undefined)!;
    put(match[0], key as Token['k']);
    at = match.index + match[0].length;
  }

  put(code.slice(at));
  return lines;
}
