// Dates for the Create form, and for noticing midnight. The database has the final say.

const NEW_YEAR = '2027-01-01'
const HOUR = 60 * 60 * 1000

/** The day in Bangkok, such as "2027-01-01". Bangkok is always 7 hours ahead of UTC. It has no summer time. */
export function bangkokDay(moment: Date, daysAhead = 0): string {
  return new Date(moment.getTime() + (7 + daysAhead * 24) * HOUR).toISOString().slice(0, 10)
}

export function startDates(now: Date): { first: string; last: string; preset: string } {
  const first = bangkokDay(now, 1)
  const last = bangkokDay(now, 30)
  // Dates written as YYYY-MM-DD sort like text.
  const preset = first <= NEW_YEAR && NEW_YEAR <= last ? NEW_YEAR : first
  return { first, last, preset }
}
