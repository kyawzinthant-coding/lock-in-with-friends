'use client'

import { useRef, useState } from 'react'
import { Button } from './button'

/** Copies the full address of a path on this site. */
export function CopyLink({ path, look }: { path: string; look?: 'main' | 'second' }) {
  const [copied, setCopied] = useState(false)
  const [linkToSelect, setLinkToSelect] = useState('') // only when copying does not work
  const timer = useRef(0)

  async function copy() {
    const link = new URL(path, window.location.origin).href
    try {
      // Some in-app browsers do not have navigator.clipboard at all. That ends up in "catch" too.
      await navigator.clipboard.writeText(link)
    } catch {
      setLinkToSelect(link)
      return
    }
    setLinkToSelect('')
    setCopied(true)
    window.clearTimeout(timer.current) // a second tap starts the 2 seconds again
    timer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <Button type="button" look={look} onClick={copy}>
        {copied ? 'Link copied' : 'Copy link'}
      </Button>
      {/* Always on the page, because screen readers only read out changes inside something they know. */}
      <span role="status" className="sr-only">
        {copied && 'Link copied'}
      </span>
      {/* A link with Burmese text can be very long, so this box scrolls instead of growing. */}
      {linkToSelect && (
        <p role="alert" className="col-span-full max-h-20 overflow-y-auto text-note wrap-anywhere select-all">
          {linkToSelect}
        </p>
      )}
    </>
  )
}
