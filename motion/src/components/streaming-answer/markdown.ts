/** A small Markdown reader made for text that is still arriving. It returns plain data, never HTML. */
export type Inline =
  | { t: 'text'; s: string }
  | { t: 'b' | 'i' | 's'; kids: Inline[] }
  | { t: 'code'; s: string }
  | { t: 'a'; href?: string; kids: Inline[] }
  | { t: 'cite'; ids: string[]; raw: string }
  | { t: 'br' };

export type Block =
  | { t: 'p'; kids: Inline[] }
  | { t: 'h'; level: number; kids: Inline[] }
  | { t: 'code'; lang: string; s: string }
  | { t: 'quote'; kids: Block[] }
  | { t: 'hr' }
  | { t: 'list'; ordered: boolean; start: number; items: { task?: boolean; kids: Block[] }[] }
  | { t: 'table'; align: ('left' | 'right' | 'center' | undefined)[]; head: Inline[][]; rows: Inline[][][] };

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^`\s]*)[^`]*$/;
const HEAD = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(\s+)(.*)$/;
const QUOTE = /^ {0,3}> ?/;
const SPLIT = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const isSplit = (line?: string) => !!line && line.includes('|') && SPLIT.test(line);
const blank = (line: string) => !line.trim();

/**
 * Nobody nests deeper than this. A text that does was made to break the page: what is further inside is
 * shown as it was written.
 */
const DEEPEST = 12;

const starts = (line: string, next?: string) =>
  FENCE.test(line) ||
  HEAD.test(line) ||
  RULE.test(line) ||
  ITEM.test(line) ||
  QUOTE.test(line) ||
  (line.includes('|') && isSplit(next));

/** Where the block that begins on line `i` ends. */
function extent(texts: string[], i: number): [kind: Block['t'], end: number] {
  const line = texts[i];
  const fence = FENCE.exec(line);

  if (fence) {
    let j = i + 1;
    const close = new RegExp(`^ {0,3}${fence[1][0]}{${fence[1].length},}\\s*$`);
    while (j < texts.length && !close.test(texts[j])) j++;
    return ['code', Math.min(texts.length, j + 1)];
  }

  if (HEAD.test(line)) return ['h', i + 1];
  if (RULE.test(line)) return ['hr', i + 1];
  if (QUOTE.test(line)) {
    let j = i + 1;

    while (
      j < texts.length &&
      (QUOTE.test(texts[j]) || (!blank(texts[j]) && !starts(texts[j], texts[j + 1])))
    )
      j++;

    return ['quote', j];
  }

  const item = ITEM.exec(line);

  if (item) {
    const kind = /\d/.test(item[2]);
    const base = item[1].length;
    let j = i + 1;

    for (; j < texts.length; j++) {
      const message = texts[j];

      if (blank(message)) {
        let index = j + 1;
        while (index < texts.length && blank(texts[index])) index++;
        if (index >= texts.length) break;
        const match = ITEM.exec(texts[index]);
        const deep = texts[index].length - texts[index].trimStart().length > base;
        if (!deep && !(match && /\d/.test(match[2]) === kind)) break;
        continue;
      }

      const otherMatch = ITEM.exec(message);
      const deep = message.length - message.trimStart().length > base;
      if (deep) continue;
      if (otherMatch) {
        if (/\d/.test(otherMatch[2]) !== kind) break;
        continue;
      }

      if (starts(message, texts[j + 1]) || blank(texts[j - 1])) break;
    }

    return ['list', j];
  }

  if (line.includes('|') && isSplit(texts[i + 1])) {
    let j = i + 2;
    while (j < texts.length && !blank(texts[j]) && texts[j].includes('|')) j++;
    return ['table', j];
  }

  let j = i + 1;
  while (j < texts.length && !blank(texts[j]) && !starts(texts[j], texts[j + 1])) j++;
  return ['p', j];
}

/** Takes away the end of a text that cannot be shown yet without showing something wrong. */
export function settled(text: string) {
  const at = text.lastIndexOf('\n') + 1;
  const line = text.slice(at);
  let fences = 0;
  for (const value of text.slice(0, at).split('\n')) if (/^ {0,3}(`{3,}|~{3,})/.test(value)) fences++;
  if (fences % 2) return /^ {0,3}(`{1,}|~{1,})\s*$/.test(line) ? text.slice(0, at) : text; // inside code: only a closing fence waits
  const texts = text.split('\n');
  if (texts.length > 1 && !texts.at(-1)) texts.pop();
  let count = texts.length;
  while (count && texts[count - 1].trimStart().startsWith('|')) count--; // a table shows once we know that it is one

  if (
    texts.length - count > 0 &&
    texts.length - count < 3 &&
    !(texts.length - count === 2 && isSplit(texts[count + 1]) && text.endsWith('\n'))
  )
    return texts.slice(0, count).join('\n') + (count ? '\n' : '');

  if (/^\s*(\d{1,9}[.)]?|[-*+_]+|#{1,6}|>+|~{1,3}|\||`{2,}[^`]*)?\s*$/.test(line)) return text.slice(0, at);
  if (/^\s*([-*+]|\d{1,9}[.)])\s+\[[ xX]?\]?$/.test(line)) return text.slice(0, at);
  return text;
}

/** The text as separate blocks, so that only the last one has to be read again when more arrives. */
export function split(text: string): string[] {
  const texts = text.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];

  for (let i = 0; i < texts.length;) {
    if (blank(texts[i])) {
      i++;
      continue;
    }

    const [, end] = extent(texts, i);
    out.push(texts.slice(i, end).join('\n').trimEnd());
    i = end;
  }

  return out;
}

export function parse(text: string, open = false, depth = 0): Block[] {
  if (depth > DEEPEST) return [{ t: 'p', kids: [{ t: 'text', s: text }] }];
  const texts = text.split('\n');
  const out: Block[] = [];

  for (let i = 0; i < texts.length;) {
    if (blank(texts[i])) {
      i++;
      continue;
    }

    const [kind, end] = extent(texts, i);
    const lines = texts.slice(i, end);
    const tail = open && end >= texts.length;
    i = end;

    if (kind === 'code') {
      const [, mark, lang] = FENCE.exec(lines[0])!;

      const shut =
        lines.length > 1 && new RegExp(`^ {0,3}${mark[0]}{${mark.length},}\\s*$`).test(lines.at(-1)!);

      out.push({ t: 'code', lang, s: lines.slice(1, shut ? -1 : undefined).join('\n') });
    } else if (kind === 'h') {
      const match = HEAD.exec(lines[0])!;
      out.push({ t: 'h', level: match[1].length, kids: inline(match[2], tail) });
    } else if (kind === 'hr') out.push({ t: 'hr' });
    else if (kind === 'quote')
      out.push({
        t: 'quote',
        kids: parse(lines.map((line) => line.replace(QUOTE, '')).join('\n'), tail, depth + 1),
      });
    else if (kind === 'list') {
      const first = ITEM.exec(lines[0])!;
      const base = first[1].length;
      const items: string[][] = [];

      for (const line of lines) {
        const match = ITEM.exec(line);

        if (match && match[1].length <= base)
          items.push([match[4], String(match[1].length + match[2].length + 1)]);
        else {
          const words = items.at(-1)!;
          const pad = Number(words[1]);
          words.push(line.slice(Math.min(pad, line.length - line.trimStart().length)));
        }
      }

      out.push({
        t: 'list',
        ordered: /\d/.test(first[2]),
        start: parseInt(first[2]) || 1,
        items: items.map(([head, , ...rest], index) => {
          const task = /^\[([ xX])\]\s+/.exec(head);

          return {
            task: task ? task[1] !== ' ' : undefined,
            kids: parse(
              [task ? head.slice(task[0].length) : head, ...rest].join('\n'),
              tail && index === items.length - 1,
              depth + 1,
            ),
          };
        }),
      });
    } else if (kind === 'table') {
      const cells = (line: string) =>
        line
          .trim()
          .replace(/^\||(?<!\\)\|$/g, '')
          .split(/(?<!\\)\|/)
          .map((letter) => letter.trim().replace(/\\\|/g, '|'));

      const head = cells(lines[0]);

      const align = cells(lines[1]).map(
        (letter) =>
          (/^:.*:$/.test(letter)
            ? 'center'
            : /:$/.test(letter)
              ? 'right'
              : /^:/.test(letter)
                ? 'left'
                : undefined) as 'left' | undefined,
      );

      const rows = lines.slice(2).map(cells);

      out.push({
        t: 'table',
        align,
        head: head.map((letter) => inline(letter)),
        rows: rows.map((row, index) =>
          head.map((_, position) =>
            inline(row[position] ?? '', tail && index === rows.length - 1 && position >= row.length - 1),
          ),
        ),
      });
    } else out.push({ t: 'p', kids: inline(lines.map((line) => line.replace(/^\s+/, '')).join('\n'), tail) });
  }

  return out;
}

/**
 * `[words](address "title")`. Each piece has a longest length, so that a text full of brackets can't keep it
 * busy.
 */
const LINK =
  /^!?\[((?:[^[\]]|\[[^\]]{0,200}\]){0,1000})\]\([ \t\n]{0,9}<?([^\s)>]{1,2000})>?(?:\s{1,9}["'][^"']{0,300}["'])?\s{0,9}\)/;

const safe = (url: string) => (/^(https?:|mailto:|tel:|#|\/(?![\\/]))/i.test(url) ? url : undefined);

/** Reads bold, links and the like. `open`: the end of the text is still on its way. */
export function inline(value: string, open = false, depth = 0): Inline[] {
  if (depth > DEEPEST) return [{ t: 'text', s: value }];

  /** Signs that nothing closes any more. Looked for once, not again for each of them. */
  const lone = new Set<string>();

  const out: Inline[] = [];
  let text = '';

  const flush = () => {
    if (text) out.push({ t: 'text', s: text });
    text = '';
  };

  const put = (otherInline: Inline) => {
    flush();
    out.push(otherInline);
  };

  for (let i = 0; i < value.length;) {
    const letter = value[i];
    const rest = value.slice(i);
    let match: RegExpExecArray | null;

    if (letter === '\\' && /[!-/:-@[-`{-~]/.test(value[i + 1] ?? '')) {
      text += value[i + 1];
      i += 2;
      continue;
    }

    if (letter === '\n') {
      if (text.endsWith('\\')) {
        text = text.slice(0, -1);
        put({ t: 'br' });
      } else if (text.endsWith('  ')) {
        text = text.trimEnd();
        put({ t: 'br' });
      } else if (!text.endsWith(' ')) text += ' ';

      i++;
      continue;
    }

    if (letter === '`') {
      const run = /^`+/.exec(rest)![0];
      const close = new RegExp(`(?<!\`)${run}(?!\`)`).exec(rest.slice(run.length));

      if (close || (open && rest.length > run.length)) {
        put({
          t: 'code',
          s: rest
            .slice(run.length, close ? run.length + close.index : undefined)
            .replace(/\n/g, ' ')
            .replace(/^ (.*\S.*) $/, '$1'),
        });

        i += close ? run.length * 2 + close.index : rest.length;
        continue;
      }

      if (open) break;
      text += run;
      i += run.length;
      continue;
    }

    if (letter === '*' || letter === '_' || (letter === '~' && value[i + 1] === '~')) {
      const mark = value[i + 1] === letter ? letter + letter : letter;
      const after = value[i + mark.length];
      const inWord = letter === '_' && /\w/.test(value[i - 1] ?? '');

      if (open && after === undefined && !inWord) {
        i = value.length;
        break;
      }

      if (after && !/\s/.test(after) && !inWord && !lone.has(mark)) {
        let j = i + mark.length;

        for (; j < value.length; j++) {
          if (value[j] === '\\') {
            j++;
            continue;
          }

          if (value[j] === '`') {
            const index = value.indexOf('`', j + 1);

            if (index > 0) {
              j = index;
              continue;
            }
          }

          if (
            value.startsWith(mark, j) &&
            !/\s/.test(value[j - 1]) &&
            (mark.length > 1
              ? value[j + 2] !== letter || value[j + 3] === letter
              : value[j + 1] !== letter && value[j - 1] !== letter) &&
            !(letter === '_' && /\w/.test(value[j + mark.length] ?? ''))
          )
            break;
        }

        const shut = j < value.length;
        if (!shut) lone.add(mark);
        if ((shut && j > i + mark.length) || (open && !shut)) {
          put({
            t: letter === '~' ? 's' : mark.length > 1 ? 'b' : 'i',
            kids: inline(value.slice(i + mark.length, shut ? j : undefined), !shut, depth + 1),
          });

          i = shut ? j + mark.length : value.length;
          continue;
        }
      }

      text += mark;
      i += mark.length;
      continue;
    }

    if (letter === '[' || (letter === '!' && value[i + 1] === '[')) {
      if ((match = /^\[\^?(\d{1,9}(?:\s{0,3},\s{0,3}\d{1,9}){0,40})\](?!\()/.exec(rest))) {
        put({ t: 'cite', ids: match[1].split(/\s*,\s*/), raw: match[0] });
        i += match[0].length;
        continue;
      }

      if ((match = LINK.exec(rest))) {
        put({ t: 'a', href: safe(match[2]), kids: inline(match[1] || 'image', false, depth + 1) });
        i += match[0].length;
        continue;
      }

      if (open) {
        if (/^!?\[\^?[\d,\s]*$/.test(rest) || /^!?\[$/.test(rest)) break;
        if ((match = /^!?\[([^\]]*)(\](\([^)]*)?)?$/.exec(rest))) {
          put({ t: 'a', kids: inline(match[1], true, depth + 1) });
          break;
        }
      }
    }

    if (open && (rest === '~' || /^https?(:\/{0,2})?$/.test(rest))) break;
    if (letter === '!' && open && rest.length === 1 && !/\w/.test(value[i - 1] ?? '')) break;
    if (letter === 'h' && !/\w/.test(value[i - 1] ?? '') && (match = /^https?:\/\/[^\s<>]+/.exec(rest))) {
      let url = match[0].replace(/[.,;:!?'"*_]+$/, '');
      if (url.endsWith(')') && !url.includes('(')) url = url.slice(0, -1);
      const going = open && match[0].length === rest.length;

      put({
        t: 'a',
        href: going ? undefined : safe(url),
        kids: [{ t: 'text', s: url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') }],
      });

      i += going ? rest.length : url.length;
      continue;
    }

    text += letter;
    i++;
  }

  flush();
  return out;
}

/* ---------- how much there is to write ---------- */
export const WORD = /\s*\S+\s*/g;

export const wordsIn = (text: string) => text.match(WORD)?.length ?? 0;

export const sizeOf = (otherInline: Inline): number =>
  otherInline.t === 'text'
    ? wordsIn(otherInline.s)
    : otherInline.t === 'code' || otherInline.t === 'cite'
      ? 1
      : otherInline.t === 'br'
        ? 0
        : sum(otherInline.kids);

const sum = (inlines: Inline[]) => inlines.reduce((total, otherInline) => total + sizeOf(otherInline), 0);

export const size = (block: Block): number =>
  block.t === 'p' || block.t === 'h'
    ? sum(block.kids)
    : block.t === 'code'
      ? Math.max(1, wordsIn(block.s))
      : block.t === 'hr'
        ? 1
        : block.t === 'quote'
          ? sizes(block.kids)
          : block.t === 'list'
            ? block.items.reduce((total, item) => total + Math.max(1, sizes(item.kids)), 0)
            : [block.head, ...block.rows].reduce(
                (total, list) =>
                  total +
                  Math.max(
                    1,
                    list.reduce((x, inlines) => x + sum(inlines), 0),
                  ),
                0,
              );

export const sizes = (blocks: Block[]) => blocks.reduce((total, block) => total + size(block), 0);
