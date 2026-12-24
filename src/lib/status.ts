// The short status words beside a member or a pact. The wording is from DESIGN.md.
import type { MemberRow, PactView } from './pact-view'
import { PACT_DAYS } from './pact-rules'

/** "look" picks the color and the icon, in src/components/status-line.tsx. */
export type Status = { text: string; look: 'quiet' | 'not-yet' | 'done' | 'out' | 'won' }

/** A member's row on the board. */
export function memberStatus({ status, outOnDay }: MemberRow): Status {
  switch (status) {
    case 'done':
      return { text: 'Done today', look: 'done' }
    case 'not-yet':
      return { text: 'Not yet today', look: 'not-yet' }
    case 'out':
      return { text: `Out on day ${outOnDay}`, look: 'quiet' }
    case 'made-it':
      return { text: 'Made it', look: 'won' }
    case 'outlasted':
      return { text: 'Outlasted everyone', look: 'won' }
    case 'won-out':
      // \u00A0 is a space that never breaks across lines.
      return { text: `Won. Out\u00A0on\u00A0day\u00A0${outOnDay}`, look: 'won' }
    case 'joined': // before the start there is no board, only a list of names
      return { text: 'Joined', look: 'quiet' }
  }
}

/** One of your own pacts on Home. */
export function pactStatus({ stage, startDay, you }: PactView): Status {
  if (stage === 'waiting') return { text: `Starts ${startDay}`, look: 'quiet' }
  if (stage === 'did-not-start') return { text: 'Didn’t start', look: 'quiet' }

  if (stage === 'finished') {
    const youWon = you?.status === 'made-it' || you?.status === 'outlasted' || you?.status === 'won-out'
    return youWon ? { text: 'Finished. You won', look: 'won' } : { text: 'Finished', look: 'quiet' }
  }
  if (you?.status === 'out') return { text: 'You’re out', look: 'out' }
  return you?.status === 'done'
    ? { text: 'Done today', look: 'done' }
    : { text: 'Not yet today', look: 'not-yet' }
}

/** The number on the right of a pact on Home. Null once there is nothing left to count. */
export function dayCount({ day, daysToStart }: PactView): { number: number; label: string } | null {
  if (day !== null) return { number: day, label: `of ${PACT_DAYS} days` }
  if (daysToStart !== null) return { number: daysToStart, label: daysToStart === 1 ? 'day to go' : 'days to go' }
  return null
}
