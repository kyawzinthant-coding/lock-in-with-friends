import Link from 'next/link'

const base =
  'flex w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-button leading-[1.2] font-bold'

const looks = {
  main: `${base} min-h-14 bg-ink text-button text-white active:bg-[#3a3a38] aria-disabled:cursor-default aria-disabled:bg-muted`,
  // After a check-in. There is nothing left to tap.
  done: `${base} min-h-14 cursor-default bg-gray text-button text-green`,
  second: `${base} min-h-12 border-2 border-ink bg-white text-ink active:bg-gray`,
}

type Look = { look?: keyof typeof looks }

/**
 * While saving, the button still takes taps, so it keeps the keyboard focus ("disabled" would lose it).
 * The code that saves must ignore a second tap.
 */
export function Button({ look = 'main', saving, children, ...props }: React.ComponentProps<'button'> & Look & { saving?: boolean }) {
  return (
    <>
      <button {...props} aria-disabled={saving || look === 'done'} className={looks[look]}>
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
