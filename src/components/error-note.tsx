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

/** For a save that is safe to try again. */
export function NotSaved() {
  return (
    <ErrorNote>
      <b>That didn’t save.</b> Check your connection and try again.
    </ErrorNote>
  )
}
