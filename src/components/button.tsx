import Link from 'next/link'

const base =
  'flex w-full touch-manipulation items-center justify-center gap-2 rounded-button px-3 py-1.5 text-center min-h-14 short:min-h-12.5'
const big = `${base} font-display text-button leading-[1.1] font-normal`
const pressed = 'cursor-pointer active:scale-97'

const looks = {
  main: `${big} ${pressed} bg-ink text-white`,
  saving: `${big} cursor-default bg-soft text-white`,
  // After a check-in. There is nothing left to tap.
  done: `${big} cursor-default bg-white text-ink`,
  // In a <BottomBar pair> its label is on two lines.
  second: `${base} ${pressed} border-[2.5px] border-ink text-base leading-[1.15] font-bold small:text-note`,
}

type Look = { look?: 'main' | 'done' | 'second' }

/**
 * While saving, the button still takes taps, so it keeps the keyboard focus ("disabled" would lose it).
 * The code that saves must ignore a second tap.
 */
export function Button({ look = 'main', saving, children, ...props }: React.ComponentProps<'button'> & Look & { saving?: boolean }) {
  return (
    <>
      <button {...props} aria-disabled={saving || look === 'done'} className={looks[saving ? 'saving' : look]}>
        {saving ? 'Saving…' : children}
      </button>
      {/* Screen readers read out changes in here, but not a change of the button's own text. */}
      {saving !== undefined && (
        <span role="status" className="sr-only">
          {saving && 'Saving…'}
        </span>
      )}
    </>
  )
}

// Looks like a button but goes to another page.
export function ButtonLink({ look = 'main', ...props }: React.ComponentProps<typeof Link> & Look) {
  return <Link {...props} className={looks[look]} />
}
