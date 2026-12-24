import { Board } from '../../../components/board'
import { DareBand } from '../../../components/dare-band'
import { Header, StartLine } from '../../../components/header'
import type { PactView } from '../../../lib/pact-view'

/** A plain page for pacts that are over, the same for everyone. The real one replaces it. */
export function Finished({ view }: { view: PactView }) {
  return (
    <>
      <Header title={view.goal} linkHome>
        <StartLine>
          <bdi>{view.result?.headline}</bdi>
        </StartLine>
      </Header>
      <Board rows={view.rows} />
      <DareBand {...view.dareBand} />
    </>
  )
}
