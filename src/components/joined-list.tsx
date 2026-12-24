import type { MemberRow } from '../lib/pact-view'
import { moodOf } from '../lib/status'
import { Crew } from './crew'
import { Name } from './name'

type Props = {
  title: string
  rows: MemberRow[]
  underForm?: boolean // the white of the form goes on, so there is no space above the title
}

/** Friends who joined, before there is a board: small, with only their names. */
export function JoinedList({ title, rows, underForm }: Props) {
  if (rows.length === 0) return null
  return (
    <section className={`bg-white px-side pb-5 ${underForm ? '' : 'pt-4'}`}>
      <h2 className="font-display text-[1.375rem] leading-[1.15] font-normal">{title}</h2>
      <ul aria-label={title} className="grid grid-cols-4 gap-x-2 gap-y-3.5 pt-3 text-center">
        {rows.map((row) => (
          <li key={row.id} className="min-w-0">
            <Crew place={row.place} mood={moodOf(row)} className="mx-auto mb-1 w-14" />
            <Name name={row.nickname} size="list" />
          </li>
        ))}
      </ul>
    </section>
  )
}
