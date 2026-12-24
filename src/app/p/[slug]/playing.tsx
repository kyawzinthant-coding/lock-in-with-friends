'use client'

import { useState, useTransition } from 'react'
import { Board } from '../../../components/board'
import { BottomBar } from '../../../components/bottom-bar'
import { Button } from '../../../components/button'
import { DareBand } from '../../../components/dare-band'
import { ErrorNote, NotSaved } from '../../../components/error-note'
import { CheckIcon } from '../../../components/icons'
import { ShareButton, useHasShareSheet } from '../../../components/share-button'
import { Stamp } from '../../../components/stamp'
import { shareText, type MemberRow, type PactView } from '../../../lib/pact-view'
import { checkIn, type ActionResult } from '../../actions'
import { DayHeader } from './day-header'
import { useShowNewState } from './use-show-new-state'

/**
 * The board of a running pact, for its members. "Done" always comes from "you", which the server read
 * from the database. The browser only remembers the last tap, for the animation and the messages.
 */
export function Playing({ view, you }: { view: PactView; you: MemberRow }) {
  const { slug, today } = view
  const showNewState = useShowNewState(slug)
  // "saving" stays true until the page has changed too, so the button never comes back for a moment.
  const [saving, startSaving] = useTransition()
  const [lastTap, setLastTap] = useState<{ day: string; problem?: 'failed' | 'new_day' } | null>(null)

  const isDone = you.status === 'done'
  const tappedToday = lastTap?.day === today
  const justSaved = isDone && tappedToday && !lastTap.problem
  // It may have been saved after all, or be about yesterday. Then the message goes away.
  const failed = you.status === 'not-yet' && tappedToday && lastTap.problem === 'failed'
  const tooLate = !tappedToday && lastTap?.problem === 'new_day'

  function save() {
    if (saving || isDone) return // a double tap
    setLastTap({ day: today })
    startSaving(async () => {
      const result = await checkIn(slug, today).catch(
        (): ActionResult => ({ ok: false, errors: ['failed'] }), // the connection dropped
      )
      if (result.ok) return // the answer brought the new page along

      const [error] = result.errors
      if (error === 'failed' || error === 'new_day') setLastTap({ day: today, problem: error })
      else await showNewState(error)
    })
  }

  return (
    <>
      <DayHeader view={view} hit={justSaved}>
        <StatusStamp status={you.status} landing={justSaved} />
      </DayHeader>
      <Board rows={view.rows} />
      <DareBand {...view.dareBand} />
      <BottomBar>
        {failed && <NotSaved />}
        {tooLate && <NewDay savedYesterday={view.savedYesterday} />}
        {you.lastChance && (
          <p className="text-status leading-[1.35] font-semibold text-red">One more miss and you’re out</p>
        )}
        {you.status === 'out' ? (
          <OutButtons view={view} />
        ) : (
          <>
            {/* One button for every state, so it keeps the keyboard focus. */}
            <Button type="button" look={isDone ? 'done' : 'main'} saving={saving} onClick={save}>
              {isDone ? <DoneToday /> : failed ? 'Try again' : 'I did it today'}
            </Button>
            <Nudge view={view} />
          </>
        )}
        <span role="status" className="sr-only">
          {justSaved && 'Your check-in is saved.'}
        </span>
      </BottomBar>
    </>
  )
}

function StatusStamp({ status, landing }: { status: MemberRow['status']; landing: boolean }) {
  if (status === 'out') return <Stamp look="out">Out</Stamp>
  if (status === 'done') {
    return (
      <Stamp look="done" landing={landing}>
        Done
      </Stamp>
    )
  }
  return (
    <Stamp look="empty">
      Not yet <br />
      today
    </Stamp>
  )
}

function DoneToday() {
  return (
    <>
      <CheckIcon /> Done today
    </>
  )
}

/** After a tap that came past midnight. Nothing was saved for the day that was on the screen. */
function NewDay({ savedYesterday }: { savedYesterday: boolean }) {
  return (
    <ErrorNote>
      <b>{savedYesterday ? 'Yesterday is saved.' : 'Too late for yesterday.'}</b> It’s a new day now.
    </ErrorNote>
  )
}

function OutButtons({ view }: { view: PactView }) {
  const hasShareSheet = useHasShareSheet()
  return (
    <>
      <p className="text-status leading-[1.35]">You can watch, but not check in.</p>
      <ShareButton path={`/p/${view.slug}`} text={shareText('out', view)}>
        Share the bad news
      </ShareButton>
      {/* Without a share sheet, both buttons would be the same "Copy link". */}
      {hasShareSheet && <Nudge view={view} />}
    </>
  )
}

function Nudge({ view }: { view: PactView }) {
  return (
    <ShareButton look="second" path={`/p/${view.slug}`} text={shareText('nudge', view)}>
      Nudge the group
    </ShareButton>
  )
}
