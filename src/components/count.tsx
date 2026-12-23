/** A big number of days, on the board and on Home. The digits are equally wide, so they line up. */
export function Count({ children }: { children: number }) {
  return (
    <span className="block min-w-11 text-right font-display text-goal leading-none font-extrabold font-stretch-75% tabular-nums">
      {children}
    </span>
  )
}
