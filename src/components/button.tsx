import Link from 'next/link'

const base =
  'flex w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-button leading-[1.2] font-bold'

const looks = {
  main: `${base} min-h-14 bg-ink text-button text-white active:bg-[#3a3a38]`,
  second: `${base} min-h-12 border-2 border-ink bg-white text-ink active:bg-gray`,
}

type Look = { look?: keyof typeof looks }

export function Button({ look = 'main', ...props }: React.ComponentProps<'button'> & Look) {
  return <button {...props} className={looks[look]} />
}

// Looks like a button but goes to another page.
export function ButtonLink({ look = 'main', ...props }: React.ComponentProps<typeof Link> & Look) {
  return <Link {...props} className={looks[look]} />
}
