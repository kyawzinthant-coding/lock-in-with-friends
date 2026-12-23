// The return address after sign-in comes from the URL, so anyone can put anything in it.

// One "/", then only letters, digits, "_", "-" and "/" until the "?" or the end. This leaves no room
// for "//evil.com", backslashes, line breaks, dots or encoded characters. All our own paths fit.
const OUR_PATH = /^\/(?!\/)[\w/-]*(\?|$)/

/** Returns a path on this site, or "/" if the text is anything else. */
export function safePath(next: string | null): string {
  if (!next || !OUR_PATH.test(next)) return '/'

  // The site here is only a placeholder. URL encodes spaces and other letters in the query.
  const { pathname, search } = new URL(next, 'https://placeholder.invalid')
  return pathname + search
}
