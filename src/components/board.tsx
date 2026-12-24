import { MAX_MISSES } from '../lib/pact-rules'
import type { MemberRow } from '../lib/pact-view'
import { livesText, memberStatus, moodOf, type Mood } from '../lib/status'
import { Crew } from './crew'
import { Hearts, Lives } from './hearts'
import { Name } from './name'
import { StatusLine } from './status-line'
import { Tag } from './tag'

const CROWD = 7 // from this many people, everyone is small

type BoardProps = {
  rows: MemberRow[] // in the order of PactView.rows. For a member, without their own row: that one is in the panel
  label?: string // for screen readers: "Still in" or "Winners"
  hop?: boolean // everyone hops once. Only for the check-in moment
}

/** Everyone who is still in, or won, on the shelf. Everyone who is out is under "Game over". Either part can be missing. */
export function Board({ rows, label, hop }: BoardProps) {
  const standing = rows.filter((row) => row.status !== 'out')
  const out = rows.filter((row) => row.status === 'out')
  const isCrowd = standing.length >= CROWD
  return (
    <>
      {standing.length > 0 && <Shelf rows={standing} label={label} hop={hop} />}
      {out.length > 0 && <GameOver rows={out} crowd={isCrowd || out.length > 4} />}
    </>
  )
}

type ShelfProps = {
  rows: MemberRow[] // someone who is out can lie on it too, which the example on Home needs
  label?: string
  hop?: boolean
  checkIns?: boolean // false leaves out how often everyone checked in
}

/** Up to 6 people stand on a white shelf, with the words under their feet. A bigger group is a list on white. */
export function Shelf({ rows, label = 'Still in', hop, checkIns = true }: ShelfProps) {
  const parts = { hop, checkIns }
  if (rows.length >= CROWD) {
    return (
      // "grow" takes the spare height of a large screen, so there is never a gap under the list.
      <ul aria-label={label} className={`mt-4.5 grow content-start bg-white px-side pt-4 pb-4.5 ${crowdGrid}`}>
        {rows.map((row) => (
          <InCrowd key={row.id} row={row} {...parts} />
        ))}
      </ul>
    )
  }
  if (rows.length === 1) {
    return (
      <ul aria-label={label} className={shelf}>
        <Alone row={rows[0]} {...parts} />
      </ul>
    )
  }
  const layout = layoutFor(rows.length)
  const someoneIsOut = rows.some((row) => row.status === 'out')
  return (
    <ul aria-label={label} className={shelf}>
      {rows.map((row) => (
        <OnShelf key={row.id} row={row} layout={layout} someoneIsOut={someoneIsOut} {...parts} />
      ))}
    </ul>
  )
}

const shelf = 'mt-auto flex flex-wrap pt-0.5 short:pt-1'

type Layout = keyof typeof layouts
const layouts = {
  two: { item: 'basis-1/2', figure: 'max-w-32 medium:max-w-28 short:max-w-22' },
  three: { item: 'basis-1/3', figure: 'max-w-29 short:max-w-20' },
  six: { item: 'basis-1/6', figure: 'max-w-29 short:max-w-20' },
}
const layoutFor = (count: number): Layout => (count === 2 || count === 4 ? 'two' : 'three')
const shelfItem = 'flex min-w-0 flex-[1_0_auto] flex-col text-center'
const shelfFigure = 'mx-auto w-full px-1 pt-3.5 short:pt-2'

type PersonProps = { row: MemberRow; hop?: boolean; checkIns: boolean }

function OnShelf({ row, layout, someoneIsOut, hop, checkIns }: PersonProps & { layout: Layout; someoneIsOut: boolean }) {
  const { item, figure } = layouts[layout]
  // Someone who lies down is wider, so then everyone gets a bit smaller and stands at the same height.
  const size = someoneIsOut ? 'flex h-31.5 max-w-26 items-end short:h-24.5 short:max-w-20' : figure
  const small = 'text-sm small:text-label'
  return (
    <li className={`${shelfItem} ${item}`}>
      <Figure row={row} hop={hop} className={`${shelfFigure} ${size}`} />
      <div className="flex flex-1 flex-col items-center gap-px bg-white px-1 pt-[7px] pb-2.5 short:pt-1.5 short:pb-[9px]">
        <Name name={row.nickname} isYou={row.isYou} />
        <StatusLine status={shelfStatus(row)} tight={layout === 'three'} />
        {row.status !== 'joined' && (
          <Lives
            lives={row.lives}
            className={`mt-0.5 mb-px justify-center font-bold ${small} ${layout === 'three' ? 'flex-col' : ''}`}
          />
        )}
        {row.status === 'out' && <p className={small}>Out on day {row.outOnDay}</p>}
        {row.status !== 'joined' && checkIns && <CheckIns count={row.checkIns} className={small} />}
      </div>
    </li>
  )
}

/** One person: big, with the words beside them. */
function Alone({ row, hop, checkIns }: PersonProps) {
  return (
    <li className="flex w-full items-end justify-between gap-3 border-b-8 border-white pr-side pl-[calc(var(--side)+4px)]">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[3px] self-center pt-3.5 pb-3">
        <Name name={row.nickname} isYou={row.isYou} size="solo" />
        <StatusLine status={shelfStatus(row)} size="solo" />
        {row.status !== 'joined' && <Lives lives={row.lives} className="mt-0.5 mb-px font-bold" />}
        {row.status !== 'joined' && checkIns && <CheckIns count={row.checkIns} />}
      </div>
      <Figure row={row} hop={hop} className="w-46 flex-none px-1 pt-3.5 short:w-26 short:pt-2" />
    </li>
  )
}

const crowdGrid = 'grid grid-cols-2 gap-x-3 gap-y-3.5'

/** A small character with the hearts under the feet and the words beside it, also under "Game over". */
function InCrowd({ row, hop, checkIns }: PersonProps) {
  const isOut = row.status === 'out'
  const line = 'text-label leading-[1.35]'
  return (
    <li className="flex min-w-0 gap-2 small:gap-1.5">
      <div className={`flex-none ${isOut ? 'w-14.5 small:w-12' : 'w-12.5 small:w-[47px]'}`}>
        <Figure row={row} hop={hop} />
        {row.status !== 'joined' && (
          <div className="mt-1 flex">
            <Hearts lives={row.lives} size="crowd" />
          </div>
        )}
      </div>
      <div className={`flex min-w-0 flex-col items-start ${line}`}>
        <Name name={row.nickname} isYou={row.isYou} size="crowd" />
        {isOut ? (
          <>
            <OwesDare row={row} className="mt-px -ml-0.5 pb-[3px]" />
            <p className="whitespace-nowrap">Out on day {row.outOnDay}</p>
          </>
        ) : (
          <StatusLine status={memberStatus(row)} size="crowd" />
        )}
        {row.status !== 'joined' && <p className="font-bold">{livesText(row.lives)}</p>}
        {row.status !== 'joined' && checkIns && <CheckIns count={row.checkIns} />}
      </div>
    </li>
  )
}

/** The gray band for everyone who is out. */
function GameOver({ rows, crowd }: { rows: MemberRow[]; crowd: boolean }) {
  const isOne = rows.length === 1 && !crowd
  return (
    <section className="relative bg-fog px-side pt-3">
      {/* The character of one person is beside the heading too. */}
      <h2 className={`font-display text-2xl leading-[1.1] font-normal ${isOne ? 'ml-33.5' : ''}`}>Game over</h2>
      {isOne ? (
        <ul className="pb-3">
          <OneOut row={rows[0]} />
        </ul>
      ) : crowd ? (
        <ul className={`pt-1.5 pb-3.5 ${crowdGrid}`}>
          {rows.map((row) => (
            <InCrowd key={row.id} row={row} checkIns />
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-3 pt-1.5 pb-3.5">
          {rows.map((row) => (
            <li key={row.id} className="min-w-0 text-sm">
              <Figure row={row} className="mb-1 w-24" />
              <Name name={row.nickname} isYou={row.isYou} />
              <OwesDare row={row} className="mt-px -ml-0.5 pb-[3px]" />
              <WhenOut row={row} />
              <Lives lives={row.lives} className="font-bold" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function OneOut({ row }: { row: MemberRow }) {
  return (
    <li>
      <Figure row={row} className="absolute bottom-0 left-[calc(var(--side)-4px)] w-30.5" />
      <div className="ml-33.5 grid grid-cols-1 gap-px text-sm">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-px *:first:mt-0.5">
          <Name name={row.nickname} isYou={row.isYou} />
          <OwesDare row={row} className="mb-0.5" />
        </div>
        <WhenOut row={row} />
        <Lives lives={row.lives} className="font-bold" />
      </div>
    </li>
  )
}

function OwesDare({ row, className }: { row: MemberRow; className?: string }) {
  if (!row.owesDare) return null
  return (
    <p className={className}>
      <Tag tilted>{row.isYou ? 'You owe the dare' : 'Owes the dare'}</Tag>
    </p>
  )
}

/** "Out on day 6. 3 check-ins". Each half stays on one line. */
function WhenOut({ row }: { row: MemberRow }) {
  return (
    <p>
      <span className="inline-block">Out on day {row.outOnDay}.</span>{' '}
      <span className="inline-block">{checkInsText(row.checkIns)}</span>
    </p>
  )
}

function CheckIns({ count, className }: { count: number; className?: string }) {
  return <p className={className}>{checkInsText(count)}</p>
}

export function checkInsText(count: number) {
  return count === 1 ? '1 check-in' : `${count} check-ins`
}

// On the shelf, the day someone went out has its own line.
function shelfStatus(row: MemberRow) {
  return row.status === 'out' ? { text: 'Game over' } : memberStatus(row)
}

function Figure({ row, hop, className = '' }: { row: MemberRow; hop?: boolean; className?: string }) {
  return (
    <div className={`${className} ${hop ? 'motion-safe:animate-hop' : ''}`}>
      <Crew place={row.place} mood={moodOf(row)} lost={MAX_MISSES - row.lives} />
    </div>
  )
}

/** Characters on a shelf without words, for screens that are not about them. Hidden from screen readers. */
export function Lineup({ crew }: { crew: { place: number; mood: Mood }[] }) {
  const { item, figure } = layouts[crew.length === 6 ? 'six' : layoutFor(crew.length)]
  return (
    <div aria-hidden="true" className={shelf}>
      {crew.map(({ place, mood }) => (
        <div key={place} className={`${shelfItem} ${item}`}>
          <div className={`${shelfFigure} ${figure}`}>
            <Crew place={place} mood={mood} />
          </div>
        </div>
      ))}
    </div>
  )
}
