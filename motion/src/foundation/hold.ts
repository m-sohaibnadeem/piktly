/**
 * Holds the page still while something lies above it, without a jump where the scrollbar was. Gives back the
 * function that lets it go.
 */
let holding = 0;

let before = { overflow: '', pad: '' };

export function hold() {
  const root = document.documentElement;

  if (!holding++) {
    const wide = root.getBoundingClientRect().width;
    before = { overflow: root.style.overflow, pad: root.style.paddingInlineEnd };
    root.style.overflow = 'hidden';
    /* Some pages keep the place of the scrollbar anyway: then nothing got wider. */
    const bar = root.getBoundingClientRect().width - wide;
    if (bar > 0) root.style.paddingInlineEnd = `${bar}px`;
  }

  let held = true;

  return () => {
    if (!held) return;
    held = false;

    if (!--holding) {
      root.style.overflow = before.overflow;
      root.style.paddingInlineEnd = before.pad;
    }
  };
}
