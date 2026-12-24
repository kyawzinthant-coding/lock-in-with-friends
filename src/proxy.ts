import { NextResponse, type NextRequest } from 'next/server'
import { connect, getClaims } from './lib/supabase'

// Runs before every page. A sign-in must be refreshed every hour, and pages cannot save the new cookies,
// so it happens here. It never redirects anyone.
export async function proxy(request: NextRequest) {
  // Next.js answers a broken code such as "/p/%zz" with a bare "Internal Server Error". Show "No challenge here".
  if (!canDecode(request.nextUrl.pathname)) return NextResponse.rewrite(new URL('/no-such-page', request.url))

  let response = NextResponse.next()
  try {
    const supabase = connect({
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        for (const { name, value } of changes) request.cookies.set(name, value) // for the page about to run
        response = NextResponse.next({ request })
        for (const { name, value, options } of changes) response.cookies.set(name, value, options) // for the browser
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value) // "do not cache"
      },
    })
    await getClaims(supabase) // refreshes the session if it is about to expire
  } catch (error) {
    // Supabase is down or not set up. Pages that need it show their own error, and the others still work.
    console.error('Could not check the sign-in:', error)
  }
  return response
}

function canDecode(path: string) {
  try {
    decodeURIComponent(path)
    return true
  } catch {
    return false
  }
}

// Not for files, and not for the end of a sign-in, which sets its own cookies.
export const config = { matcher: '/((?!_next/|auth/callback|.*\\.).*)' }
