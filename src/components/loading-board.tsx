'use client'

import { useLinkStatus } from 'next/link'
import { Lineup } from './board'

/**
 * Goes inside a <Link> to a pact. Covers the screen while the pact loads, but only after half a second.
 * A loading.tsx would show at once on every load, and a wrong link would no longer answer with "404".
 */
export function LoadingBoard() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <div
      data-color="sky"
      className="fixed inset-0 z-3 animate-late cursor-default bg-page"
      onClick={(event) => event.preventDefault()} // it is inside the link, so a tap would start loading again
    >
      <div className="mx-auto max-w-column">
        <div className="px-side pt-[calc(18px+env(safe-area-inset-top))] short:pt-[calc(12px+env(safe-area-inset-top))]">
          <p className="font-display leading-none font-normal">Lock in with friends</p>
          <div className="mt-3.5 h-8.5 w-50 rounded-lg bg-ink/12" />
          <div className="mt-2.5 h-4.5 w-30 rounded-lg bg-ink/12" />
        </div>
        <Lineup crew={[0, 1, 2].map((place) => ({ place, mood: 'spot' }))} />
        <div className="bg-white px-side pt-4.5 pb-5.5 text-lead">
          <p role="status">Loading the board</p>
        </div>
      </div>
    </div>
  )
}
