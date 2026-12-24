import Link from 'next/link'
import { needsTallLines } from '../lib/goal-size'

type HeaderProps = { title: string; linkHome?: boolean; children?: React.ReactNode }

/** The yellow band at the top, with a page title or a pact's goal. "linkHome" makes the app name a link. */
export function Header({ title, linkHome, children }: HeaderProps) {
  const lines = needsTallLines(title) ? 'leading-normal' : 'leading-none tracking-[-0.02em]'
  return (
    <HeaderBand linkHome={linkHome}>
      <h1 className={`mt-1 font-display text-goal font-extrabold wrap-anywhere text-balance ${lines}`}>
        <bdi>{title}</bdi>
      </h1>
      {children}
    </HeaderBand>
  )
}

/** Only the band and the app name. The extra top padding keeps text clear of the phone's status bar. */
export function HeaderBand({ linkHome, children }: { linkHome?: boolean; children: React.ReactNode }) {
  return (
    <header className="bg-yellow px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-5">
      <p className="text-sm leading-[1.4] font-semibold">
        {linkHome ? (
          // The padding makes the tap area 44px high, and the margins keep everything in its place.
          // "relative" puts the link above the title, which it overlaps.
          <Link href="/" className="relative -mt-3 -mb-[13px] inline-block pt-3 pb-[13px]">
            Lock in with friends
          </Link>
        ) : (
          'Lock in with friends'
        )}
      </p>
      {children}
    </header>
  )
}

/** "Starts Jan 1, in 9 days", under the title. */
export function StartLine({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 font-display text-2xl leading-[1.1] font-extrabold">{children}</p>
}
