import type { MemberRow } from '../lib/pact-view'
import { Name } from './name'

/** The names of everyone who joined, before there is a board. */
export function JoinedList({ rows }: { rows: MemberRow[] }) {
  if (rows.length === 0) return null // everyone has left again
  return (
    <section className="bg-white px-side pt-4 pb-5">
      <h2 className="font-display text-[1.375rem] leading-[1.15] font-normal">Joined</h2>
      <ul className="grid gap-2 pt-3">
        {rows.map((row) => (
          <li key={row.id}>
            <Name name={row.nickname} isYou={row.isYou} />
          </li>
        ))}
      </ul>
    </section>
  )
}
