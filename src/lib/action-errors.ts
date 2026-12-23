import type { ActionError } from '../app/actions'
import { startDates } from './start-dates'

/** Every wrong field of a new pact. The database checks again, and also refuses unsafe characters. */
export function createErrors(input: unknown, now: Date): ActionError[] {
  const { goal, dare, startDate, nickname } = (input ?? {}) as Record<string, unknown>
  const { first, last } = startDates(now)
  // Dates written as YYYY-MM-DD sort like text. If it is not a real date, the database says so.
  const dateIsFine = typeof startDate === 'string' && first <= startDate && startDate <= last

  const errors: ActionError[] = []
  if (!hasLength(goal, 60)) errors.push('bad_goal')
  if (!hasLength(dare, 80)) errors.push('bad_dare')
  if (!dateIsFine) errors.push('bad_start_date')
  if (!hasLength(nickname, 24)) errors.push('bad_nickname')
  return errors
}

function hasLength(text: unknown, max: number): boolean {
  // The next step gets very slow on huge text, and anyone can send it.
  if (typeof text !== 'string' || text.length > 1000) return false
  // The database also trims \u200B, an invisible space that \s leaves out.
  const trimmed = text.replace(/^[\s\u200B]+|[\s\u200B]+$/g, '')
  const length = [...trimmed].length // counts an emoji once, like Postgres. trimmed.length counts it twice
  return length > 0 && length <= max
}

// The words our database functions raise that mean something to the person.
const WORDS: ActionError[] = [
  'bad_goal', 'bad_dare', 'bad_nickname', 'bad_start_date',
  'closed', 'full', 'not_active', 'out', 'not_signed_in',
]

// Errors that Postgres and the Supabase API raise by themselves.
const CODES = new Map<unknown, ActionError>([
  ['42501', 'not_signed_in'], // permission denied: signed-out people may not call the function
  ['PGRST301', 'not_signed_in'], // the token is not valid
  ['PGRST303', 'not_signed_in'], // the token has expired
  ['22007', 'bad_start_date'], // not a date
  ['22008', 'bad_start_date'], // a day that does not exist, such as February 30
])

/** What to tell the person about something that was thrown. Anything unknown is "failed". */
export function toActionError(error: unknown): ActionError {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown }
  return CODES.get(code) ?? WORDS.find((word) => word === message) ?? 'failed'
}
