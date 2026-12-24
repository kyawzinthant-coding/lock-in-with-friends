import Link from 'next/link'

// Muted and underlined, for Privacy, Sign out and Leave.
const quiet =
  'inline-flex min-h-12 cursor-pointer items-center text-status leading-[1.3] text-muted underline underline-offset-3'

export function QuietLink(props: React.ComponentProps<typeof Link>) {
  return <Link {...props} className={quiet} />
}

export function QuietButton(props: React.ComponentProps<'button'>) {
  return <button {...props} className={quiet} />
}
