// Google's name for the person, from their sign-in. People can change it, so it can be anything.
type GoogleProfile = { full_name?: unknown; name?: unknown }

/** The first word of the name, to suggest as a nickname. Empty if there is no name. */
export function firstName(google: GoogleProfile | undefined): string {
  const name = google?.full_name || google?.name
  if (typeof name !== 'string') return ''
  const [word] = name.trim().split(/\s+/)
  return [...word].slice(0, 24).join('') // [...word] keeps an emoji whole, word.slice() can cut it in half
}
