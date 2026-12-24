import 'server-only'
import { firstName } from './first-name'
import type { PactData } from './pact-view'
import { createClient, getClaims, TIME_LIMIT } from './supabase'

/** Null means there is no such pact. Throws if Supabase fails. */
export async function getPact(slug: string): Promise<PactData | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_pact', { slug }).abortSignal(AbortSignal.timeout(TIME_LIMIT))
  if (error) throw new Error(`get_pact failed: ${error.message}`)
  return data
}

/** The pacts of the signed-in person, newest first. Throws if Supabase fails or nobody is signed in. */
export async function getMyPacts(): Promise<PactData[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('my_pacts').abortSignal(AbortSignal.timeout(TIME_LIMIT))
  if (error) throw new Error(`my_pacts failed: ${error.message}`)
  return data
}

/** Null means signed out. Throws if Supabase fails. */
export async function getUser(): Promise<{ firstName: string } | null> {
  const claims = await getClaims(await createClient())
  return claims && { firstName: firstName(claims.user_metadata) }
}
