import { DareBand } from '../../../components/dare-band'
import { DayNumber } from '../../../components/day-number'
import { Header } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import { Message } from '../../../components/message'
import { Stamp } from '../../../components/stamp'
import { shareText, type PactView } from '../../../lib/pact-view'
import { WaitingActions } from './waiting-actions'

/** Before the start, for members. */
export function Waiting({ view }: { view: PactView }) {
  return (
    <>
      <Header title={view.goal} linkHome>
        <Countdown view={view} />
      </Header>
      {view.rows.length === 1 && (
        <Message title="Only you so far">
          <p>A challenge needs 2 people. If nobody joins before {view.startDay}, it won’t start.</p>
        </Message>
      )}
      <JoinedList rows={view.rows} />
      <DareBand {...view.dareBand} />
      <WaitingActions slug={view.slug} inviteText={shareText('invite', view)} />
    </>
  )
}

function Countdown({ view: { daysToStart, startDay, startLine } }: { view: PactView }) {
  if (daysToStart === null || daysToStart === 1) {
    return (
      <p className="mt-4 font-display text-result leading-[0.9] font-extrabold tracking-[-0.01em] text-balance font-stretch-75%">
        {startLine}
      </p>
    )
  }
  return (
    <DayNumber before={`Starts ${startDay}, in`} number={daysToStart} after="days">
      <Stamp look="joined">You’re in</Stamp>
    </DayNumber>
  )
}
