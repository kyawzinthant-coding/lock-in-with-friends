import { needsTallLines } from '../lib/goal-size'

/** The last thing on a board. "text" is the dare, or "no dare this time". */
export function DareBand({ label, text }: { label: string; text: string }) {
  const isLong = [...text].length > 40 // [...text] counts an emoji as one character
  const size = isLong ? 'text-[1.375rem]' : 'text-3xl short:text-2xl'
  const lines = needsTallLines(text)
    ? 'leading-normal font-black'
    : `font-normal ${isLong ? 'leading-[1.2]' : 'leading-[1.05]'}`
  return (
    <section className="bg-ink px-side pt-3 pb-[15px] text-white short:pt-2.5 short:pb-3">
      <p className="wrap-anywhere">{label}</p>
      <p className={`mt-0.5 font-display wrap-anywhere text-balance text-sun ${size} ${lines}`}>
        <bdi>{text}</bdi>
      </p>
    </section>
  )
}
