/**
 * Addresses that come from somewhere else: from an AI, a search, a message.
 * `javascript:` and `data:` addresses can run code in your page, so only these kinds get through.
 */
const GOOD = /^(https?|mailto|tel|sms):/i;

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** The address if it can be pressed without harm, otherwise nothing. */
export function safeLink(url: string | null | undefined): string | undefined {
  /* A browser skips blanks and line breaks inside an address, so they can hide what it is. */
  const plain = url?.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');

  return plain && (GOOD.test(plain) || !SCHEME.test(plain)) ? url! : undefined;
}

/** Only pages on the web. */
export const webLink = (url: string | null | undefined) =>
  url && /^https?:\/\//i.test(url) ? url : undefined;

/** Whose page it is, such as `example.com`. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
