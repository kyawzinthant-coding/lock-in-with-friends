import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { safePath } from '../../../lib/safe-path'
import { createClient } from '../../../lib/supabase'

// Google and Supabase send people here with a code. If they cancelled, there is no code.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const next = safePath(searchParams.get('next'))
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    // Swaps the code for a session. It only works with the secret that signIn saved in this browser.
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    // A path without a domain keeps people on the site they are already on, also behind Vercel.
    if (!error) redirect(next)
  }
  redirect(`${next}${next.includes('?') ? '&' : '?'}signin=failed`)
}
