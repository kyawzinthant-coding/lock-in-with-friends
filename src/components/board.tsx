import { needsTallLines } from '../lib/goal-size'
import { MAX_MISSES } from '../lib/pact-rules'
import type { MemberRow } from '../lib/pact-view'
import { memberStatus } from '../lib/status'
import { Count } from './count'
import { YouTag } from './joined-list'
import { StatusLine } from './status-line'

const columns = 'grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4'

/** The scoreboard: who is in, how many days they checked in, and their misses. */
export function Board({ rows }: { rows: MemberRow[] }) {
  return (
    <section aria-label="Scoreboard" className="px-5 pt-3">
      {/* Hidden from screen readers, because every row says "check-ins" and "misses" itself. */}
      <div aria-hidden="true" className={`${columns} pb-1 text-label text-muted`}>
        <span />
        <span>Check-ins</span>
        <span className="w-[76px]">Misses</span>
      </div>
      <ul>
        {rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
    </section>
  )
}

function Row({ row }: { row: MemberRow }) {
  const isOut = row.status === 'out'
  const color = isOut ? 'text-muted' : 'text-ink'
  const lines = needsTallLines(row.nickname) ? 'leading-normal' : 'leading-[1.3]'
  return (
    <li className={`${columns} min-h-16 items-center border-t border-line pt-2 ${isOut ? 'pb-3' : 'pb-2'}`}>
      <div>
        <p className={`text-name font-bold wrap-anywhere ${lines} ${color}`}>
          <bdi>{row.nickname}</bdi> {row.isYou && <YouTag />}
        </p>
        <StatusLine status={memberStatus(row)} />
      </div>
      <p className={color}>
        <Count>{row.checkIns}</Count>
        <span className="sr-only">{row.checkIns === 1 ? ' check-in' : ' check-ins'}</span>
      </p>
      <Misses count={row.misses} />
      {row.lastChance && (
        <p className="col-span-full text-status leading-[1.3] font-semibold text-red">One more miss and you’re out</p>
      )}
      {row.owesDare && (
        <p className="col-span-full">
          <span className="mt-1 inline-block -rotate-3 rounded-tag border-2 border-red px-2 py-[3px] font-display leading-[1.1] font-extrabold text-red">
            {row.isYou ? 'You owe the dare' : 'Owes the dare'}
          </span>
        </p>
      )}
    </li>
  )
}

// Three X outlines that fill in red, left to right.
function Misses({ count }: { count: number }) {
  return (
    <span role="img" aria-label={count === 1 ? '1 miss' : `${count} misses`} className="flex gap-[5px]">
      {Array.from({ length: MAX_MISSES }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          strokeWidth="1.75"
          strokeLinejoin="round"
          className={`size-[22px] ${i < count ? 'fill-red stroke-red' : 'fill-none stroke-empty'}`}
        >
          <path d="M6 2l6 6 6-6 4 4-6 6 6 6-4 4-6-6-6 6-4-4 6-6-6-6z" />
        </svg>
      ))}
    </span>
  )
}
