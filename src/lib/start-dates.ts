// Dates for the Create form. The database has the final say.

const NEW_YEAR = '2027-01-01'
const HOUR = 60 * 60 * 1000

export function startDates(now: Date): { first: string; last: string; preset: string } {
  // Bangkok is always 7 hours ahead of UTC. It has no summer time.
  const bangkokDay = (daysAhead: number) =>
    new Date(now.getTime() + (7 + daysAhead * 24) * HOUR).toISOString().slice(0, 10)

  const first = bangkokDay(1)
  const last = bangkokDay(30)
  // Dates written as YYYY-MM-DD sort like text.
  const preset = first <= NEW_YEAR && NEW_YEAR <= last ? NEW_YEAR : first
  return { first, last, preset }
}
