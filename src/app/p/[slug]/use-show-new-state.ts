import { useRouter } from 'next/navigation'
import { startTransition } from 'react'
import type { ActionError } from '../../actions'
import { signOut } from '../../auth/actions'

/**
 * For errors that mean this screen is out of date, such as "full", "closed" or "not_signed_in".
 * Loads the pact again, and the page then picks the right screen.
 * After "not_signed_in", "typed" goes into the address, so it is still there after signing in again.
 */
export function useShowNewState(slug: string) {
  const router = useRouter()

  return async (error: ActionError, typed: Record<string, string> = {}) => {
    if (error === 'not_signed_in') {
      // Supabase can refuse a sign-in that still looks fine to our app. Until it is really gone,
      // the page would show this same screen again.
      await signOut().catch(() => {})
      startTransition(() => router.replace(`/p/${slug}?${new URLSearchParams({ ...typed, signin: 'expired' })}`))
    } else {
      startTransition(() => router.refresh())
    }
  }
}
