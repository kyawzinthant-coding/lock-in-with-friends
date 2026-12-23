/** A heading with a few short lines, for screens that have nothing else to show. */
export function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="px-5 pt-5 pb-6 [&>p]:mt-2 [&>p]:text-[1.0625rem] [&>p]:text-pretty">
      <h2 className="font-display text-[1.75rem] leading-[1.1] font-extrabold text-balance">{title}</h2>
      {children}
    </section>
  )
}
