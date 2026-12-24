import { DayLine, Header } from '../../../components/header'
import { PACT_DAYS } from '../../../lib/pact-rules'
import type { PactView } from '../../../lib/pact-view'

/** The goal and "Day 12 of 30", while the pact is running. */
export function DayHeader({ view }: { view: PactView }) {
  return (
    <Header title={view.goal} look="goal" linkHome>
      <DayLine>
        Day {view.day} of {PACT_DAYS}
      </DayLine>
    </Header>
  )
}
