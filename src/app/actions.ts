'use server'

import { refresh } from 'next/cache'
import { createErrors, toActionError } from '../lib/action-errors'
import type { PactData } from '../lib/pact-view'
import { createClient, getClaims, TIME_LIMIT } from '../lib/supabase'

// Anyone can call these functions with anything, whatever the types say.

export type ActionError =
  | 'bad_goal' | 'bad_dare' | 'bad_nickname' | 'bad_start_date'
  | 'closed' | 'full' | 'not_active' | 'new_day' | 'out' | 'not_signed_in' | 'failed'

export type ActionResult = { ok: true; slug: string } | { ok: false; errors: ActionError[] }

type Input = { goal: string; dare: string; startDate: string; nickname: string }

/**
 * After "failed", trying again is not always safe: if the answer got lost on the way, the pact may
 * exist already, and a second try makes another one. The person can see both on Home and leave one.
 */
export async function createPact(input: Input): Promise<ActionResult> {
  return answer(async () => {
    const errors = createErrors(input, new Date())
    if (errors.length > 0) return { ok: false, errors }

    const { goal, dare, startDate, nickname } = input
    const call = await connectAsPerson()
    return done(await call('create_pact', { goal, dare, start_date: startDate, nickname }))
  })
}

/** Safe to try again: joining twice changes nothing. */
export async function joinPact(slug: string, nickname: string): Promise<ActionResult> {
  return answer(async () => {
    // Supabase would turn a list or an object into text, and save that as the name.
    if (typeof nickname !== 'string') return no('bad_nickname')
    const call = await connectAsPerson()
    await call('join_pact', { slug, nickname })
    return done(slug)
  })
}

/** Safe to try again: leaving twice changes nothing. */
export async function leavePact(slug: string): Promise<ActionResult> {
  return answer(async () => {
    const call = await connectAsPerson()
    await call('leave_pact', { slug })
    return done(slug)
  })
}

/**
 * "today" is the day on the person's screen. "ok" means that this day is saved.
 * Safe to try again: the database keeps one check-in per day.
 */
export async function checkIn(slug: string, today: string): Promise<ActionResult> {
  return answer(async () => {
    const call = await connectAsPerson()
    const readPact = async (): Promise<PactData> => {
      const pact = await call('get_pact', { slug })
      if (!pact) throw new Error('not_found')
      return pact
    }

    if ((await readPact()).today !== today) return newDay()
    await call('check_in', { slug })

    // Midnight can fall just before the check-in, which then counts for the new day. So look what was saved.
    const pact = await readPact().catch(() => null)
    // It is saved, only looking failed. "Done" on the board still comes from what the page reads itself.
    if (!pact) return done(slug)
    const { members, checkIns } = pact
    const you = members.find((member) => member.isYou)
    const isSaved = checkIns.some(({ memberId, day }) => memberId === you?.id && day === today)
    return isSaved ? done(slug) : newDay()
  })
}

// Next.js sends the current page again together with the result, so it shows the new state.
function done(slug: string): ActionResult {
  refresh()
  return { ok: true, slug }
}

function newDay(): ActionResult {
  refresh()
  return no('new_day')
}

function no(error: ActionError): ActionResult {
  return { ok: false, errors: [error] }
}

// Turns anything thrown into a normal result, so no details reach the browser.
async function answer(work: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await work()
  } catch (error) {
    const known = toActionError(error)
    if (known === 'failed') {
      // Postgres can repeat what the person typed in its messages, so log only its code.
      // P0001 is the code of our own functions, and their messages are fixed words.
      const { code, message } = (error ?? {}) as { code?: string; message?: string }
      console.error('An action failed:', code && code !== 'P0001' ? code : message)
    }
    return no(known)
  }
}

// Gives a function that calls the database as the signed-in person.
async function connectAsPerson() {
  const supabase = await createClient()
  if (!(await getClaims(supabase))) throw new Error('not_signed_in')

  const signal = AbortSignal.timeout(TIME_LIMIT) // for all calls of one action together
  return async (name: string, args: Record<string, unknown>) => {
    const { data, error } = await supabase.rpc(name, args).abortSignal(signal)
    if (error) throw error
    return data
  }
}
