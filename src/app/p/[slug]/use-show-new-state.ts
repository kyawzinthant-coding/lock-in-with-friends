import { useRouter } from 'next/navigation'
import { startTransition } from 'react'
import type { ActionError } from '../../actions'
import { signOut } from '../../auth/actions'

/**
 * For errors that mean this screen is out of date, such as "full", "closed" or "not_signed_in".
 * Loads the pact again, and the page then picks the right screen.
 */
export function useShowNewState(slug: string) {
  const router = useRouter()

  return async (error: ActionError) => {
    if (error === 'not_signed_in') {
      // Supabase can refuse a sign-in that still looks fine to our app. Until it is really gone,
      // the page would show this same screen again.
      await signOut().catch(() => {})
      startTransition(() => router.replace(`/p/${slug}?signin=expired`))
    } else {
      startTransition(() => router.refresh())
    }
  }
}
