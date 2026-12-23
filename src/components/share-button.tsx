'use client'

import { useState, useSyncExternalStore } from 'react'
import { Button } from './button'
import { CopyLink } from './copy-link'

type Props = { path: string; text: string; look?: 'main' | 'second'; children: React.ReactNode }

/** Opens the phone's share sheet with the text and the link. Browsers without one get "Copy link". */
export function ShareButton({ path, text, look, children }: Props) {
  const [refused, setRefused] = useState(false)
  const hasShareSheet = useHasShareSheet()

  async function share() {
    try {
      // Built from the path and not from the address bar, which can have more in it.
      await navigator.share({ text, url: new URL(path, window.location.origin).href })
    } catch (error) {
      // AbortError: the person closed the sheet. InvalidStateError: it is already open, after a double tap.
      const { name } = error as DOMException
      if (name !== 'AbortError' && name !== 'InvalidStateError') setRefused(true)
    }
  }

  if (!hasShareSheet || refused) return <CopyLink path={path} look={look} />
  return (
    <Button type="button" look={look} onClick={share}>
      {children}
    </Button>
  )
}

/** The server cannot know, so it draws the share button, and the browser corrects that if needed. */
export function useHasShareSheet() {
  return useSyncExternalStore(neverChanges, () => 'share' in navigator, () => true)
}

const neverChanges = () => () => {}
