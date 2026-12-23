'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ErrorNote } from './error-note'

/**
 * Says why someone is back at the Google button: "?signin=failed" or "?signin=expired" in the address.
 * Then it takes that out of the address, so a copied link, a reload or Back does not show it again.
 */
export function SignInNote() {
  const signin = useSearchParams().get('signin')
  const [reason, setReason] = useState(signin)
  if (signin && signin !== reason) setReason(signin) // remembered, because the address is about to lose it

  useEffect(() => {
    if (!signin) return
    // The timeout lets Next.js start first. Before that, it does not notice the change, and Back stops working.
    const timer = window.setTimeout(() => {
      const address = new URL(window.location.href)
      address.searchParams.delete('signin')
      window.history.replaceState(null, '', address)
    })
    return () => window.clearTimeout(timer)
  }, [signin])

  if (reason === 'failed') return <ErrorNote>Sign-in didn’t work. Try again.</ErrorNote>
  if (reason === 'expired') {
    return <ErrorNote>You were signed out. Sign in and your pact will still be here.</ErrorNote>
  }
  return null
}
