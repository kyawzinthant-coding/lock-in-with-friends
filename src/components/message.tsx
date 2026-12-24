/** A heading with a few short lines on white, for screens that have nothing else to show. Goes under a <Lineup>. */
export function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white px-side pt-4.5 pb-5.5 [&>p]:mt-2 [&>p]:text-lead [&>p]:text-pretty">
      <h2 className="font-display text-[1.75rem] leading-[1.15] font-normal text-balance">{title}</h2>
      {children}
    </section>
  )
}
