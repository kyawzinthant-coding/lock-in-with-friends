import Link from 'next/link'
import { goalSize, needsTallLines } from '../lib/goal-size'

type HeaderProps = {
  title: string
  // "goal": as big as it fits. "line": a goal in one small line, above a result. "page": the name of a page.
  look?: keyof typeof looks
  linkHome?: boolean // makes the app name a link
  beside?: React.ReactNode // a character on the right, with its feet on the lower edge
  children?: React.ReactNode // the lines under the title: <DayLine> or <Lead>
}

/** The app name, then a page title or a pact's goal. */
export function Header({ title, look = 'page', linkHome, beside, children }: HeaderProps) {
  return (
    <HeaderBand linkHome={linkHome} beside={beside}>
      <Title text={title} look={look} />
      {children}
    </HeaderBand>
  )
}

/** Only the app name, for a screen with its own kind of title. The top padding keeps clear of the phone's status bar. */
export function HeaderBand({ linkHome, beside, children }: Omit<HeaderProps, 'title' | 'look'>) {
  const words = (
    <>
      <p className="flex font-display leading-none font-normal">
        {linkHome ? (
          // The padding makes the tap area 44px high, and the margins keep everything in its place.
          // It starts at the top of the screen, so the focus ring is drawn inside it. More of it below would
          // cover the first line of a small title, and a tap on that line would go Home.
          // "relative" puts the link above the title, which it overlaps.
          <Link href="/" className="relative -mt-3 -mb-4 pt-3 pb-4 -outline-offset-3">
            Lock in with friends
          </Link>
        ) : (
          'Lock in with friends'
        )}
      </p>
      {children}
    </>
  )
  return (
    <header className="px-side pt-[calc(18px+env(safe-area-inset-top))] short:pt-[calc(12px+env(safe-area-inset-top))]">
      {beside ? (
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1 pb-4">{words}</div>
          <div className="w-26 flex-none">{beside}</div>
        </div>
      ) : (
        words
      )}
    </header>
  )
}

const normal = { text: 'text-[2.5rem] short:text-[2rem]', lines: 'leading-none' }
const small = { text: 'text-[1.75rem] short:text-[1.375rem]', lines: 'leading-[1.12]' }

// The extra space under "huge" is for a "g" or "y".
const looks = {
  page: { place: 'mt-3 short:mt-2', huge: normal, normal, small: normal },
  goal: {
    place: 'mt-3 short:mt-2',
    huge: { text: 'pb-1.5 text-huge short:pb-[3px] short:text-[2.5rem]', lines: 'leading-[0.9] short:leading-none' },
    normal,
    small,
  },
  line: {
    place: 'mt-3',
    huge: { text: 'text-2xl', lines: 'leading-[1.1]' },
    normal: { text: 'text-2xl', lines: 'leading-[1.1]' },
    small: { text: 'text-2xl', lines: 'leading-[1.1]' },
  },
  sign: {
    place: '',
    huge: { text: 'pb-1.5 text-huge-sign short:pb-px short:text-4xl', lines: 'leading-[0.9] short:leading-none' },
    normal,
    small: { text: 'text-[1.75rem] short:text-xl', lines: 'leading-[1.12]' },
  },
}

/** The big title of a screen. <Header> has one already, so this is for the invite, with the look "sign". */
export function Title({ text, look }: { text: string; look: keyof typeof looks }) {
  const { place, ...sizes } = looks[look]
  const size = sizes[goalSize(text)]
  const lines = needsTallLines(text) ? 'leading-normal font-black short:pb-1' : `${size.lines} font-normal`
  return (
    <h1 className={`font-display wrap-anywhere text-balance ${place} ${size.text} ${lines}`}>
      <bdi>{text}</bdi>
    </h1>
  )
}

/** "Day 12 of 30" or "Starts Jan 1, in 9 days", under a goal. */
export function DayLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 font-display text-2xl leading-[1.1] font-normal short:mt-0.5 short:text-name">{children}</p>
  )
}

/** A sentence under a title. */
export function Lead({ children }: { children: React.ReactNode }) {
  return <p className="mt-2.5 text-lead font-bold text-pretty">{children}</p>
}
