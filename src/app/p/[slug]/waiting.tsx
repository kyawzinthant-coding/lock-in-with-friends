import { Lineup, Shelf } from '../../../components/board'
import { DareBand } from '../../../components/dare-band'
import { DayLine, Header } from '../../../components/header'
import { Message } from '../../../components/message'
import { shareText, type MemberRow, type PactView } from '../../../lib/pact-view'
import { WaitingActions } from './waiting-actions'

/** Before the start, for members. Your friends are on the shelf, and you are in the panel. */
export function Waiting({ view, you }: { view: PactView; you: MemberRow }) {
  const friends = view.rows.filter((row) => !row.isYou)
  return (
    <>
      <Header title={view.goal} look="goal" linkHome>
        <DayLine>{view.startLine}</DayLine>
      </Header>
      {friends.length > 0 ? (
        <Shelf rows={friends} label="Joined" />
      ) : (
        <>
          <Lineup crew={[1, 2].map((place) => ({ place, mood: 'spot' }))} />
          <Message title="Only you so far">
            <p>A challenge needs 2 people. If nobody joins before {view.startDay}, it won’t start.</p>
          </Message>
        </>
      )}
      <DareBand {...view.dareBand} />
      <WaitingActions view={view} you={you} inviteText={shareText('invite', view)} />
    </>
  )
}
