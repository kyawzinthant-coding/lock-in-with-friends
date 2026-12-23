import { needsTallLines } from '../lib/goal-size'
import type { MemberRow } from '../lib/pact-view'

/** The names of everyone who joined, before there is a board. */
export function JoinedList({ rows }: { rows: MemberRow[] }) {
  if (rows.length === 0) return null // everyone has left again
  return (
    <section className="px-5 pt-4 pb-5">
      <h2 className="pb-1 text-label text-muted">Joined</h2>
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="flex min-h-12 items-center border-t border-line py-2">
            <p
              className={`min-w-0 text-name font-bold wrap-anywhere ${
                needsTallLines(row.nickname) ? 'leading-normal' : 'leading-[1.3]'
              }`}
            >
              <bdi>{row.nickname}</bdi> {row.isYou && <YouTag />}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function YouTag() {
  return (
    <span className="ml-1 inline-block rounded-tag bg-ink px-2 py-px align-[1px] text-label leading-[1.4] font-semibold text-white">
      You
    </span>
  )
}
