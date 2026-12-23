import { needsTallLines } from '../lib/goal-size'

/** The yellow band at the top, with a page title or a pact's goal. */
export function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  const lines = needsTallLines(title) ? 'leading-normal' : 'leading-none tracking-[-0.02em]'
  return (
    <HeaderBand>
      <h1 className={`mt-1 font-display text-goal font-extrabold wrap-anywhere text-balance ${lines}`}>
        <bdi>{title}</bdi>
      </h1>
      {children}
    </HeaderBand>
  )
}

/** Only the band and the app name. The extra top padding keeps text clear of the phone's status bar. */
export function HeaderBand({ children }: { children: React.ReactNode }) {
  return (
    <header className="bg-yellow px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-5">
      <p className="text-sm leading-[1.4] font-semibold">Lock in with friends</p>
      {children}
    </header>
  )
}

/** "Starts Jan 1, in 9 days", under the title. */
export function StartLine({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 font-display text-2xl leading-[1.1] font-extrabold">{children}</p>
}
