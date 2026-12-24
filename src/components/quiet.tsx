import Link from 'next/link'

// Underlined and 44px high, for Privacy, Sign out and Leave.
const quiet =
  'inline-flex min-h-11 cursor-pointer items-center text-note leading-[1.3] underline underline-offset-3'

export function QuietLink(props: React.ComponentProps<typeof Link>) {
  return <Link {...props} className={quiet} />
}

export function QuietButton(props: React.ComponentProps<'button'>) {
  return <button {...props} className={quiet} />
}
