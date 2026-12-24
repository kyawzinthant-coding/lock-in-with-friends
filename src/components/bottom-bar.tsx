type BarProps = {
  pair?: boolean // the second button goes to the right of the main one. Notes still get the full width
  children: React.ReactNode
}

/** Holds the main action, for screens without your panel. It stays at the bottom, clear of the iPhone home bar. */
export function BottomBar(props: BarProps) {
  return (
    <div className={`mt-auto pt-3 ${pinned}`}>
      <Buttons {...props} />
    </div>
  )
}

// On a phone on its side it would cover everything, so there it is just the end of the page.
// "relative" and not "static", because the yellow of the check-in moment has to stay inside your panel.
export const pinned = 'sticky bottom-0 z-2 border-t-6 border-white bg-page flat:relative'

/** The buttons inside the bottom bar and inside your panel. */
export function Buttons({ pair, children }: BarProps) {
  const columns = pair ? 'grid-cols-[minmax(0,1fr)_7rem] small:grid-cols-[minmax(0,1fr)_6rem]' : 'grid-cols-1'
  return (
    <div
      className={`relative grid gap-2 px-side pb-[calc(14px+env(safe-area-inset-bottom))] short:pb-[calc(10px+env(safe-area-inset-bottom))] ${columns}`}
    >
      {children}
    </div>
  )
}

/** A short line above the buttons. */
export function Note({ children }: { children: React.ReactNode }) {
  return <p className="col-span-full text-note">{children}</p>
}

/** A heading above the buttons, such as "Open in your browser to join". */
export function BarTitle({ children }: { children: React.ReactNode }) {
  return <p className="col-span-full font-display text-xl leading-[1.15] font-normal small:text-name">{children}</p>
}
