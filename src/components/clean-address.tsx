'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Takes a part such as "?signin=failed" out of the address once the page has read it, so a copied link,
 * a reload or Back does not bring it back. It shows nothing.
 */
export function CleanAddress({ part }: { part: 'signin' | 'nickname' }) {
  const isThere = useSearchParams().has(part)

  useEffect(() => {
    if (!isThere) return
    // The timeout lets Next.js start first. Before that, it does not notice the change, and Back stops working.
    const timer = window.setTimeout(() => {
      const address = new URL(window.location.href)
      address.searchParams.delete(part)
      window.history.replaceState(null, '', address)
    })
    return () => window.clearTimeout(timer)
  }, [isThere, part])

  return null
}
