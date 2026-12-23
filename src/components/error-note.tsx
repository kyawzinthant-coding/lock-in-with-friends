import { AlertIcon } from './icons'

/** A short line above the buttons in the bottom bar. Screen readers read it out when it appears. */
export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 text-status leading-[1.35]">
      <AlertIcon size={20} />
      <span>{children}</span>
    </p>
  )
}

/** For a page that opened because the sign-in ran out while someone was typing. */
export function SignedOut() {
  return <ErrorNote>You were signed out. Sign in and your pact will still be here.</ErrorNote>
}

export function SignInFailed() {
  return <ErrorNote>Sign-in didn’t work. Try again.</ErrorNote>
}
