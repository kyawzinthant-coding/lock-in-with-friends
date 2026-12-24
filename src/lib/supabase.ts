import 'server-only' // the build fails if browser code ever imports this file
import { createServerClient, type CookieMethodsServer } from '@supabase/ssr'
import { isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

// For database calls, in milliseconds. Without it, people would wait for as long as Supabase does not answer.
export const TIME_LIMIT = 8000

/** A Supabase client that keeps the session in these cookies. Make a new one for every request. */
export function connect(cookies: CookieMethodsServer) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, NODE_ENV } = process.env
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not set. See .env.example.')
  }
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies,
    // httpOnly hides the session from scripts in the browser. Only our server needs it.
    cookieOptions: { httpOnly: true, secure: NODE_ENV === 'production' },
  })
}

/** The client for pages, server actions and route handlers. */
export async function createClient() {
  const store = await cookies()
  return connect({
    getAll: () => store.getAll(),
    setAll(changes) {
      try {
        for (const { name, value, options } of changes) store.set(name, value, options)
      } catch {
        // Next.js does not let a page set cookies. That is fine, because src/proxy.ts runs first and does it.
      }
    },
  })
}

/** What the sign-in says about the person, or null if signed out. Throws if Supabase is down. */
export async function getClaims(supabase: SupabaseClient) {
  // supabase-js keeps retrying a refresh for 25 seconds. That is too long to look at an empty page.
  let timer: NodeJS.Timeout | undefined
  const tooSlow = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Supabase took too long to refresh a sign-in')), 5000)
  })
  const { data, error } = await Promise.race([supabase.auth.getClaims(), tooSlow])
  clearTimeout(timer)

  // Any other error means the session is no longer valid, which is the same as signed out.
  if (isAuthRetryableFetchError(error)) throw error
  return data?.claims ?? null
}
