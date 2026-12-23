/** The white "You're in" stamp beside the big number. Its place is set from the box around the number. */
export function Stamp({ children }: { children: React.ReactNode }) {
  return (
    <p className="stamp-wear absolute top-[26px] right-0 grid h-[clamp(82px,26vw,108px)] w-[clamp(148px,47vw,204px)] -rotate-7 place-content-center rounded-button bg-white text-center font-display text-[clamp(2rem,10.5vw,2.75rem)] leading-none font-extrabold font-stretch-[88%] before:absolute before:inset-1.5 before:rounded-[9px] before:border-2 before:border-current min-[520px]:right-9">
      {children}
    </p>
  )
}
