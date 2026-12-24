// How big a goal is shown. The rules are under "Type" in DESIGN.md.

// How wide a letter is in the goal font, compared with the font size. Measured in Chrome, rounded up.
function letterWidth(letter: string): number {
  if (/[ijlI]/.test(letter)) return 0.21
  if (/[frtJ]/.test(letter)) return 0.29
  if (/[mwMWæœÆŒ]/.test(letter)) return 0.67
  return /\p{Lowercase}/u.test(letter) ? 0.43 : 0.47
}

// What fits on one line of the narrowest phones, 320px wide.
const LINE_WIDTH = 2.07

/** Huge is for one or two short words in Latin letters. Each must fit on a line, or it would be cut in half. */
export function goalSize(goal: string): 'huge' | 'big' {
  // NFD splits "é" into "e" and its accent. An accent on a capital, or two on one letter, would touch the line above.
  const words = goal.normalize('NFD').trim().split(/\s+/)
  if (words.length > 2) return 'big'

  const fits = words.every((word) => {
    if (!/^(\p{Script=Latin}\p{M}?)+$/u.test(word) || /\p{Lu}\p{M}/u.test(word)) return false
    const letters = [...word.replace(/\p{M}/gu, '')]
    return letters.reduce((sum, letter) => sum + letterWidth(letter), 0) <= LINE_WIDTH
  })
  return fits ? 'huge' : 'big'
}

/** Thai and Burmese letters have marks above and below, so they need more line height. */
export function needsTallLines(text: string): boolean {
  return /[\p{Script=Thai}\p{Script=Myanmar}]/u.test(text)
}
