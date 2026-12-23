import { Header, StartLine } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import type { PactView } from '../../../lib/pact-view'
import { JoinForm } from './join-form'

/** Before the start, for someone who is signed in but has not joined. */
export function Join({ view, firstName }: { view: PactView; firstName: string }) {
  return (
    <>
      <Header title={view.goal}>
        <StartLine>{view.startLine}</StartLine>
      </Header>
      <JoinForm slug={view.slug} firstName={firstName}>
        <JoinedList rows={view.rows} />
      </JoinForm>
    </>
  )
}
