/**
 * What is written, and who is meant in it. A mention stands in the text as one word that does not break: a
 * sign, the name, and narrow spaces around it.
 */
export type Mention = {
  id: string;
  name: string;
  /** A few quiet words: "Design", "Checks spelling". */
  note?: string;
  /** Other words to find it by. */
  words?: string;
  /** Items with the same group stand together. */
  group?: string;
  /** An agent is written in the pen's blue. */
  kind?: 'agent';
  /** Address of a picture. */
  photo?: string;
  /** In place of a picture: one of the pen's shapes. */
  icon?: string;
  disabled?: boolean;
};

/** `at` is where its @ stands in `text`. */
export type MentionValue = { text: string; mentions: (Mention & { at: number })[] };

export type Mark = { key: number; at: number; item: Mention };
export type Doc = { text: string; marks: Mark[] };

export const NARROW = '\u202f\u202f';
const HARD = '\u00a0';
let made = 0;
export const newKey = () => ++made;
export const word = (mention: Mention) => '@' + NARROW + mention.name.replace(/\s+/g, HARD) + NARROW;
export const endOf = (mark: Mark) => mark.at + word(mark.item).length;
export const loose = (text: string) => text.replaceAll(NARROW, '').replaceAll(HARD, ' ');

export function toDoc({ text, mentions }: MentionValue): Doc {
  let out = '';
  let from = 0;
  const marks: Mark[] = [];

  for (const m of [...mentions].sort((a, b) => a.at - b.at)) {
    const { at, ...item } = m;
    if (at < from || text.slice(at, at + m.name.length + 1) !== '@' + m.name) continue;
    out += text.slice(from, at);
    marks.push({ key: newKey(), at: out.length, item });
    out += word(item);
    from = at + m.name.length + 1;
  }

  return { text: out + text.slice(from), marks };
}

export function toValue({ text, marks }: Doc): MentionValue {
  let out = '';
  let from = 0;
  const mentions: MentionValue['mentions'] = [];

  for (const mark of marks) {
    out += loose(text.slice(from, mark.at));
    mentions.push({ ...mark.item, at: out.length });
    out += '@' + mark.item.name;
    from = endOf(mark);
  }

  return { text: out + loose(text.slice(from)), mentions };
}

/** The text was changed by hand: which mentions are still whole, and where are they now? */
export function follow(old: Doc, text: string, caret: number): Mark[] {
  const value = old.text;
  let p = 0;
  const most = Math.min(value.length, text.length, Math.max(caret, 0));
  while (p < most && value[p] === text[p]) p++;
  let s = 0;

  while (
    s < Math.min(value.length, text.length) - p &&
    value[value.length - 1 - s] === text[text.length - 1 - s]
  )
    s++;

  const by = text.length - value.length;

  return old.marks
    .map((mark) =>
      endOf(mark) <= p ? mark : mark.at >= value.length - s ? { ...mark, at: mark.at + by } : null,
    )
    .filter((mark): mark is Mark => !!mark && text.slice(mark.at, endOf(mark)) === word(mark.item));
}

/** Is someone being looked for, right where the caret is? "mia@home" is an address, not a question. */
export function asking({ text, marks }: Doc, caret: number): { at: number; query: string } | null {
  const from = Math.max(0, ...marks.filter((mark) => mark.at < caret).map(endOf));
  if (from > caret) return null;
  const hit = /@([^@\n]{0,32})$/.exec(text.slice(from, caret));
  if (!hit) return null;
  const at = from + hit.index;
  const query = loose(hit[1]).replace(/^\u202f+/, '');
  if (/^\s/.test(query) || query.split(/\s/).length > 3) return null;
  const before = text[at - 1];

  if (
    before &&
    at > from &&
    /[\p{L}\p{N}_.+-]/u.test(before) &&
    !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(before)
  )
    return null;

  return { at, query };
}
