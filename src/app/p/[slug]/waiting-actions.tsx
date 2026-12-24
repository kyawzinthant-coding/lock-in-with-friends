'use client'

import { useState, useTransition } from 'react'
import { BottomBar } from '../../../components/bottom-bar'
import { NotSaved } from '../../../components/error-note'
import { QuietButton } from '../../../components/quiet'
import { ShareButton } from '../../../components/share-button'
import { leavePact, type ActionResult } from '../../actions'
import { useShowNewState } from './use-show-new-state'

/** "Leave this challenge" and "Invite friends". One component, because a failed leave shows in the bottom bar. */
export function WaitingActions({ slug, inviteText }: { slug: string; inviteText: string }) {
  const showNewState = useShowNewState(slug)
  const [leaving, startLeaving] = useTransition()
  const [notSaved, setNotSaved] = useState(false)

  // One tap leaves, as in the mockup. The page then shows the join screen, so a mistake is one tap to undo.
  function leave() {
    if (leaving) return // a double tap
    setNotSaved(false)
    startLeaving(async () => {
      const result = await leavePact(slug).catch(
        (): ActionResult => ({ ok: false, errors: ['failed'] }), // the connection dropped
      )
      if (result.ok) return // the answer brought the new page along
      const [error] = result.errors
      if (error === 'failed') setNotSaved(true)
      else await showNewState(error)
    })
  }

  return (
    <>
      <div className="px-5 py-1">
        <QuietButton type="button" onClick={leave} aria-disabled={leaving}>
          {leaving ? 'Leaving…' : 'Leave this challenge'}
        </QuietButton>
      </div>
      <BottomBar>
        {notSaved && <NotSaved />}
        <ShareButton path={`/p/${slug}`} text={inviteText}>
          Invite friends
        </ShareButton>
      </BottomBar>
    </>
  )
}
