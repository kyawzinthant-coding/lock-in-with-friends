import { needsTallLines } from '../lib/goal-size'

export function DareBand({ label, text }: { label: string; text: string }) {
  const lines = needsTallLines(text) ? 'leading-normal' : 'leading-[1.05]'
  return (
    <section className="bg-ink px-5 pt-4 pb-5 text-white">
      <p>
        <bdi>{label}</bdi>
      </p>
      <p className={`mt-0.5 font-display text-dare font-extrabold tracking-[-0.01em] wrap-anywhere text-balance text-yellow ${lines}`}>
        <bdi>{text}</bdi>
      </p>
    </section>
  )
}
