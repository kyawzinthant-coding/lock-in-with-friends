'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { bangkokDay } from '../lib/start-dates'

const MINUTE = 60 * 1000

/**
 * Loads the page's data again when someone comes back to a tab they left open, and after midnight in
 * Bangkok if the page stays on the screen. It shows nothing.
 */
export function RefreshOnReturn() {
  const router = useRouter()

  useEffect(() => {
    let cancel = () => {}

    // Runs when the page is shown, when it is hidden, and when the phone is back online.
    function startOver() {
      cancel()
      // If router.refresh() cannot connect, the browser's own error page replaces the app. So wait until it can.
      if (document.visibilityState === 'visible') cancel = onceAppAnswers(() => router.refresh())
    }

    // One minute late, because a phone's clock can be a bit fast, and then the server is still on the old day.
    const today = () => bangkokDay(new Date(Date.now() - MINUTE))
    let day = today()
    const clock = window.setInterval(() => {
      if (today() === day) return
      day = today()
      startOver()
    }, MINUTE)

    document.addEventListener('visibilitychange', startOver)
    window.addEventListener('online', startOver)
    return () => {
      cancel()
      window.clearInterval(clock)
      document.removeEventListener('visibilitychange', startOver)
      window.removeEventListener('online', startOver)
    }
  }, [router])

  return null
}

/** Asks our app for an answer until one comes, then calls "then" once. Returns a function that cancels it. */
function onceAppAnswers(then: () => void) {
  let cancelled = false
  let request: AbortController
  let timer: number // first the time limit of a check, then the wait before the next one

  async function check() {
    request = new AbortController()
    timer = window.setTimeout(() => request.abort(), 5000)
    const answered = await appAnswers(request.signal)
    window.clearTimeout(timer)

    if (cancelled) return // also when the answer arrived just before. A timeout does not end up here
    if (answered) then()
    else timer = window.setTimeout(check, 3000)
  }

  check()
  return () => {
    cancelled = true
    window.clearTimeout(timer)
    request.abort()
  }
}

// Asks for the manifest: a fixed file, so this never touches Supabase or the sign-in (see src/proxy.ts).
async function appAnswers(signal: AbortSignal) {
  try {
    const response = await fetch('/manifest.webmanifest', { method: 'HEAD', cache: 'no-store', signal })
    // A Wi-Fi login page can answer any address with "200 OK", but not with this type.
    return response.ok && !!response.headers.get('content-type')?.startsWith('application/manifest+json')
  } catch {
    return false // no connection, too slow, or cancelled
  }
}
