'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { ErrorNote } from './error-note'

/**
 * Says why someone is back at the Google button: "?signin=failed" or "?signin=expired" in the address.
 * CleanAddress then takes that out of the address, but the message stays.
 */
export function SignInNote() {
  const signin = useSearchParams().get('signin')
  const [reason, setReason] = useState(signin)
  if (signin && signin !== reason) setReason(signin) // remembered, because the address is about to lose it

  if (reason === 'failed') return <ErrorNote>Sign-in didn’t work. Try again.</ErrorNote>
  if (reason === 'expired') {
    return <ErrorNote>You were signed out. Sign in and your challenge will still be here.</ErrorNote>
  }
  return null
}
