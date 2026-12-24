'use client'

import { useState, useTransition } from 'react'
import { NotSaved } from '../../../components/error-note'
import { QuietButton } from '../../../components/quiet'
import { ShareButton } from '../../../components/share-button'
import { YouPanel } from '../../../components/you-panel'
import type { MemberRow, PactView } from '../../../lib/pact-view'
import { leavePact, type ActionResult } from '../../actions'
import { useShowNewState } from './use-show-new-state'

type Props = { view: PactView; you: MemberRow; inviteText: string }

/** "Leave this challenge" and your panel. One component, because a failed leave shows in the panel. */
export function WaitingActions({ view, you, inviteText }: Props) {
  const { slug } = view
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
      <div className="px-side py-0.5">
        <QuietButton type="button" onClick={leave} aria-disabled={leaving}>
          {leaving ? 'Leaving…' : 'Leave this challenge'}
        </QuietButton>
      </div>
      <YouPanel view={view} you={you} low>
        {notSaved && <NotSaved />}
        <ShareButton path={`/p/${slug}`} text={inviteText}>
          Invite friends
        </ShareButton>
      </YouPanel>
    </>
  )
}
