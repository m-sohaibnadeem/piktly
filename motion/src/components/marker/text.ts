/** Where a mark is, counted in letters from the beginning. */
export type Span = { start: number; end: number };

/** How many letters come before this place. */
export function offsetOf(root: HTMLElement, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(root);
  range.setEnd(node, offset);
  return range.toString().length;
}

/** The place in the page for a span of letters. */
export function rangeOf(root: HTMLElement, { start, end }: Span): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let at = 0;
  let begun = false;

  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const next = at + node.length;

    if (!begun && start < next) {
      range.setStart(node, start - at);
      begun = true;
    }

    if (begun && end <= next) {
      range.setEnd(node, end - at);
      return range;
    }

    at = next;
  }

  return null;
}

export type Line = { x: number; y: number; w: number; h: number };

/** One box for each line of it, from the corner of the root. */
export function linesOf(root: HTMLElement, range: Range): Line[] {
  const at = root.getBoundingClientRect();
  const out: Line[] = [];

  for (const rect of range.getClientRects()) {
    if (rect.width < 1.5 || rect.height < 4) continue;
    const [x, y] = [rect.left - at.left, rect.top - at.top];
    const last = out.at(-1);

    /* Words in italics or links are boxes of their own, on the same line. */
    if (last && Math.abs(last.y + last.h / 2 - y - rect.height / 2) < Math.min(last.h, rect.height) * 0.5) {
      const right = Math.max(last.x + last.w, x + rect.width);
      last.x = Math.min(last.x, x);
      last.w = right - last.x;
    } else out.push({ x, y, w: rect.width, h: rect.height });
  }

  return out;
}

/** The letter under the hand, or null when there is none. */
export function letterAt(root: HTMLElement, x: number, y: number): number | null {
  const page = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };

  const place = page.caretPositionFromPoint?.(x, y);
  const range = place ? null : page.caretRangeFromPoint?.(x, y);
  const node = place?.offsetNode ?? range?.startContainer;
  if (!node || node.nodeType !== Node.TEXT_NODE || !root.contains(node)) return null;
  return offsetOf(root, node, place?.offset ?? range!.startOffset);
}

/** Nobody marks half a word. */
export function whole(root: HTMLElement, { start, end }: Span): Span {
  const text = root.textContent ?? '';
  const word = /[\p{L}\p{N}\p{M}’']/u;
  while (start < end && !text[start].trim()) start++;
  while (end > start && !text[end - 1].trim()) end--;
  while (start > 0 && word.test(text[start]) && word.test(text[start - 1])) start--;
  while (end < text.length && word.test(text[end - 1]) && word.test(text[end])) end++;
  return { start, end };
}
