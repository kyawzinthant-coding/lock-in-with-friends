const base = 'absolute top-[26px] right-0 grid -rotate-7 place-content-center rounded-button text-center font-display'
const inked = `${base} stamp-wear h-[clamp(82px,26vw,108px)] w-[clamp(148px,47vw,204px)] leading-none font-extrabold font-stretch-[88%] before:absolute before:inset-1.5 before:rounded-[9px] before:border-2 before:border-current min-[520px]:right-9`
const oneWord = 'text-[clamp(3rem,16vw,4.5rem)]'

const looks = {
  joined: `${inked} bg-white text-[clamp(2rem,10.5vw,2.75rem)]`,
  done: `${inked} ${oneWord} bg-green text-white`,
  out: `${inked} ${oneWord} bg-white text-red`,
  // Not a stamp yet, only the place for one.
  empty: `${base} h-20 w-[clamp(108px,34vw,156px)] border-2 border-dashed border-ink text-button leading-[1.15] font-bold`,
}

type Props = { look: keyof typeof looks; landing?: boolean; children: React.ReactNode }

/**
 * Says where you stand, beside the big number. Its place is set from the box around the number.
 * "landing" drops it onto the page. That is only for the moment right after a check-in was saved.
 */
export function Stamp({ look, landing, children }: Props) {
  return <p className={`${looks[look]} ${landing ? 'motion-safe:animate-stamp' : ''}`}>{children}</p>
}
