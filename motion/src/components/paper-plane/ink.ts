/**
 * What is written on a sheet, so that it can be folded with it: every word where it stands, what has been
 * typed into the fields, the lines under them, and buttons.
 */
const visible = (color: string) => color !== 'transparent' && !/(?:, |\/ )0\)$/.test(color);

export function inkOf(sheet: HTMLElement, density: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  /* It may be a new sheet that nobody sees yet. */
  const was = sheet.style.visibility;
  sheet.style.visibility = 'visible';
  const from = sheet.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(from.width * density));
  canvas.height = Math.max(1, Math.round(from.height * density));
  const ctx = canvas.getContext('2d')!;
  ctx.scale(density, density);
  ctx.textBaseline = 'alphabetic';

  const word = (text: string, rect: DOMRect, css: CSSStyleDeclaration) => {
    if (!text.trim() || !rect.width) return;
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.fillStyle = css.color;
    ctx.globalAlpha = +css.opacity || 1;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text);
    ctx.fillText(text, rect.left - from.left, rect.top - from.top + (rect.height + up - down) / 2);
    ctx.globalAlpha = 1;
  };

  const words = (root: Node, css?: CSSStyleDeclaration) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();

    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      const parent = node.parentElement!;
      if (parent.closest('.pkm-sr, textarea, option')) continue;
      const own = css ?? getComputedStyle(parent);
      if (own.visibility === 'hidden') continue;

      for (const found of node.data.matchAll(/\S+/g)) {
        range.setStart(node, found.index);
        range.setEnd(node, found.index + found[0].length);
        word(found[0], range.getBoundingClientRect(), own);
      }
    }
  };

  for (const element of sheet.querySelectorAll<HTMLElement>('*')) {
    const css = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (!rect.width || css.visibility === 'hidden') continue;
    const x = rect.left - from.left;
    const y = rect.top - from.top;

    if (visible(css.backgroundColor)) {
      ctx.fillStyle = css.backgroundColor;
      ctx.beginPath();
      ctx.roundRect(
        x,
        y,
        rect.width,
        rect.height,
        Math.min(rect.height / 2, parseFloat(css.borderTopLeftRadius) || 0),
      );
      ctx.fill();
    }

    const line = parseFloat(css.borderBottomWidth);

    if (line && visible(css.borderBottomColor)) {
      ctx.fillStyle = css.borderBottomColor;
      ctx.fillRect(x, y + rect.height - line, rect.width, line);
    }

    /* Lines to write on. */
    if (element instanceof HTMLTextAreaElement && css.backgroundImage.includes('gradient')) {
      const high = parseFloat(css.lineHeight);
      ctx.fillStyle = css.outlineColor;
      for (let i = 1; i * high <= rect.height; i++) ctx.fillRect(x, y + i * high - 1, rect.width, 1);
    }

    /* What is typed into a field is not in the page. It is laid out once more, in the same place, and read there. */
    if ((element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && element.value) {
      const copy = document.createElement('div');

      for (const name of [
        'font',
        'letterSpacing',
        'padding',
        'boxSizing',
        'textAlign',
        'direction',
        'border',
      ] as const)
        copy.style[name] = css[name];

      Object.assign(copy.style, {
        position: 'fixed',
        left: `${rect.left}px`,
        top: `${rect.top - element.scrollTop}px`,
        width: `${rect.width}px`,
        visibility: 'hidden',
        whiteSpace: element instanceof HTMLTextAreaElement ? 'pre-wrap' : 'pre',
        overflowWrap: 'break-word',
        lineHeight: element instanceof HTMLInputElement ? `${element.clientHeight}px` : css.lineHeight,
      });

      copy.textContent = element.value;
      sheet.append(copy);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, rect.width, rect.height);
      ctx.clip();
      words(copy, css);
      ctx.restore();
      copy.remove();
    }
  }

  words(sheet);
  sheet.style.visibility = was;
  return canvas;
}
