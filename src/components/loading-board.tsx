'use client'

import { useLinkStatus } from 'next/link'

/**
 * Goes inside a <Link> to a pact. Covers the screen while the pact loads, but only after half a second.
 * A loading.tsx would show at once on every load, and a wrong link would no longer answer with "404".
 */
export function LoadingBoard() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <div
      className="fixed inset-0 z-2 mx-auto max-w-column animate-late cursor-default bg-white"
      onClick={(event) => event.preventDefault()} // it is inside the link, so a tap would start loading again
    >
      <div className="bg-yellow px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-5">
        <p className="text-sm leading-[1.4] font-semibold">Lock in with friends</p>
        <div className="mt-1 h-10 w-45 rounded-tag bg-[#e9bd2f]" />
        <div className="mt-9 h-35 w-37.5 rounded-tag bg-[#e9bd2f]" />
      </div>
      <div className="px-5 pt-3">
        <p role="status" className="text-status text-muted">
          Loading the board
        </p>
        <div className="mt-2">
          <Row name="w-22.5" />
          <Row name="w-15" />
          <Row name="w-20" />
        </div>
      </div>
    </div>
  )
}

function Row({ name }: { name: string }) {
  return (
    <div className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t border-line py-2">
      <div className={`h-5 rounded-tag bg-gray ${name}`} />
      <div className="h-8 w-10 rounded-tag bg-gray" />
      <div className="h-5 w-19 rounded-tag bg-gray" />
    </div>
  )
}
