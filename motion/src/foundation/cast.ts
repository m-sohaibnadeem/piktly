/**
 * Writes the words of the page once more, into a picture that nobody sees, each one where it stands. The light needs to
 * know what is in its way.
 */
export function cast(
  pen: CanvasRenderingContext2D,
  list: Iterable<Element>,
  at: { left: number; top: number },
  scale: number,
) {
  const range = document.createRange();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalCompositeOperation = 'source-over';
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, pen.canvas.width, pen.canvas.height);
  pen.fillStyle = '#fff';
  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'left';

  for (const element of list) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest('.pkm-sr')) continue;
      const style = getComputedStyle(parent);
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if ('letterSpacing' in pen)
        pen.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;

      /* Word by word: the page has already decided where each of them goes. */
      for (const word of (node.nodeValue ?? '').matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const rect = range.getBoundingClientRect();
        const size = pen.measureText(word[0]);
        if (!rect.width || !size.width) continue;
        const high = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;

        pen.setTransform(
          (scale * rect.width) / size.width,
          0,
          0,
          scale,
          (rect.left - at.left) * scale,
          (rect.top - at.top + (rect.height * size.fontBoundingBoxAscent) / high) * scale,
        );

        pen.fillText(word[0], 0, 0);
      }
    }
  }
}
