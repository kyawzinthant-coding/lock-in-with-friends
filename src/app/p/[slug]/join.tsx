import { Header, StartLine } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import type { PactView } from '../../../lib/pact-view'
import { JoinForm } from './join-form'

/** Before the start, for someone who is signed in but has not joined. */
export function Join({ view, nickname }: { view: PactView; nickname: string }) {
  return (
    <>
      <Header title={view.goal} linkHome>
        <StartLine>{view.startLine}</StartLine>
      </Header>
      <JoinForm slug={view.slug} filled={nickname}>
        <JoinedList rows={view.rows} />
      </JoinForm>
    </>
  )
}
