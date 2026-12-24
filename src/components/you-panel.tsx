import { MAX_MISSES } from '../lib/pact-rules'
import type { MemberRow, PactView } from '../lib/pact-view'
import { moodOf, panelText, type Mood } from '../lib/status'
import { checkInsText } from './board'
import { Buttons, pinned } from './bottom-bar'
import { Crew } from './crew'
import { Lives } from './hearts'
import { Name } from './name'
import { Flood, type Spot } from './screen'
import { Tag } from './tag'

type Props = {
  view: PactView
  you: MemberRow
  low?: boolean // pushes the panel to the bottom. Not needed under a shelf, which takes the spare height itself
  pair?: boolean // as in <BottomBar>
  children: React.ReactNode // the notes and buttons
  moment?: Moment // only on the board
}

/** The check-in moment, which src/app/p/[slug]/use-check-in-moment.ts times. */
type Moment = {
  figure: React.Ref<HTMLDivElement> // to find your feet
  mood?: Mood // the happy face comes before the words change
  jumping: boolean
  flood: Spot | null // in this panel, not on the screen
}

/** You, standing on your main button, for members before the start and on the board. */
export function YouPanel({ view, you, low, pair, moment, children }: Props) {
  const { status, line, otherLine } = panelText(you, view)
  const isOut = you.status === 'out'
  return (
    <section aria-label="You" className={`${pinned} ${low ? 'mt-auto' : ''}`}>
      {moment?.flood && <Flood from={moment.flood} className="absolute" />}
      <div className="relative z-1 flex items-center gap-3.5 px-side pt-2.5 small:gap-3 short:pt-[7px]">
        <div
          ref={moment?.figure}
          className={`flex-none origin-bottom self-end ${
            isOut ? 'w-31 short:w-24.5' : 'w-26.5 small:w-19! short:w-20.5'
          } ${moment?.jumping ? 'animate-jump' : ''}`}
        >
          <Crew place={you.place} mood={moment?.mood ?? moodOf(you)} lost={MAX_MISSES - you.lives} />
        </div>
        <div className="min-w-0 flex-1 pb-3 short:pb-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Name name={you.nickname} size="panel" />
            <Tag>You</Tag>
            {/* As wide as "30 check-ins", so a longer count never moves to the next line after a check-in. */}
            {you.status !== 'joined' && (
              <p className="min-w-[6em] text-sm font-bold small:text-label">{checkInsText(you.checkIns)}</p>
            )}
          </div>
          <p className="mt-[3px] font-display text-[1.75rem] leading-none font-normal short:mt-px short:text-2xl">{status}</p>
          <div className="relative mt-2 rounded-field bg-white px-[11px] pt-[7px] pb-2 text-note leading-tight font-bold before:absolute before:top-3.5 before:-left-3 before:border-7 before:border-r-13 before:border-l-0 before:border-transparent before:border-r-white small:px-[9px] short:mt-[5px] short:pt-1 short:pb-1.5">
            <Lives lives={you.lives} size="panel" className="text-base font-extrabold short:text-note" />
            {/* Both lines share one place, so the taller one always sets the height. */}
            <div className="grid text-sm small:text-label">
              <p className="[grid-area:1/1]">{line}</p>
              {otherLine && (
                <p aria-hidden="true" className="invisible [grid-area:1/1]">
                  {otherLine}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <Buttons pair={pair}>{children}</Buttons>
    </section>
  )
}
