/** White words on ink. "tilted" is for the dare. */
export function Tag({ tilted, children }: { tilted?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`inline-block rounded-tag bg-ink px-2 pt-0.5 pb-[3px] font-sans text-label leading-[1.2] font-bold whitespace-nowrap text-white ${
        tilted ? '-rotate-3' : ''
      }`}
    >
      {children}
    </span>
  )
}
