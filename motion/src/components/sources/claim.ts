/**
 * The words that a number in a text stands for: from the end of the sentence before, or from the number before,
 * up to the number itself.
 */
const LETTER = /[\p{L}\p{N}]/u;

const END = /(?:[.!?…]["”’»)\]]*\s+(?!\p{Ll})|[。！？]["”’」）]*\s*)/gu;
const BLOCK = 'p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6, dd, dt, figcaption, div, section, article';

export function claimOf(cite: HTMLElement, cites: string): Range | null {
  const own = cite.querySelector<HTMLElement>('[data-words]');
  const range = document.createRange();

  if (own) {
    range.selectNodeContents(own);
    return range;
  }

  const block = cite.parentElement?.closest<HTMLElement>(BLOCK);
  if (!block) return null;
  const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];

  while (walk.nextNode()) {
    const textNode = walk.currentNode as Text;

    if (cite.contains(textNode) || cite.compareDocumentPosition(textNode) & Node.DOCUMENT_POSITION_FOLLOWING)
      break;

    texts.push(textNode);
  }

  let after = '';
  let found = false;
  let next: Text | null = null;

  for (const text of texts.reverse()) {
    /* Another number ends the walk, unless it stands right next to this one: then both mean the same words. */
    if (LETTER.test(after)) {
      const between = document.createRange();
      between.setStart(text, text.length);
      between.setEnd(next!, 0);
      if (between.cloneContents().querySelector(cites)) break;
    }

    if (text.parentElement?.closest(cites)) {
      if (LETTER.test(after)) break;
      continue;
    }

    if (!text.data.trim() && !found) continue;
    if (!found) {
      range.setEnd(text, text.data.trimEnd().length);
      found = true;
    }

    let from = 0;

    for (const match of text.data.matchAll(END)) {
      const end = match.index + match[0].length;
      if (LETTER.test(text.data.slice(end) + after)) from = end;
    }

    if (!from) from = text.data.length - text.data.trimStart().length;
    if (text.data.slice(from).trim()) range.setStart(text, from);
    after = text.data.slice(from) + after;
    next = text;

    if (from && END.test(text.data.slice(0, from))) {
      END.lastIndex = 0;
      break;
    }

    END.lastIndex = 0;
  }

  return found && LETTER.test(after) ? range : null;
}
