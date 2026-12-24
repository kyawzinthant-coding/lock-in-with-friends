// How a member or a pact stands: in words, as a face and as the page color. All of it is from DESIGN.md.
import type { MemberRow, PactView } from './pact-view'
import { PACT_DAYS } from './pact-rules'

/** The icons are in src/components/status-line.tsx. */
export type Status = { text: string; icon?: 'not-yet' | 'done' }

/** What a character is doing. They are drawn in src/components/crew.tsx. */
export type Mood = 'done' | 'waiting' | 'last' | 'out' | 'joined' | 'hold' | 'winner' | 'spot'

/** Sky, sun and fog. Their values are in src/app/globals.css. */
export type PageColor = 'sky' | 'sun' | 'fog'

/** A member's row on the board. */
export function memberStatus({ status, outOnDay }: MemberRow): Status {
  switch (status) {
    case 'done':
      return { text: 'Done today', icon: 'done' }
    case 'not-yet':
      return { text: 'Not yet today', icon: 'not-yet' }
    case 'out':
      return { text: `Out on day ${outOnDay}` }
    case 'made-it':
      return { text: 'Made it' }
    case 'outlasted':
      return { text: 'Outlasted everyone' }
    case 'won-out':
      // \u00A0 is a space that never breaks across lines.
      return { text: `Won. Out\u00A0on\u00A0day\u00A0${outOnDay}` }
    case 'joined': // before the start there is no board, only a list of names
      return { text: 'Joined' }
  }
}

export function livesText(lives: number): string {
  if (lives === 0) return 'No lives left'
  return lives === 1 ? '1 life left' : `${lives} lives left`
}

export function moodOf({ status, lives }: Pick<MemberRow, 'status' | 'lives'>): Mood {
  switch (status) {
    case 'not-yet':
      return lives === 1 ? 'last' : 'waiting'
    case 'made-it':
    case 'outlasted':
    case 'won-out':
      return 'winner'
    default:
      return status
  }
}

/** Where you stand in a pact. People who only watch get sky until it is over. */
export function pageColor({ stage, you, rows }: PactView): PageColor {
  if (stage === 'did-not-start') return 'fog'
  if (stage === 'finished') return rows.every((row) => row.status === 'out') ? 'fog' : 'sun'
  if (you?.status === 'done') return 'sun'
  return you?.status === 'out' ? 'fog' : 'sky'
}

/**
 * The words in your panel. "otherLine" is what "line" says on the other side of a check-in. The panel
 * holds it invisibly, so both have the same height.
 */
export function panelText(
  { status, lives, outOnDay }: MemberRow,
  { day, startDay }: PactView,
): { status: string; line: string; otherLine?: string } {
  if (status === 'joined') return { status: 'You’re in', line: `First check-in: ${startDay}` }
  if (status === 'out') return { status: 'Game over', line: `Out on day ${outOnDay}` }

  const before = lives === 1 ? 'One more miss and you’re out' : 'Miss today and you lose one'
  const after = day === PACT_DAYS ? 'That was the last day' : 'Safe until tomorrow'
  return status === 'done'
    ? { status: 'Done today', line: after, otherLine: before }
    : { status: 'Not yet today', line: before, otherLine: after }
}

/** One of your own pacts on Home. */
export function pactStatus({ stage, startDay, you }: PactView): Status {
  if (stage === 'waiting') return { text: `Starts ${startDay}` }
  if (stage === 'did-not-start') return { text: 'Didn’t start' }

  if (stage === 'finished') {
    const youWon = you?.status === 'made-it' || you?.status === 'outlasted' || you?.status === 'won-out'
    return youWon ? { text: 'Finished. You won' } : { text: 'Finished' }
  }
  if (you?.status === 'out') return { text: 'You’re out' }
  return you?.status === 'done'
    ? { text: 'Done today', icon: 'done' }
    : { text: 'Not yet today', icon: 'not-yet' }
}

/** The number on the right of a pact on Home. Null once there is nothing left to count. */
export function dayCount({ day, daysToStart }: PactView): { number: number; label: string } | null {
  if (day !== null) return { number: day, label: `of ${PACT_DAYS} days` }
  if (daysToStart !== null) return { number: daysToStart, label: daysToStart === 1 ? 'day to go' : 'days to go' }
  return null
}
