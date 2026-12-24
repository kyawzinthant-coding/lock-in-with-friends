// How big a goal is shown. The rules are under "Type" in DESIGN.md.

// How wide a letter is in the goal font, compared with the font size. Measured in Chrome, rounded up.
const WIDTHS: [letters: RegExp, width: number][] = [
  [/\s/, 0.19],
  [/[il]/, 0.25],
  [/[jI]/, 0.28],
  [/f/, 0.45],
  [/[r1]/, 0.48],
  [/[ct]/, 0.53],
  [/[ezsv]/, 0.54],
  [/[aghnouxy]/, 0.56],
  [/[bdq]/, 0.58],
  [/[kp]/, 0.6],
  [/m/, 0.8],
  [/w/, 0.82],
  [/[Mæ]/, 0.84],
  [/[Wœ]/, 0.93],
  [/[ÆŒ]/, 1.02],
]
const OTHER = 0.72 // capitals, digits, and letters such as "ß"

// What fits on one line of every phone where "huge" grows with the width.
const LINE_WIDTH = 4.2

/** Huge is for a few short words in Latin letters and digits that fit on one line. The rest is only smaller if it is long. */
export function goalSize(goal: string): 'huge' | 'normal' | 'small' {
  // [...text] counts an emoji as one character, like the database does. "length" counts two.
  if ([...goal].length > 24) return 'small'

  // NFD splits "é" into "e" and its accent. An accent on a capital, or two on one letter, would touch the line above.
  const text = goal.normalize('NFD').trim().replace(/\s+/g, ' ')
  if (!/^(\p{Script=Latin}\p{M}?|[0-9 ])+$/u.test(text) || /\p{Lu}\p{M}/u.test(text)) return 'normal'

  const letters = [...text.replace(/\p{M}/gu, '')]
  const width = letters.reduce((sum, letter) => sum + (WIDTHS.find(([group]) => group.test(letter))?.[1] ?? OTHER), 0)
  return width <= LINE_WIDTH ? 'huge' : 'normal'
}

/** Thai and Burmese letters have marks above and below, so they need more line height. */
export function needsTallLines(text: string): boolean {
  return /[\p{Script=Thai}\p{Script=Myanmar}]/u.test(text)
}
