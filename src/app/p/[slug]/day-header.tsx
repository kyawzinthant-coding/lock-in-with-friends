import { DayNumber } from '../../../components/day-number'
import { Header } from '../../../components/header'
import { PACT_DAYS } from '../../../lib/pact-rules'
import type { PactView } from '../../../lib/pact-view'

type Props = { view: PactView; hit?: boolean; children?: React.ReactNode }

/** The goal and "Day 12 of 30", while the pact is running. A stamp goes in as "children". */
export function DayHeader({ view, hit, children }: Props) {
  return (
    <Header title={view.goal} linkHome>
      {/* "day" is only null before the start and after the end. */}
      <DayNumber before="Day" number={view.day!} after={`of ${PACT_DAYS}`} hit={hit}>
        {children}
      </DayNumber>
    </Header>
  )
}
