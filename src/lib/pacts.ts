import 'server-only'
import { firstName } from './first-name'
import type { PactData } from './pact-view'
import { createClient, getClaims } from './supabase'

/** Null means there is no such pact. Throws if Supabase fails. */
export async function getPact(slug: string): Promise<PactData | null> {
  const supabase = await createClient()
  // Without a limit, people would look at an empty page for as long as Supabase does not answer.
  const { data, error } = await supabase.rpc('get_pact', { slug }).abortSignal(AbortSignal.timeout(8000))
  if (error) throw new Error(`get_pact failed: ${error.message}`)
  return data
}

/** Null means signed out. Throws if Supabase fails. */
export async function getUser(): Promise<{ firstName: string } | null> {
  const claims = await getClaims(await createClient())
  return claims && { firstName: firstName(claims.user_metadata) }
}
