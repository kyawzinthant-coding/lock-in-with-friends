import { DareBand } from '../../../components/dare-band'
import { Header, StartLine } from '../../../components/header'
import { JoinedList } from '../../../components/joined-list'
import type { PactView } from '../../../lib/pact-view'

/** A plain placeholder for pacts that are running or over. The real board replaces it. */
export function Started({ view }: { view: PactView }) {
  return (
    <>
      <Header title={view.goal}>
        <StartLine>
          <bdi>{view.result?.headline ?? view.startLine}</bdi>
        </StartLine>
      </Header>
      <JoinedList rows={view.rows} />
      <DareBand {...view.dareBand} />
    </>
  )
}
