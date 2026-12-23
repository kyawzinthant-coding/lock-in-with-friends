'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { safePath } from '../../lib/safe-path'
import { createClient } from '../../lib/supabase'

/** Goes to Google, then comes back to this path through src/app/auth/callback/route.ts. */
export async function signIn(next: string): Promise<void> {
  // The address the person is on. Next.js has already refused the call if it is another site.
  const origin = (await headers()).get('origin')
  if (!origin) throw new Error('The sign-in request has no origin header')
  const supabase = await createClient()

  // This only builds the address. It also saves a secret in a cookie, which the callback needs.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safePath(next))}` },
  })
  if (error) throw error
  redirect(data.url)
}

/** Signs out on this device only. */
export async function signOut(): Promise<void> {
  const supabase = await createClient()
  // An error can be ignored: the cookies are removed even if Supabase is down.
  await supabase.auth.signOut({ scope: 'local' })
}
