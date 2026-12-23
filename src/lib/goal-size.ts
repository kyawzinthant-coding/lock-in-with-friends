// How big a goal is shown. The rules are under "Type" in DESIGN.md.

const LATIN_WORD = /^\p{Script=Latin}{1,6}$/u

/** Huge is for one or two words in Latin letters, 6 letters or fewer each. */
export function goalSize(goal: string): 'huge' | 'big' {
  // NFC turns "e" plus a separate accent into the single letter "é".
  const words = goal.normalize('NFC').trim().split(/\s+/)
  return words.length <= 2 && words.every((word) => LATIN_WORD.test(word)) ? 'huge' : 'big'
}

/** Thai and Burmese letters have marks above and below, so they need more line height. */
export function needsTallLines(text: string): boolean {
  return /[\p{Script=Thai}\p{Script=Myanmar}]/u.test(text)
}
