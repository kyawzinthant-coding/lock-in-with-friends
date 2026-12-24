import { DareBand } from '../../../components/dare-band'
import { DayLine, Header } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import { Message } from '../../../components/message'
import { shareText, type PactView } from '../../../lib/pact-view'
import { WaitingActions } from './waiting-actions'

/** Before the start, for members. */
export function Waiting({ view }: { view: PactView }) {
  return (
    <>
      <Header title={view.goal} look="goal" linkHome>
        <DayLine>{view.startLine}</DayLine>
        {view.daysToStart !== 1 && <p className="mt-2 mb-4 text-lead">You’re in</p>}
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
