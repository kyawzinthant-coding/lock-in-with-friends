// Screen readers skip these icons, because the text beside each one says the same.

export function DoneIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
        d="M4.5 8.2l2.4 2.4 4.6-4.9"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The check mark in the "Done today" button. */
export function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[22px] flex-none">
      <path
        d="M4.5 12.5l5 5 10-11"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function NotYetIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none">
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.8 2.7" />
    </svg>
  )
}

/** The "!" beside an error: 18px under a field, 20px in the bottom bar. */
export function AlertIcon({ size }: { size: 18 | 20 }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" width={size} height={size} className="flex-none">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M10 5v6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="10" cy="14.6" r="1.5" fill="#fff" />
    </svg>
  )
}
