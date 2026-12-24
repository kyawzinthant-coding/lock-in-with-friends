'use client'

import { useState, useTransition } from 'react'
import { Board } from '../../../components/board'
import { Note } from '../../../components/bottom-bar'
import { Button } from '../../../components/button'
import { DareBand } from '../../../components/dare-band'
import { ErrorNote, NotSaved } from '../../../components/error-note'
import { CheckIcon } from '../../../components/icons'
import { Screen } from '../../../components/screen'
import { ShareButton, useHasShareSheet } from '../../../components/share-button'
import { Tag } from '../../../components/tag'
import { YouPanel } from '../../../components/you-panel'
import { shareText, type MemberRow, type PactView } from '../../../lib/pact-view'
import { pageColor } from '../../../lib/status'
import { checkIn, type ActionResult } from '../../actions'
import { DayHeader } from './day-header'
import { useCheckInMoment } from './use-check-in-moment'
import { useShowNewState } from './use-show-new-state'

/**
 * The board of a running pact, for its members. "Done" always comes from "you", which the server read
 * from the database. The browser only remembers the last tap, for the animation and the messages.
 */
export function Playing({ view, you }: { view: PactView; you: MemberRow }) {
  const { slug, today } = view
  const showNewState = useShowNewState(slug)
  const hasShareSheet = useHasShareSheet()
  // "sending" stays true until the page has changed too, so the button never comes back for a moment.
  const [sending, startSending] = useTransition()
  const [lastTap, setLastTap] = useState<{ day: string; problem?: 'failed' | 'new_day' } | null>(null)

  const tappedToday = lastTap?.day === today
  const justSaved = you.status === 'done' && tappedToday && !lastTap.problem
  // It may have been saved after all, or be about yesterday. Then the message goes away.
  const failed = you.status === 'not-yet' && tappedToday && lastTap.problem === 'failed'
  const tooLate = !tappedToday && lastTap?.problem === 'new_day'

  const moment = useCheckInMoment(justSaved)
  // While you are in the air, the words are still the ones from before the check-in.
  const shown: MemberRow = moment.isInAir ? { ...you, status: 'not-yet', checkIns: you.checkIns - 1 } : you
  const isDone = shown.status === 'done'
  const isOut = you.status === 'out'
  const saving = sending || moment.isInAir

  function save() {
    if (saving || isDone) return // a double tap
    setLastTap({ day: today })
    moment.reset()
    startSending(async () => {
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
    // The page stays sky until the yellow has spread over all of it.
    <Screen color={moment.isPlaying ? 'sky' : pageColor(view)} flood={moment.landing?.page}>
      <DayHeader view={view} />
      <Board rows={view.rows.filter((row) => !row.isYou)} hop={moment.landing !== null} />
      <DareBand {...view.dareBand} />
      <YouPanel
        view={view}
        you={shown}
        pair={!isOut || hasShareSheet}
        moment={{
          figure: moment.figure,
          mood: moment.isHappy ? 'done' : undefined,
          jumping: moment.isPlaying,
          flood: moment.landing?.panel ?? null,
        }}
      >
        {failed && <NotSaved />}
        {tooLate && <NewDay savedYesterday={view.savedYesterday} />}
        {isOut ? (
          <>
            {you.owesDare && (
              <Note>
                <Tag tilted>You owe the dare</Tag>
              </Note>
            )}
            <Note>You can watch, but not check in.</Note>
            <ShareButton path={`/p/${slug}`} text={shareText('out', view)}>
              Share the bad news
            </ShareButton>
          </>
        ) : (
          // One button for every state, so it keeps the keyboard focus.
          <Button type="button" look={isDone ? 'done' : 'main'} saving={saving} onClick={save}>
            {isDone ? <DoneToday /> : failed ? 'Try again' : 'I did it today'}
          </Button>
        )}
        {/* Without a share sheet, both buttons of someone who is out would be the same "Copy link". */}
        {(!isOut || hasShareSheet) && (
          <ShareButton look="second" path={`/p/${slug}`} text={shareText('nudge', view)}>
            Nudge the group
          </ShareButton>
        )}
        <span role="status" className="sr-only">
          {justSaved && isDone && 'Your check-in is saved.'}
        </span>
      </YouPanel>
    </Screen>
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
