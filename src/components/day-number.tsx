type Props = { before: string; number: number; after: string; children?: React.ReactNode; hit?: boolean }

/** The biggest thing on a pact page, such as "Starts Jan 1, in 9 days". A stamp goes in as "children", and "hit" shakes the number as the stamp lands. */
export function DayNumber({ before, number, after, children, hit }: Props) {
  return (
    <div className="relative mt-3">
      <p className="grid grid-cols-[auto_1fr] gap-x-3 font-display text-2xl leading-none font-extrabold">
        <span className="col-span-full">{before} </span>
        {/* The digits are 0.7em tall, so a line of 0.74 leaves no empty space around them. */}
        <span
          className={`text-day leading-[0.74] tracking-[-0.01em] lining-nums font-stretch-75% ${hit ? 'motion-safe:animate-hit' : ''}`}
        >
          {number}{' '}
        </span>
        <span className="self-end pb-0.5">{after}</span>
      </p>
      {children}
    </div>
  )
}
