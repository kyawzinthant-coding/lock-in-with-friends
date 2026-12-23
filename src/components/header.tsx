// The yellow band at the top. The extra top padding keeps text clear of the phone's status bar.
export function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="bg-yellow px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-5">
      <p className="text-sm leading-[1.4] font-semibold">Lock in with friends</p>
      <h1 className="mt-1 font-display text-goal leading-none font-extrabold tracking-[-0.02em] wrap-anywhere text-balance">
        {title}
      </h1>
      {children}
    </header>
  )
}
