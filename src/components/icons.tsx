// Screen readers skip these icons, because the text beside each one says the same.

export function DoneIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
        d="m4.5 8.3 2.4 2.4 4.6-5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function NotYetIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="6.8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2.8 2.54" />
    </svg>
  )
}

/** The check mark in the "Done today" button. */
export function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5.5 flex-none">
      <path
        d="m4 13 5.5 5.5L20 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The "!" beside an error. */
export function AlertIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 flex-none">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M10 5v6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="10" cy="14.6" r="1.5" fill="#fff" />
    </svg>
  )
}
