import { Crew } from '../../../components/crew'
import { DareBand } from '../../../components/dare-band'
import { DayLine, Header } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import type { PactView } from '../../../lib/pact-view'
import { JoinForm } from './join-form'

/** Before the start, for someone who is signed in but has not joined. */
export function Join({ view, nickname }: { view: PactView; nickname: string }) {
  return (
    <>
      <Header title={view.goal} look="goal" linkHome>
        <DayLine>{view.startLine}</DayLine>
      </Header>
      <JoinForm
        slug={view.slug}
        filled={nickname}
        // The place you get if nobody joins before you.
        character={<Crew place={view.rows.length} mood="joined" />}
      >
        <DareBand {...view.dareBand} />
        <JoinedList title="Joined" rows={view.rows} />
      </JoinForm>
    </>
  )
}
